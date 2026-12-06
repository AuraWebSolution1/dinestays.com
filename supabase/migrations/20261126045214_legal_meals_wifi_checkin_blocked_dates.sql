-- Rechtstexte, WLAN, Verpflegung, Speisekarte, Check-in je Unterkunft
ALTER TABLE public.properties
  ADD COLUMN legal_imprint text,
  ADD COLUMN legal_terms text,
  ADD COLUMN legal_travel_policy text,
  ADD COLUMN legal_privacy text,
  ADD COLUMN wifi_available boolean NOT NULL DEFAULT false,
  ADD COLUMN wifi_info text,
  ADD COLUMN meal_breakfast_price numeric(10,2) CHECK (meal_breakfast_price IS NULL OR meal_breakfast_price >= 0),
  ADD COLUMN meal_half_board_price numeric(10,2) CHECK (meal_half_board_price IS NULL OR meal_half_board_price >= 0),
  ADD COLUMN meal_full_board_price numeric(10,2) CHECK (meal_full_board_price IS NULL OR meal_full_board_price >= 0),
  ADD COLUMN meal_child_percent integer NOT NULL DEFAULT 50 CHECK (meal_child_percent BETWEEN 0 AND 100),
  ADD COLUMN menu_path text,
  ADD COLUMN checkin_enabled boolean NOT NULL DEFAULT true;

-- Verpflegung, Check-in/out und Stornierung je Buchung
ALTER TABLE public.bookings
  ADD COLUMN meal_plan text CHECK (meal_plan IS NULL OR meal_plan IN ('breakfast','half_board','full_board')),
  ADD COLUMN meal_total numeric(10,2) NOT NULL DEFAULT 0 CHECK (meal_total >= 0),
  ADD COLUMN checkin_token uuid NOT NULL DEFAULT gen_random_uuid(),
  ADD COLUMN checkin_pin text NOT NULL DEFAULT lpad(floor(random() * 1000000)::int::text, 6, '0'),
  ADD COLUMN checked_in_at timestamptz,
  ADD COLUMN checked_out_at timestamptz,
  ADD COLUMN cancelled_at timestamptz,
  ADD COLUMN cancellation_reason text;
CREATE UNIQUE INDEX bookings_checkin_token_idx ON public.bookings(checkin_token);
CREATE INDEX bookings_checkin_pin_idx ON public.bookings(property_id, checkin_pin);

-- Token und PIN werden immer serverseitig erzeugt, nie vom Client übernommen
CREATE OR REPLACE FUNCTION public.bookings_set_checkin_secrets()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.checkin_token := gen_random_uuid();
  NEW.checkin_pin := lpad(floor(random() * 1000000)::int::text, 6, '0');
  NEW.checked_in_at := NULL;
  NEW.checked_out_at := NULL;
  RETURN NEW;
END;
$$;
CREATE TRIGGER bookings_checkin_secrets BEFORE INSERT ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION public.bookings_set_checkin_secrets();

-- Gesperrte Tage (ganzes Haus oder einzelnes Zimmer), Enddatum inklusive
CREATE TABLE public.property_blocked_dates (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  property_id uuid NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  room_id uuid REFERENCES public.rooms(id) ON DELETE CASCADE,
  start_date date NOT NULL,
  end_date date NOT NULL,
  reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (end_date >= start_date)
);
ALTER TABLE public.property_blocked_dates ENABLE ROW LEVEL SECURITY;
CREATE INDEX property_blocked_dates_property_idx ON public.property_blocked_dates(property_id, start_date);
CREATE INDEX property_blocked_dates_room_idx ON public.property_blocked_dates(room_id);

CREATE POLICY "Owners view blocked dates" ON public.property_blocked_dates FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())));
CREATE POLICY "Owners add blocked dates" ON public.property_blocked_dates FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())));
CREATE POLICY "Owners update blocked dates" ON public.property_blocked_dates FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())));
CREATE POLICY "Owners delete blocked dates" ON public.property_blocked_dates FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())));

-- Prüft nur, ob ein Zeitraum gesperrt ist (true/false), ohne Sperrgründe preiszugeben
CREATE FUNCTION public.is_stay_blocked(_property_id uuid, _room_id uuid, _check_in date, _check_out date)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.property_blocked_dates d
    WHERE d.property_id = _property_id
      AND (d.room_id IS NULL OR _room_id IS NULL OR d.room_id = _room_id)
      AND d.start_date < _check_out
      AND d.end_date >= _check_in
  );
$$;
GRANT EXECUTE ON FUNCTION public.is_stay_blocked(uuid, uuid, date, date) TO authenticated;

-- Gäste können gesperrte Zeiträume nicht anfragen
DROP POLICY "Guests request bookings" ON public.bookings;
CREATE POLICY "Guests request bookings" ON public.bookings FOR INSERT TO authenticated
  WITH CHECK (
    guest_id = (SELECT auth.uid()) AND status = 'pending' AND created_by = 'guest' AND public.has_role('guest')
    AND NOT public.is_stay_blocked(property_id, room_id, check_in, check_out)
  );