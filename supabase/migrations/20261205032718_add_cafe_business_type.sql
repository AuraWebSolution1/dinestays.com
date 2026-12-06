-- Neue Betriebsart: Café (verhält sich wie Gasthaus: Tischreservierung, Speisekarte)
ALTER TABLE public.properties DROP CONSTRAINT IF EXISTS properties_business_type_check;
ALTER TABLE public.properties ADD CONSTRAINT properties_business_type_check CHECK (business_type IN ('hotel','restaurant','apartment','cafe'));

-- Eigenes Hero-Hintergrundbild für das Café-Portal
ALTER TABLE public.platform_hero_images DROP CONSTRAINT IF EXISTS platform_hero_images_slot_check;
ALTER TABLE public.platform_hero_images ADD CONSTRAINT platform_hero_images_slot_check CHECK (slot IN ('hotel','apartment','restaurant','cafe'));

-- Automatische Reservierungsbestätigung auch für Cafés
CREATE OR REPLACE FUNCTION public.reservation_fits(_property uuid, _date date, _time time, _party integer)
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
  IF NOT FOUND OR p.business_type NOT IN ('restaurant','cafe') OR NOT p.reservation_enabled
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