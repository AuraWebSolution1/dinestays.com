-- ============ Online-Zahlung (Stripe Connect, PayPal Marketplace, Mollie Routing) ============
-- Verbundene Zahlungskonten je Unterkunft. Schreiben nur serverseitig (Edge Function, service_role).
CREATE TABLE public.payment_accounts (
  property_id UUID PRIMARY KEY REFERENCES public.properties(id) ON DELETE CASCADE,
  commission_percent NUMERIC(5,2) NOT NULL DEFAULT 10 CHECK (commission_percent BETWEEN 0 AND 50),
  stripe_account_id TEXT,
  stripe_ready BOOLEAN NOT NULL DEFAULT false,
  paypal_merchant_id TEXT,
  paypal_ready BOOLEAN NOT NULL DEFAULT false,
  mollie_organization_id TEXT,
  mollie_ready BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.payment_accounts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners view own payment account" ON public.payment_accounts FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())));
CREATE POLICY "Operators view payment accounts" ON public.payment_accounts FOR SELECT TO authenticated
  USING (public.is_operator());
CREATE POLICY "Operators update payment accounts" ON public.payment_accounts FOR UPDATE TO authenticated
  USING (public.is_operator()) WITH CHECK (public.is_operator());
CREATE TRIGGER payment_accounts_updated_at BEFORE UPDATE ON public.payment_accounts
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Welche Online-Anbieter einsatzbereit sind (öffentlich lesbar über properties, nur serverseitig schreibbar)
ALTER TABLE public.properties ADD COLUMN online_providers TEXT[] NOT NULL DEFAULT '{}'::text[]
  CHECK (online_providers <@ ARRAY['stripe','paypal','mollie']::text[]);
ALTER TABLE public.properties ADD COLUMN legal_withdrawal TEXT;

CREATE FUNCTION public.guard_property_online_providers()
RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  IF coalesce((SELECT auth.role()), '') <> 'service_role' THEN
    IF TG_OP = 'INSERT' THEN
      NEW.online_providers := '{}'::text[];
    ELSE
      NEW.online_providers := OLD.online_providers;
    END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER properties_guard_online_providers BEFORE INSERT OR UPDATE ON public.properties
  FOR EACH ROW EXECUTE FUNCTION public.guard_property_online_providers();

-- Zahlungsvorgänge
CREATE TABLE public.payments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  booking_id UUID NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  property_id UUID NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  provider TEXT NOT NULL CHECK (provider IN ('stripe','paypal','mollie')),
  amount NUMERIC(10,2) NOT NULL CHECK (amount > 0),
  platform_fee NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (platform_fee >= 0),
  currency TEXT NOT NULL DEFAULT 'EUR',
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','paid','failed','cancelled','refunded')),
  provider_ref TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  paid_at TIMESTAMPTZ
);
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
CREATE INDEX payments_booking_id_idx ON public.payments(booking_id);
CREATE INDEX payments_property_id_idx ON public.payments(property_id);
CREATE INDEX payments_provider_ref_idx ON public.payments(provider_ref);
CREATE POLICY "Owners view property payments" ON public.payments FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())));
CREATE POLICY "Guests view own payments" ON public.payments FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.bookings b WHERE b.id = booking_id AND b.guest_id = (SELECT auth.uid())));
CREATE POLICY "Operators view payments" ON public.payments FOR SELECT TO authenticated
  USING (public.is_operator());

-- Firmen-/Privatbuchung, Rechnungsadresse, Zahlungsstatus
ALTER TABLE public.bookings
  ADD COLUMN customer_type TEXT NOT NULL DEFAULT 'private' CHECK (customer_type IN ('private','business')),
  ADD COLUMN company_name TEXT CHECK (char_length(company_name) <= 200),
  ADD COLUMN company_vat_id TEXT CHECK (char_length(company_vat_id) <= 40),
  ADD COLUMN billing_street TEXT CHECK (char_length(billing_street) <= 200),
  ADD COLUMN billing_zip TEXT CHECK (char_length(billing_zip) <= 20),
  ADD COLUMN billing_city TEXT CHECK (char_length(billing_city) <= 120),
  ADD COLUMN billing_country TEXT CHECK (char_length(billing_country) <= 80),
  ADD COLUMN payment_status TEXT NOT NULL DEFAULT 'none' CHECK (payment_status IN ('none','open','paid','failed')),
  ADD COLUMN amount_paid NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (amount_paid >= 0),
  ADD COLUMN invoice_number TEXT UNIQUE,
  ADD CONSTRAINT bookings_business_needs_company CHECK (customer_type = 'private' OR coalesce(btrim(company_name), '') <> '');

CREATE SEQUENCE public.invoice_number_seq;
GRANT USAGE ON SEQUENCE public.invoice_number_seq TO service_role;

-- Zahlungsstatus/Rechnungsnummer dürfen nur serverseitig gesetzt werden; Rechnungsnummer bei Zahlungseingang
CREATE FUNCTION public.guard_booking_payment()
RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  IF coalesce((SELECT auth.role()), '') <> 'service_role' THEN
    IF TG_OP = 'INSERT' THEN
      NEW.payment_status := 'none';
      NEW.amount_paid := 0;
      NEW.invoice_number := NULL;
    ELSE
      NEW.payment_status := OLD.payment_status;
      NEW.amount_paid := OLD.amount_paid;
      NEW.invoice_number := OLD.invoice_number;
    END IF;
  ELSIF NEW.payment_status = 'paid' AND NEW.invoice_number IS NULL THEN
    NEW.invoice_number := 'RE-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.invoice_number_seq')::text, 6, '0');
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER bookings_guard_payment BEFORE INSERT OR UPDATE ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION public.guard_booking_payment();

