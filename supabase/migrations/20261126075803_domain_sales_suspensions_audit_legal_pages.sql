-- ============ Unternehmenssperre ============
ALTER TABLE public.properties ADD COLUMN suspended BOOLEAN NOT NULL DEFAULT false;

CREATE OR REPLACE FUNCTION public.protect_suspended()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NOT public.is_operator() THEN NEW.suspended := false; END IF;
  ELSIF (SELECT auth.uid()) IS NOT NULL AND NOT public.is_operator() THEN
    NEW.suspended := OLD.suspended;
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER properties_protect_suspended BEFORE INSERT OR UPDATE ON public.properties
FOR EACH ROW EXECUTE FUNCTION public.protect_suspended();

CREATE TABLE public.company_suspensions (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  reason TEXT CHECK (reason IS NULL OR char_length(reason) <= 1000),
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.company_suspensions ENABLE ROW LEVEL SECURITY;
CREATE INDEX company_suspensions_created_by_idx ON public.company_suspensions(created_by);
CREATE POLICY "Read own suspension" ON public.company_suspensions FOR SELECT TO authenticated USING ((SELECT auth.uid()) = user_id);
CREATE POLICY "Operators view suspensions" ON public.company_suspensions FOR SELECT TO authenticated USING (public.is_operator());
CREATE POLICY "Operators add suspensions" ON public.company_suspensions FOR INSERT TO authenticated WITH CHECK (public.is_operator());
CREATE POLICY "Operators update suspensions" ON public.company_suspensions FOR UPDATE TO authenticated USING (public.is_operator()) WITH CHECK (public.is_operator());
CREATE POLICY "Operators delete suspensions" ON public.company_suspensions FOR DELETE TO authenticated USING (public.is_operator());

CREATE POLICY "Operators view roles" ON public.user_roles FOR SELECT TO authenticated USING (public.is_operator());

-- Gesperrte Unternehmen: Hotelseiten offline, keine Buchungen
DROP POLICY "Public views approved properties" ON public.properties;
CREATE POLICY "Public views approved properties" ON public.properties FOR SELECT TO anon, authenticated USING (verification_status = 'approved' AND NOT suspended);

DROP POLICY "Public views active rooms" ON public.rooms;
CREATE POLICY "Public views active rooms" ON public.rooms FOR SELECT TO anon, authenticated
  USING (active = true AND EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.verification_status = 'approved' AND NOT p.suspended));
DROP POLICY "Public views active rate plans" ON public.rate_plans;
CREATE POLICY "Public views active rate plans" ON public.rate_plans FOR SELECT TO anon, authenticated
  USING (active = true AND EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.verification_status = 'approved' AND NOT p.suspended));
DROP POLICY "Public views active offers" ON public.offers;
CREATE POLICY "Public views active offers" ON public.offers FOR SELECT TO anon, authenticated
  USING (active = true AND EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.verification_status = 'approved' AND NOT p.suspended));
DROP POLICY "Public views active places" ON public.property_places;
CREATE POLICY "Public views active places" ON public.property_places FOR SELECT TO anon, authenticated
  USING (active = true AND EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.verification_status = 'approved' AND NOT p.suspended));
DROP POLICY "Public views property images" ON public.property_images;
CREATE POLICY "Public views property images" ON public.property_images FOR SELECT TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.verification_status = 'approved' AND NOT p.suspended));

DROP POLICY "Guests request bookings" ON public.bookings;
CREATE POLICY "Guests request bookings" ON public.bookings FOR INSERT TO authenticated
  WITH CHECK (
    guest_id = (SELECT auth.uid()) AND status = 'pending' AND created_by = 'guest' AND public.has_role('guest')
    AND NOT public.is_stay_blocked(property_id, room_id, check_in, check_out)
    AND EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.verification_status = 'approved' AND NOT p.suspended)
  );

