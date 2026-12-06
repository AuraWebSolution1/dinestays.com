-- STORAGE-02: invoice file policies must check the uploaded file path (objects.name), not properties.name
DROP POLICY IF EXISTS "Owners upload invoice files" ON storage.objects;
DROP POLICY IF EXISTS "Owners and guests read invoice files" ON storage.objects;
DROP POLICY IF EXISTS "Owners delete invoice files" ON storage.objects;

CREATE POLICY "Owners upload invoice files" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'invoices' AND EXISTS (SELECT 1 FROM public.properties p
    WHERE p.id::text = (storage.foldername(objects.name))[1] AND p.owner_id = (SELECT auth.uid())));
CREATE POLICY "Owners and guests read invoice files" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'invoices' AND (
    EXISTS (SELECT 1 FROM public.properties p WHERE p.id::text = (storage.foldername(objects.name))[1] AND p.owner_id = (SELECT auth.uid()))
    OR EXISTS (SELECT 1 FROM public.invoices i WHERE i.file_path = objects.name)
  ));
CREATE POLICY "Owners delete invoice files" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'invoices' AND EXISTS (SELECT 1 FROM public.properties p
    WHERE p.id::text = (storage.foldername(objects.name))[1] AND p.owner_id = (SELECT auth.uid())));

-- RPC-01: helpers only for logged-in users (RLS policies + edge functions need authenticated)
REVOKE EXECUTE ON FUNCTION public.has_role(text), public.has_staff_role(text), public.is_operator(), public.guest_email_blocked(), public.guest_rate_ok(text), public.is_stay_blocked(uuid, uuid, date, date), public.reservation_fits(uuid, date, time without time zone, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(text), public.has_staff_role(text), public.is_operator(), public.guest_email_blocked(), public.guest_rate_ok(text), public.is_stay_blocked(uuid, uuid, date, date), public.reservation_fits(uuid, date, time without time zone, integer) TO authenticated;

-- RPC-01: trigger functions need no EXECUTE grants (triggers keep firing)
REVOKE EXECUTE ON FUNCTION public.audit_row_change(), public.bookings_guest_cancel_guard(), public.bookings_set_checkin_secrets(), public.content_translations_touch(), public.guard_booking_payment(), public.guard_property_online_providers(), public.guard_reservation_update(), public.handle_new_user(), public.limit_property_excursions(), public.normalize_tax_details(), public.prepare_domain_order(), public.protect_domain_status(), public.protect_property_verification(), public.protect_review_content(), public.protect_sender_verification(), public.protect_suspended(), public.support_message_status(), public.tax_details_require_review(), public.update_updated_at_column() FROM PUBLIC, anon, authenticated;

-- POSTGREST-01: drop unused TRUNCATE/TRIGGER/REFERENCES privileges on every public table
DO $$
DECLARE t record;
BEGIN
  FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP
    EXECUTE format('REVOKE TRUNCATE, TRIGGER, REFERENCES ON public.%I FROM anon, authenticated', t.tablename);
  END LOOP;
END $$;