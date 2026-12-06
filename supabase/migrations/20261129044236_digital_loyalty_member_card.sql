-- Digitale Kundenkarte (Mitgliedskarte mit Stammgast-Rabatt)
ALTER TABLE public.properties
  ADD COLUMN loyalty_enabled boolean NOT NULL DEFAULT false,
  ADD COLUMN loyalty_discount_percent numeric(4,1) NOT NULL DEFAULT 5 CHECK (loyalty_discount_percent >= 0 AND loyalty_discount_percent <= 50),
  ADD COLUMN loyalty_min_visits integer NOT NULL DEFAULT 1 CHECK (loyalty_min_visits BETWEEN 1 AND 50),
  ADD COLUMN loyalty_card_design text NOT NULL DEFAULT 'brand' CHECK (loyalty_card_design IN ('brand','classic','gold','dark','nature')),
  ADD COLUMN loyalty_card_title text CHECK (char_length(loyalty_card_title) <= 60),
  ADD COLUMN loyalty_benefits text CHECK (char_length(loyalty_benefits) <= 500);

ALTER TABLE public.bookings
  ADD COLUMN loyalty_percent numeric(4,1) NOT NULL DEFAULT 0 CHECK (loyalty_percent >= 0 AND loyalty_percent <= 50),
  ADD COLUMN loyalty_member_number text;

CREATE TABLE public.loyalty_members (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  property_id uuid NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  member_number text NOT NULL UNIQUE,
  guest_name text CHECK (char_length(guest_name) <= 200),
  guest_email text CHECK (char_length(guest_email) <= 320),
  visits integer NOT NULL DEFAULT 0 CHECK (visits >= 0),
  last_visit_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (property_id, user_id)
);
CREATE INDEX loyalty_members_property_idx ON public.loyalty_members(property_id);
CREATE INDEX loyalty_members_user_idx ON public.loyalty_members(user_id);
ALTER TABLE public.loyalty_members ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Guests view own loyalty cards" ON public.loyalty_members FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));
CREATE POLICY "Owners view loyalty members" ON public.loyalty_members FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())));
CREATE POLICY "Operators view loyalty members" ON public.loyalty_members FOR SELECT TO authenticated
  USING (public.is_operator());
CREATE POLICY "Owners add loyalty members" ON public.loyalty_members FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())));
CREATE POLICY "Owners update loyalty members" ON public.loyalty_members FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())));
CREATE POLICY "Owners delete loyalty members" ON public.loyalty_members FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())));

CREATE TABLE public.loyalty_visits (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  member_id uuid NOT NULL REFERENCES public.loyalty_members(id) ON DELETE CASCADE,
  property_id uuid NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  booking_id uuid UNIQUE REFERENCES public.bookings(id) ON DELETE SET NULL,
  reservation_id uuid UNIQUE REFERENCES public.table_reservations(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX loyalty_visits_member_idx ON public.loyalty_visits(member_id);
CREATE INDEX loyalty_visits_property_idx ON public.loyalty_visits(property_id);
CREATE INDEX loyalty_visits_user_idx ON public.loyalty_visits(user_id);
ALTER TABLE public.loyalty_visits ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Guests view own loyalty visits" ON public.loyalty_visits FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));
CREATE POLICY "Owners view loyalty visits" ON public.loyalty_visits FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())));
CREATE POLICY "Owners add loyalty visits" ON public.loyalty_visits FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())));

-- Mitgliedsnummer serverseitig, Identität unveränderlich
CREATE FUNCTION public.loyalty_members_guard()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    NEW.member_number := 'KK-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
    NEW.created_at := now();
  ELSE
    NEW.member_number := OLD.member_number;
    NEW.property_id := OLD.property_id;
    NEW.user_id := OLD.user_id;
    NEW.created_at := OLD.created_at;
  END IF;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.loyalty_members_guard() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER loyalty_members_guard BEFORE INSERT OR UPDATE ON public.loyalty_members
  FOR EACH ROW EXECUTE FUNCTION public.loyalty_members_guard();