-- ============ Domainverkauf ============
CREATE TABLE public.domain_prices (
  tld TEXT PRIMARY KEY CHECK (tld ~ '^[a-z0-9]+(\.[a-z0-9]+)?$'),
  price_cents INTEGER NOT NULL CHECK (price_cents >= 0 AND price_cents <= 1000000),
  active BOOLEAN NOT NULL DEFAULT true,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.domain_prices ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed-in users view active prices" ON public.domain_prices FOR SELECT TO authenticated USING (active = true);
CREATE POLICY "Operators view prices" ON public.domain_prices FOR SELECT TO authenticated USING (public.is_operator());
CREATE POLICY "Operators add prices" ON public.domain_prices FOR INSERT TO authenticated WITH CHECK (public.is_operator());
CREATE POLICY "Operators update prices" ON public.domain_prices FOR UPDATE TO authenticated USING (public.is_operator()) WITH CHECK (public.is_operator());
CREATE POLICY "Operators delete prices" ON public.domain_prices FOR DELETE TO authenticated USING (public.is_operator());
CREATE TRIGGER domain_prices_updated_at BEFORE UPDATE ON public.domain_prices FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

INSERT INTO public.domain_prices (tld, price_cents, active) VALUES ('de', 1900, true), ('com', 2400, true), ('eu', 1900, true);

CREATE TABLE public.domain_orders (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  property_id UUID NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  domain TEXT NOT NULL CHECK (domain ~ '^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]+)+$' AND char_length(domain) <= 253),
  tld TEXT NOT NULL,
  price_cents INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','purchased','rejected','failed')),
  note TEXT CHECK (note IS NULL OR char_length(note) <= 600),
  invoiced_at TIMESTAMPTZ,
  decided_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.domain_orders ENABLE ROW LEVEL SECURITY;
CREATE INDEX domain_orders_property_idx ON public.domain_orders(property_id);
CREATE INDEX domain_orders_owner_idx ON public.domain_orders(owner_id);
CREATE UNIQUE INDEX domain_orders_open_domain_idx ON public.domain_orders(domain) WHERE status IN ('pending','purchased');

CREATE OR REPLACE FUNCTION public.prepare_domain_order()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
DECLARE p INTEGER;
BEGIN
  NEW.domain := lower(trim(NEW.domain));
  NEW.tld := substring(NEW.domain FROM position('.' IN NEW.domain) + 1);
  IF NOT public.is_operator() THEN
    SELECT price_cents INTO p FROM public.domain_prices WHERE tld = NEW.tld AND active;
    IF p IS NULL THEN RAISE EXCEPTION 'Diese Domain-Endung wird nicht angeboten.'; END IF;
    NEW.price_cents := p;
    NEW.status := 'pending';
    NEW.note := NULL;
    NEW.invoiced_at := NULL;
    NEW.decided_at := NULL;
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER domain_orders_prepare BEFORE INSERT ON public.domain_orders FOR EACH ROW EXECUTE FUNCTION public.prepare_domain_order();

CREATE POLICY "Owners view own domain orders" ON public.domain_orders FOR SELECT TO authenticated USING ((SELECT auth.uid()) = owner_id);
CREATE POLICY "Owners place domain orders" ON public.domain_orders FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = owner_id AND status = 'pending'
    AND EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid()) AND NOT p.suspended));
CREATE POLICY "Operators view domain orders" ON public.domain_orders FOR SELECT TO authenticated USING (public.is_operator());
CREATE POLICY "Operators update domain orders" ON public.domain_orders FOR UPDATE TO authenticated USING (public.is_operator()) WITH CHECK (public.is_operator());

-- ============ Rechtsseiten der Plattform ============
CREATE TABLE public.platform_pages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND char_length(slug) <= 60),
  title TEXT NOT NULL CHECK (char_length(title) BETWEEN 1 AND 120),
  content TEXT NOT NULL DEFAULT '' CHECK (char_length(content) <= 100000),
  published BOOLEAN NOT NULL DEFAULT false,
  show_in_footer BOOLEAN NOT NULL DEFAULT true,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.platform_pages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public views published pages" ON public.platform_pages FOR SELECT TO anon, authenticated USING (published = true);
CREATE POLICY "Operators view pages" ON public.platform_pages FOR SELECT TO authenticated USING (public.is_operator());
CREATE POLICY "Operators add pages" ON public.platform_pages FOR INSERT TO authenticated WITH CHECK (public.is_operator());
CREATE POLICY "Operators update pages" ON public.platform_pages FOR UPDATE TO authenticated USING (public.is_operator()) WITH CHECK (public.is_operator());
CREATE POLICY "Operators delete pages" ON public.platform_pages FOR DELETE TO authenticated USING (public.is_operator());
CREATE TRIGGER platform_pages_updated_at BEFORE UPDATE ON public.platform_pages FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

INSERT INTO public.platform_pages (slug, title, sort_order) VALUES
  ('impressum', 'Impressum', 1), ('datenschutz', 'Datenschutzerklärung', 2), ('agb', 'AGB', 3);

