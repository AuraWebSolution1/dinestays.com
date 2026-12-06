-- Guests may cancel their own upcoming bookings (only the status may change)
CREATE POLICY "Guests cancel own bookings" ON public.bookings FOR UPDATE TO authenticated
  USING (guest_id = (SELECT auth.uid()) AND status IN ('pending','confirmed') AND check_in > current_date)
  WITH CHECK (guest_id = (SELECT auth.uid()) AND status = 'cancelled');

CREATE OR REPLACE FUNCTION public.bookings_guest_cancel_guard()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF (SELECT auth.uid()) IS NOT NULL
     AND OLD.guest_id = (SELECT auth.uid())
     AND NOT EXISTS (SELECT 1 FROM public.properties p WHERE p.id = OLD.property_id AND p.owner_id = (SELECT auth.uid())) THEN
    IF NEW.status <> 'cancelled'
       OR (to_jsonb(NEW) - ARRAY['status','cancelled_at','cancellation_reason','updated_at'])
          <> (to_jsonb(OLD) - ARRAY['status','cancelled_at','cancellation_reason','updated_at']) THEN
      RAISE EXCEPTION 'Gäste können Buchungen nur stornieren.';
    END IF;
    NEW.cancelled_at := now();
    NEW.cancellation_reason := left(NEW.cancellation_reason, 500);
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER bookings_guest_cancel_guard
  BEFORE UPDATE ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION public.bookings_guest_cancel_guard();