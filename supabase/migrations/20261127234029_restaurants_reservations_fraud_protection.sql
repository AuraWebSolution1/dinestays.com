-- ============ Betriebsart: Hotel oder Gasthaus/Wirtschaft ============
ALTER TABLE public.properties
  ADD COLUMN business_type TEXT NOT NULL DEFAULT 'hotel' CHECK (business_type IN ('hotel','restaurant')),
  ADD COLUMN opening_hours JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN reservation_enabled BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN reservation_seats INTEGER NOT NULL DEFAULT 40 CHECK (reservation_seats BETWEEN 1 AND 2000),
  ADD COLUMN reservation_slot_minutes INTEGER NOT NULL DEFAULT 30 CHECK (reservation_slot_minutes IN (15,30,60)),
  ADD COLUMN reservation_duration_minutes INTEGER NOT NULL DEFAULT 120 CHECK (reservation_duration_minutes BETWEEN 30 AND 360),
  ADD COLUMN reservation_max_party INTEGER NOT NULL DEFAULT 8 CHECK (reservation_max_party BETWEEN 1 AND 100),
  ADD COLUMN reservation_lead_minutes INTEGER NOT NULL DEFAULT 60 CHECK (reservation_lead_minutes BETWEEN 0 AND 10080),
  ADD COLUMN reservation_days_ahead INTEGER NOT NULL DEFAULT 60 CHECK (reservation_days_ahead BETWEEN 1 AND 365),
  ADD COLUMN reservation_closed_dates DATE[] NOT NULL DEFAULT '{}',
  ADD COLUMN reservation_note TEXT CHECK (char_length(reservation_note) <= 500);