-- ============ Top-10-Ausflugsziele ============
CREATE TABLE public.property_excursions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  property_id UUID NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK (char_length(title) BETWEEN 1 AND 150),
  description TEXT CHECK (char_length(description) <= 1500),
  image_path TEXT,
  distance TEXT CHECK (char_length(distance) <= 60),
  link_url TEXT CHECK (link_url IS NULL OR (char_length(link_url) <= 500 AND link_url ~ '^https?://')),
  active BOOLEAN NOT NULL DEFAULT true,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.property_excursions ENABLE ROW LEVEL SECURITY;
CREATE INDEX property_excursions_property_id_idx ON public.property_excursions(property_id);
CREATE POLICY "Public views active excursions" ON public.property_excursions FOR SELECT TO anon, authenticated USING (active = true);
CREATE POLICY "Owners view all excursions" ON public.property_excursions FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())));
CREATE POLICY "Owners add excursions" ON public.property_excursions FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())));
CREATE POLICY "Owners update excursions" ON public.property_excursions FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())));
CREATE POLICY "Owners delete excursions" ON public.property_excursions FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())));

CREATE FUNCTION public.limit_property_excursions()
RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  IF (SELECT count(*) FROM public.property_excursions WHERE property_id = NEW.property_id) >= 10 THEN
    RAISE EXCEPTION 'Maximal 10 Ausflugsziele pro Unterkunft.';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER property_excursions_limit BEFORE INSERT ON public.property_excursions
  FOR EACH ROW EXECUTE FUNCTION public.limit_property_excursions();

-- Ausflugsziele sind übersetzbar
ALTER TABLE public.content_translations DROP CONSTRAINT IF EXISTS content_translations_entity_check;
ALTER TABLE public.content_translations ADD CONSTRAINT content_translations_entity_check
  CHECK (entity IN ('property','room','rate_plan','offer','place','image','excursion'));

-- ============ Support für Unternehmen ============
CREATE TABLE public.support_tickets (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  property_id UUID REFERENCES public.properties(id) ON DELETE SET NULL,
  subject TEXT NOT NULL CHECK (char_length(subject) BETWEEN 3 AND 200),
  category TEXT NOT NULL DEFAULT 'general' CHECK (category IN ('general','payments','domain','technical','billing')),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','answered','closed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;
CREATE INDEX support_tickets_owner_id_idx ON public.support_tickets(owner_id);
CREATE INDEX support_tickets_property_id_idx ON public.support_tickets(property_id);
CREATE POLICY "Owners view own tickets" ON public.support_tickets FOR SELECT TO authenticated
  USING (owner_id = (SELECT auth.uid()));
CREATE POLICY "Owners open tickets" ON public.support_tickets FOR INSERT TO authenticated
  WITH CHECK (owner_id = (SELECT auth.uid()) AND status = 'open' AND public.has_role('company')
    AND (property_id IS NULL OR EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid()))));
CREATE POLICY "Owners update own tickets" ON public.support_tickets FOR UPDATE TO authenticated
  USING (owner_id = (SELECT auth.uid()))
  WITH CHECK (owner_id = (SELECT auth.uid()) AND status IN ('open','closed'));
CREATE POLICY "Operators view tickets" ON public.support_tickets FOR SELECT TO authenticated
  USING (public.is_operator());
CREATE POLICY "Operators update tickets" ON public.support_tickets FOR UPDATE TO authenticated
  USING (public.is_operator()) WITH CHECK (public.is_operator());
CREATE TRIGGER support_tickets_updated_at BEFORE UPDATE ON public.support_tickets
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE public.support_messages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  ticket_id UUID NOT NULL REFERENCES public.support_tickets(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  sender_role TEXT NOT NULL CHECK (sender_role IN ('company','operator')),
  body TEXT NOT NULL CHECK (char_length(body) BETWEEN 1 AND 5000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.support_messages ENABLE ROW LEVEL SECURITY;
CREATE INDEX support_messages_ticket_id_idx ON public.support_messages(ticket_id);
CREATE INDEX support_messages_sender_id_idx ON public.support_messages(sender_id);
CREATE POLICY "Ticket owners view messages" ON public.support_messages FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.support_tickets t WHERE t.id = ticket_id AND t.owner_id = (SELECT auth.uid())));
CREATE POLICY "Operators view support messages" ON public.support_messages FOR SELECT TO authenticated
  USING (public.is_operator());
CREATE POLICY "Ticket owners write messages" ON public.support_messages FOR INSERT TO authenticated
  WITH CHECK (sender_role = 'company' AND sender_id = (SELECT auth.uid())
    AND EXISTS (SELECT 1 FROM public.support_tickets t WHERE t.id = ticket_id AND t.owner_id = (SELECT auth.uid())));
CREATE POLICY "Operators write support messages" ON public.support_messages FOR INSERT TO authenticated
  WITH CHECK (sender_role = 'operator' AND sender_id = (SELECT auth.uid()) AND public.is_operator());

-- Neuer Beitrag setzt den Ticketstatus (Unternehmen -> offen, Betreiber -> beantwortet)
CREATE FUNCTION public.support_message_status()
RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  UPDATE public.support_tickets
    SET status = CASE WHEN NEW.sender_role = 'operator' THEN 'answered' ELSE 'open' END
    WHERE id = NEW.ticket_id;
  RETURN NEW;
END $$;
CREATE TRIGGER support_messages_status AFTER INSERT ON public.support_messages
  FOR EACH ROW EXECUTE FUNCTION public.support_message_status();
