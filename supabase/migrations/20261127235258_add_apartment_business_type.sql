ALTER TABLE public.properties DROP CONSTRAINT IF EXISTS properties_business_type_check;
ALTER TABLE public.properties ADD CONSTRAINT properties_business_type_check CHECK (business_type IN ('hotel','restaurant','apartment'));

DROP POLICY "Guests request bookings" ON public.bookings;
CREATE POLICY "Guests request bookings" ON public.bookings FOR INSERT TO authenticated
  WITH CHECK (
    guest_id = (SELECT auth.uid()) AND status = 'pending' AND created_by = 'guest' AND public.has_role('guest')
    AND NOT public.is_stay_blocked(property_id, room_id, check_in, check_out)
    AND EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.verification_status = 'approved' AND NOT p.suspended AND p.business_type IN ('hotel','apartment'))
    AND NOT public.guest_email_blocked()
    AND public.guest_rate_ok('booking')
  );