-- ============ Tischreservierungen ============
CREATE TABLE public.table_reservations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  property_id UUID NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  guest_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  guest_name TEXT NOT NULL CHECK (char_length(btrim(guest_name)) BETWEEN 1 AND 120),
  guest_email TEXT NOT NULL CHECK (char_length(guest_email) BETWEEN 3 AND 254),
  guest_phone TEXT CHECK (char_length(guest_phone) <= 40),
  reservation_date DATE NOT NULL,
  start_time TIME NOT NULL,
  party_size INTEGER NOT NULL CHECK (party_size BETWEEN 1 AND 100),
  note TEXT CHECK (char_length(note) <= 1000),
  status TEXT NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed','cancelled','no_show','completed')),
  created_by TEXT NOT NULL DEFAULT 'guest' CHECK (created_by IN ('guest','company')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.table_reservations ENABLE ROW LEVEL SECURITY;
CREATE INDEX table_reservations_property_date_idx ON public.table_reservations(property_id, reservation_date);
CREATE INDEX table_reservations_guest_id_idx ON public.table_reservations(guest_id);
CREATE INDEX table_reservations_email_idx ON public.table_reservations(lower(guest_email));
CREATE INDEX table_reservations_created_at_idx ON public.table_reservations(created_at);
CREATE TRIGGER table_reservations_updated_at BEFORE UPDATE ON public.table_reservations
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Gesperrte Gast-E-Mails (nur Betreiber)
CREATE TABLE public.blocked_guest_emails (
  email TEXT PRIMARY KEY CHECK (email = lower(btrim(email)) AND char_length(email) BETWEEN 3 AND 254),
  reason TEXT CHECK (char_length(reason) <= 500),
  blocked_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.blocked_guest_emails ENABLE ROW LEVEL SECURITY;
CREATE INDEX blocked_guest_emails_blocked_by_idx ON public.blocked_guest_emails(blocked_by);
CREATE POLICY "Operators view blocked emails" ON public.blocked_guest_emails FOR SELECT TO authenticated USING (public.is_operator());
CREATE POLICY "Operators block emails" ON public.blocked_guest_emails FOR INSERT TO authenticated
  WITH CHECK (public.is_operator() AND blocked_by = (SELECT auth.uid()));
CREATE POLICY "Operators unblock emails" ON public.blocked_guest_emails FOR DELETE TO authenticated USING (public.is_operator());

-- Ist die E-Mail des angemeldeten Gasts gesperrt?
CREATE FUNCTION public.guest_email_blocked()
RETURNS boolean LANGUAGE sql STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (SELECT 1 FROM public.blocked_guest_emails WHERE email = lower(coalesce((SELECT auth.jwt() ->> 'email'), '')));
$$;
GRANT EXECUTE ON FUNCTION public.guest_email_blocked() TO authenticated;

-- Schutz vor Massen-Anfragen: Obergrenzen pro Gast und Stunde/Tag
CREATE FUNCTION public.guest_rate_ok(_kind text)
RETURNS boolean LANGUAGE sql STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT CASE _kind
    WHEN 'booking' THEN
      (SELECT count(*) FROM public.bookings WHERE guest_id = (SELECT auth.uid()) AND created_at > now() - interval '1 hour') < 5
      AND (SELECT count(*) FROM public.bookings WHERE guest_id = (SELECT auth.uid()) AND created_at > now() - interval '1 day') < 15
    WHEN 'reservation' THEN
      (SELECT count(*) FROM public.table_reservations WHERE guest_id = (SELECT auth.uid()) AND created_at > now() - interval '1 hour') < 4
      AND (SELECT count(*) FROM public.table_reservations WHERE guest_id = (SELECT auth.uid()) AND created_at > now() - interval '1 day') < 10
    WHEN 'message' THEN
      (SELECT count(*) FROM public.messages WHERE sender_id = (SELECT auth.uid()) AND created_at > now() - interval '1 hour') < 20
      AND (SELECT count(*) FROM public.messages WHERE sender_id = (SELECT auth.uid()) AND created_at > now() - interval '1 day') < 60
    ELSE false
  END;
$$;
GRANT EXECUTE ON FUNCTION public.guest_rate_ok(text) TO authenticated;

-- Automatische Bestätigung: passt die Reservierung in Öffnungszeiten und freie Plätze?
CREATE FUNCTION public.reservation_fits(_property uuid, _date date, _time time, _party integer)
RETURNS boolean LANGUAGE plpgsql STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  p public.properties%ROWTYPE;
  start_ts timestamp := _date + _time;
  dur interval;
  booked integer;
  in_hours boolean;
BEGIN
  SELECT * INTO p FROM public.properties WHERE id = _property;
  IF NOT FOUND OR p.business_type <> 'restaurant' OR NOT p.reservation_enabled
     OR p.verification_status <> 'approved' OR p.suspended THEN
    RETURN false;
  END IF;
  IF _party < 1 OR _party > p.reservation_max_party THEN RETURN false; END IF;
  IF _date = ANY (p.reservation_closed_dates) THEN RETURN false; END IF;
  IF (start_ts AT TIME ZONE 'Europe/Berlin') < now() + make_interval(mins => p.reservation_lead_minutes) THEN RETURN false; END IF;
  IF _date > (now() AT TIME ZONE 'Europe/Berlin')::date + p.reservation_days_ahead THEN RETURN false; END IF;

  SELECT EXISTS (
    SELECT 1 FROM jsonb_array_elements(
      CASE WHEN jsonb_typeof(p.opening_hours -> extract(dow FROM _date)::int::text) = 'array'
        THEN p.opening_hours -> extract(dow FROM _date)::int::text ELSE '[]'::jsonb END
    ) w
    WHERE jsonb_typeof(w) = 'array'
      AND (w ->> 1)::time >= time '01:00'
      AND _time >= (w ->> 0)::time
      AND _time <= (w ->> 1)::time - interval '60 minutes'
  ) INTO in_hours;
  IF NOT in_hours THEN RETURN false; END IF;

  dur := make_interval(mins => p.reservation_duration_minutes);
  SELECT coalesce(sum(r.party_size), 0) INTO booked
  FROM public.table_reservations r
  WHERE r.property_id = _property AND r.reservation_date = _date AND r.status = 'confirmed'
    AND (r.reservation_date + r.start_time) < start_ts + dur
    AND start_ts < (r.reservation_date + r.start_time) + dur;
  RETURN booked + _party <= p.reservation_seats;
END $$;
GRANT EXECUTE ON FUNCTION public.reservation_fits(uuid, date, time, integer) TO authenticated;

CREATE POLICY "Guests view own reservations" ON public.table_reservations FOR SELECT TO authenticated
  USING (guest_id = (SELECT auth.uid()));
CREATE POLICY "Owners view property reservations" ON public.table_reservations FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())));
CREATE POLICY "Operators view reservations" ON public.table_reservations FOR SELECT TO authenticated
  USING (public.is_operator());
CREATE POLICY "Guests reserve tables" ON public.table_reservations FOR INSERT TO authenticated
  WITH CHECK (
    guest_id = (SELECT auth.uid()) AND created_by = 'guest' AND status = 'confirmed'
    AND public.has_role('guest')
    AND lower(guest_email) = lower(coalesce((SELECT auth.jwt() ->> 'email'), ''))
    AND NOT public.guest_email_blocked()
    AND public.guest_rate_ok('reservation')
    AND public.reservation_fits(property_id, reservation_date, start_time, party_size)
  );
CREATE POLICY "Owners add reservations" ON public.table_reservations FOR INSERT TO authenticated
  WITH CHECK (created_by = 'company' AND EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())));
CREATE POLICY "Owners update reservations" ON public.table_reservations FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())));
CREATE POLICY "Guests cancel own reservations" ON public.table_reservations FOR UPDATE TO authenticated
  USING (guest_id = (SELECT auth.uid()) AND status = 'confirmed' AND reservation_date >= current_date)
  WITH CHECK (guest_id = (SELECT auth.uid()) AND status = 'cancelled');