-- ============ Protokoll (Audit-Log) ============
CREATE TABLE public.audit_logs (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  actor_id UUID,
  actor_email TEXT,
  action TEXT NOT NULL CHECK (char_length(action) <= 40),
  entity TEXT NOT NULL CHECK (char_length(entity) <= 60),
  entity_id TEXT CHECK (entity_id IS NULL OR char_length(entity_id) <= 120),
  property_id UUID,
  details JSONB NOT NULL DEFAULT '{}'::jsonb
);
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
CREATE INDEX audit_logs_created_idx ON public.audit_logs(created_at DESC);
CREATE INDEX audit_logs_actor_idx ON public.audit_logs(actor_id);
CREATE INDEX audit_logs_property_idx ON public.audit_logs(property_id);
-- Nur Betreiber lesen; Einträge sind unveränderlich (keine UPDATE/DELETE-Policies)
CREATE POLICY "Operators view audit logs" ON public.audit_logs FOR SELECT TO authenticated USING (public.is_operator());
CREATE POLICY "Users write own audit entries" ON public.audit_logs FOR INSERT TO authenticated
  WITH CHECK (actor_id = (SELECT auth.uid()) AND octet_length(details::text) <= 4000);

CREATE OR REPLACE FUNCTION public.audit_row_change()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
DECLARE
  n JSONB := CASE WHEN TG_OP = 'DELETE' THEN NULL ELSE to_jsonb(NEW) END;
  o JSONB := CASE WHEN TG_OP = 'INSERT' THEN NULL ELSE to_jsonb(OLD) END;
  r JSONB := COALESCE(n, o);
  changed TEXT[];
BEGIN
  IF TG_OP = 'UPDATE' THEN
    SELECT array_agg(k ORDER BY k) INTO changed FROM jsonb_object_keys(n) AS k
      WHERE k NOT IN ('updated_at') AND (n -> k) IS DISTINCT FROM (o -> k);
    IF changed IS NULL THEN RETURN NEW; END IF;
  END IF;
  INSERT INTO public.audit_logs (actor_id, actor_email, action, entity, entity_id, property_id, details)
  VALUES (
    (SELECT auth.uid()),
    (SELECT auth.jwt() ->> 'email'),
    lower(TG_OP),
    TG_TABLE_NAME,
    left(COALESCE(r ->> 'id', r ->> 'property_id', r ->> 'user_id', r ->> 'tld'), 120),
    CASE WHEN TG_TABLE_NAME = 'properties' THEN (r ->> 'id')::uuid ELSE (r ->> 'property_id')::uuid END,
    jsonb_strip_nulls(jsonb_build_object(
      'changed', to_jsonb(changed),
      'label', left(COALESCE(r ->> 'name', r ->> 'domain', r ->> 'title', r ->> 'guest_name', r ->> 'tld'), 200),
      'status', COALESCE(r ->> 'status', r ->> 'verification_status'),
      'old_status', CASE WHEN TG_OP = 'UPDATE' THEN COALESCE(o ->> 'status', o ->> 'verification_status') END,
      'reason', r ->> 'reason'
    ))
  );
  RETURN COALESCE(NEW, OLD);
END;
$$;

CREATE TRIGGER audit_properties AFTER INSERT OR UPDATE OR DELETE ON public.properties FOR EACH ROW EXECUTE FUNCTION public.audit_row_change();
CREATE TRIGGER audit_bookings AFTER INSERT OR UPDATE OR DELETE ON public.bookings FOR EACH ROW EXECUTE FUNCTION public.audit_row_change();
CREATE TRIGGER audit_property_tax_details AFTER INSERT OR UPDATE OR DELETE ON public.property_tax_details FOR EACH ROW EXECUTE FUNCTION public.audit_row_change();
CREATE TRIGGER audit_domain_orders AFTER INSERT OR UPDATE OR DELETE ON public.domain_orders FOR EACH ROW EXECUTE FUNCTION public.audit_row_change();
CREATE TRIGGER audit_domain_prices AFTER INSERT OR UPDATE OR DELETE ON public.domain_prices FOR EACH ROW EXECUTE FUNCTION public.audit_row_change();
CREATE TRIGGER audit_company_suspensions AFTER INSERT OR UPDATE OR DELETE ON public.company_suspensions FOR EACH ROW EXECUTE FUNCTION public.audit_row_change();
CREATE TRIGGER audit_platform_pages AFTER INSERT OR UPDATE OR DELETE ON public.platform_pages FOR EACH ROW EXECUTE FUNCTION public.audit_row_change();
CREATE TRIGGER audit_rooms AFTER INSERT OR UPDATE OR DELETE ON public.rooms FOR EACH ROW EXECUTE FUNCTION public.audit_row_change();
CREATE TRIGGER audit_invoices AFTER INSERT OR UPDATE OR DELETE ON public.invoices FOR EACH ROW EXECUTE FUNCTION public.audit_row_change();