-- Stammgast-Rabatt bei Buchung serverseitig festlegen (Gast kann ihn nicht selbst setzen)
CREATE FUNCTION public.bookings_loyalty_guard()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
DECLARE m record;
BEGIN
  IF coalesce((SELECT auth.role()), '') = 'service_role' THEN RETURN NEW; END IF;
  IF TG_OP = 'UPDATE' THEN
    NEW.loyalty_percent := OLD.loyalty_percent;
    NEW.loyalty_member_number := OLD.loyalty_member_number;
    RETURN NEW;
  END IF;
  NEW.loyalty_percent := 0;
  NEW.loyalty_member_number := NULL;
  IF NEW.guest_id IS NOT NULL AND NEW.created_by = 'guest' THEN
    SELECT lm.member_number, p.loyalty_discount_percent INTO m
    FROM public.loyalty_members lm
    JOIN public.properties p ON p.id = lm.property_id
    WHERE lm.property_id = NEW.property_id AND lm.user_id = NEW.guest_id
      AND p.loyalty_enabled AND lm.visits >= p.loyalty_min_visits;
    IF FOUND THEN
      NEW.loyalty_percent := m.loyalty_discount_percent;
      NEW.loyalty_member_number := m.member_number;
    END IF;
  END IF;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.bookings_loyalty_guard() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER bookings_loyalty_guard BEFORE INSERT OR UPDATE ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION public.bookings_loyalty_guard();

-- Automatische Gutschrift eines Besuchs bei Check-out (nur Gastgeber oder Check-in-Dienst)
CREATE FUNCTION public.loyalty_award_booking()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
DECLARE m_id uuid;
BEGIN
  IF NEW.guest_id IS NULL OR NEW.status <> 'confirmed' OR OLD.checked_out_at IS NOT NULL OR NEW.checked_out_at IS NULL THEN RETURN NEW; END IF;
  IF coalesce((SELECT auth.role()), '') <> 'service_role'
     AND NOT EXISTS (SELECT 1 FROM public.properties p WHERE p.id = NEW.property_id AND p.owner_id = (SELECT auth.uid())) THEN RETURN NEW; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.properties p WHERE p.id = NEW.property_id AND p.loyalty_enabled) THEN RETURN NEW; END IF;
  INSERT INTO public.loyalty_members (property_id, user_id, guest_name, guest_email)
    VALUES (NEW.property_id, NEW.guest_id, NEW.guest_name, NEW.guest_email)
    ON CONFLICT (property_id, user_id) DO UPDATE SET guest_name = coalesce(EXCLUDED.guest_name, public.loyalty_members.guest_name)
    RETURNING id INTO m_id;
  INSERT INTO public.loyalty_visits (member_id, property_id, user_id, booking_id)
    VALUES (m_id, NEW.property_id, NEW.guest_id, NEW.id) ON CONFLICT DO NOTHING;
  IF FOUND THEN
    UPDATE public.loyalty_members SET visits = visits + 1, last_visit_at = now() WHERE id = m_id;
  END IF;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.loyalty_award_booking() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER loyalty_award_booking AFTER UPDATE ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION public.loyalty_award_booking();

CREATE FUNCTION public.loyalty_award_reservation()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
DECLARE m_id uuid;
BEGIN
  IF NEW.guest_id IS NULL OR NEW.status IN ('cancelled','no_show') THEN RETURN NEW; END IF;
  IF NOT ((OLD.checked_out_at IS NULL AND NEW.checked_out_at IS NOT NULL) OR (OLD.status <> 'completed' AND NEW.status = 'completed')) THEN RETURN NEW; END IF;
  IF coalesce((SELECT auth.role()), '') <> 'service_role'
     AND NOT EXISTS (SELECT 1 FROM public.properties p WHERE p.id = NEW.property_id AND p.owner_id = (SELECT auth.uid())) THEN RETURN NEW; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.properties p WHERE p.id = NEW.property_id AND p.loyalty_enabled) THEN RETURN NEW; END IF;
  INSERT INTO public.loyalty_members (property_id, user_id, guest_name, guest_email)
    VALUES (NEW.property_id, NEW.guest_id, NEW.guest_name, NEW.guest_email)
    ON CONFLICT (property_id, user_id) DO UPDATE SET guest_name = coalesce(EXCLUDED.guest_name, public.loyalty_members.guest_name)
    RETURNING id INTO m_id;
  INSERT INTO public.loyalty_visits (member_id, property_id, user_id, reservation_id)
    VALUES (m_id, NEW.property_id, NEW.guest_id, NEW.id) ON CONFLICT DO NOTHING;
  IF FOUND THEN
    UPDATE public.loyalty_members SET visits = visits + 1, last_visit_at = now() WHERE id = m_id;
  END IF;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.loyalty_award_reservation() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER loyalty_award_reservation AFTER UPDATE ON public.table_reservations
  FOR EACH ROW EXECUTE FUNCTION public.loyalty_award_reservation();