CREATE POLICY "Owners delete reservations" ON public.table_reservations FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())));

-- Gäste dürfen nur den Status ändern; niemand darf Betrieb/Gast nachträglich umhängen
CREATE FUNCTION public.guard_reservation_update()
RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
DECLARE new_status text := NEW.status;
BEGIN
  IF coalesce((SELECT auth.role()), '') = 'service_role' THEN RETURN NEW; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.properties p WHERE p.id = OLD.property_id AND p.owner_id = (SELECT auth.uid())) THEN
    NEW := OLD;
    NEW.status := new_status;
    NEW.updated_at := now();
    RETURN NEW;
  END IF;
  NEW.property_id := OLD.property_id;
  NEW.guest_id := OLD.guest_id;
  NEW.created_by := OLD.created_by;
  NEW.created_at := OLD.created_at;
  RETURN NEW;
END $$;
CREATE TRIGGER table_reservations_guard BEFORE UPDATE ON public.table_reservations
  FOR EACH ROW EXECUTE FUNCTION public.guard_reservation_update();

-- ============ Schutz auch für Buchungen und Nachrichten ============
DROP POLICY "Guests request bookings" ON public.bookings;
CREATE POLICY "Guests request bookings" ON public.bookings FOR INSERT TO authenticated
  WITH CHECK (
    guest_id = (SELECT auth.uid()) AND status = 'pending' AND created_by = 'guest' AND public.has_role('guest')
    AND NOT public.is_stay_blocked(property_id, room_id, check_in, check_out)
    AND EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.verification_status = 'approved' AND NOT p.suspended AND p.business_type = 'hotel')
    AND NOT public.guest_email_blocked()
    AND public.guest_rate_ok('booking')
  );

DROP POLICY "Guests send messages" ON public.messages;
CREATE POLICY "Guests send messages" ON public.messages FOR INSERT TO authenticated
  WITH CHECK (
    sender_role = 'guest' AND sender_id = (SELECT auth.uid()) AND guest_id = (SELECT auth.uid())
    AND NOT public.guest_email_blocked()
    AND public.guest_rate_ok('message')
  );

-- ============ Auffälligkeiten (Betrugsschutz) ============
CREATE TABLE public.fraud_flags (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('failed_payments','repeat_email','high_amount','no_show','blocked_attempt')),
  ref_key TEXT NOT NULL,
  property_id UUID REFERENCES public.properties(id) ON DELETE CASCADE,
  guest_email TEXT,
  severity TEXT NOT NULL DEFAULT 'medium' CHECK (severity IN ('low','medium','high')),
  details TEXT,
  hits INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','reviewed','dismissed')),
  reviewed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  first_seen_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (kind, ref_key)
);
ALTER TABLE public.fraud_flags ENABLE ROW LEVEL SECURITY;
CREATE INDEX fraud_flags_property_id_idx ON public.fraud_flags(property_id);
CREATE INDEX fraud_flags_reviewed_by_idx ON public.fraud_flags(reviewed_by);
CREATE INDEX fraud_flags_status_idx ON public.fraud_flags(status);
CREATE POLICY "Operators view fraud flags" ON public.fraud_flags FOR SELECT TO authenticated USING (public.is_operator());
CREATE POLICY "Operators review fraud flags" ON public.fraud_flags FOR UPDATE TO authenticated
  USING (public.is_operator()) WITH CHECK (public.is_operator());

-- Schwellenwerte für die automatische Markierung (eine Zeile)
CREATE TABLE public.fraud_settings (
  id BOOLEAN PRIMARY KEY DEFAULT true CHECK (id),
  high_amount NUMERIC(10,2) NOT NULL DEFAULT 2000 CHECK (high_amount > 0),
  failed_payments INTEGER NOT NULL DEFAULT 3 CHECK (failed_payments BETWEEN 1 AND 50),
  repeat_bookings INTEGER NOT NULL DEFAULT 3 CHECK (repeat_bookings BETWEEN 2 AND 50),
  no_shows INTEGER NOT NULL DEFAULT 2 CHECK (no_shows BETWEEN 1 AND 50),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.fraud_settings ENABLE ROW LEVEL SECURITY;
INSERT INTO public.fraud_settings (id) VALUES (true);
CREATE POLICY "Operators view fraud settings" ON public.fraud_settings FOR SELECT TO authenticated USING (public.is_operator());
CREATE POLICY "Operators update fraud settings" ON public.fraud_settings FOR UPDATE TO authenticated
  USING (public.is_operator()) WITH CHECK (public.is_operator());
CREATE TRIGGER fraud_settings_updated_at BEFORE UPDATE ON public.fraud_settings
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
