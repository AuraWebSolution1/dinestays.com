-- QR-Check-in & Check-out für Tischreservierungen im Gasthaus
ALTER TABLE public.table_reservations
  ADD COLUMN checkin_token uuid NOT NULL DEFAULT gen_random_uuid(),
  ADD COLUMN checked_in_at timestamptz,
  ADD COLUMN checked_out_at timestamptz;
CREATE UNIQUE INDEX table_reservations_checkin_token_idx ON public.table_reservations(checkin_token);

-- Token wird immer serverseitig erzeugt und kann danach nicht mehr geändert werden
CREATE OR REPLACE FUNCTION public.table_reservations_checkin_secrets()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    NEW.checkin_token := gen_random_uuid();
    NEW.checked_in_at := NULL;
    NEW.checked_out_at := NULL;
  ELSE
    NEW.checkin_token := OLD.checkin_token;
    -- Gäste dürfen Check-in-Zeiten nicht selbst setzen (nur Gastgeber oder der Check-in-Dienst)
    IF OLD.guest_id = (SELECT auth.uid()) AND NOT EXISTS (
      SELECT 1 FROM public.properties p WHERE p.id = OLD.property_id AND p.owner_id = (SELECT auth.uid())
    ) THEN
      NEW.checked_in_at := OLD.checked_in_at;
      NEW.checked_out_at := OLD.checked_out_at;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.table_reservations_checkin_secrets() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER table_reservations_checkin_secrets BEFORE INSERT OR UPDATE ON public.table_reservations
  FOR EACH ROW EXECUTE FUNCTION public.table_reservations_checkin_secrets();