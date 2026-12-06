-- Freigabe-Status der Hotelseite (nur 'approved' ist öffentlich)
ALTER TABLE public.properties
  ADD COLUMN verification_status TEXT NOT NULL DEFAULT 'draft' CHECK (verification_status IN ('draft','submitted','approved','rejected')),
  ADD COLUMN verification_note TEXT CHECK (verification_note IS NULL OR char_length(verification_note) <= 1000),
  ADD COLUMN verification_submitted_at TIMESTAMPTZ,
  ADD COLUMN verified_at TIMESTAMPTZ;
CREATE INDEX properties_verification_status_idx ON public.properties(verification_status);

-- Steuerdaten getrennt und privat (nur Inhaber + Betreiber)
CREATE TABLE public.property_tax_details (
  property_id UUID NOT NULL PRIMARY KEY REFERENCES public.properties(id) ON DELETE CASCADE,
  legal_name TEXT CHECK (legal_name IS NULL OR char_length(legal_name) <= 200),
  tax_number TEXT NOT NULL CHECK (tax_number ~ '^[0-9 /]+$' AND length(regexp_replace(tax_number, '[^0-9]', '', 'g')) BETWEEN 10 AND 13),
  small_business BOOLEAN NOT NULL DEFAULT false,
  vat_id TEXT CHECK (vat_id IS NULL OR vat_id ~ '^[A-Z]{2}[A-Z0-9+*]{2,12}$'),
  vies_valid BOOLEAN,
  vies_name TEXT,
  vies_checked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT vat_required_unless_small_business CHECK (small_business OR vat_id IS NOT NULL)
);
ALTER TABLE public.property_tax_details ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners view tax details" ON public.property_tax_details FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())));
CREATE POLICY "Operators view tax details" ON public.property_tax_details FOR SELECT TO authenticated
  USING (public.is_operator());
CREATE POLICY "Owners add tax details" ON public.property_tax_details FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())));
CREATE POLICY "Owners update tax details" ON public.property_tax_details FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())));
CREATE TRIGGER property_tax_details_updated_at BEFORE UPDATE ON public.property_tax_details FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Normalisiert Eingaben; VIES-Ergebnis darf nur der Server setzen
CREATE OR REPLACE FUNCTION public.normalize_tax_details()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public
AS $$
DECLARE
  is_client boolean := auth.role() IN ('authenticated', 'anon');
BEGIN
  NEW.vat_id := NULLIF(upper(regexp_replace(coalesce(NEW.vat_id, ''), '[\s.\-]', '', 'g')), '');
  NEW.tax_number := btrim(regexp_replace(NEW.tax_number, '\s+', ' ', 'g'));
  NEW.legal_name := NULLIF(btrim(coalesce(NEW.legal_name, '')), '');
  IF TG_OP = 'INSERT' THEN
    IF is_client THEN
      NEW.vies_valid := NULL; NEW.vies_name := NULL; NEW.vies_checked_at := NULL;
    END IF;
    RETURN NEW;
  END IF;
  IF NEW.vat_id IS DISTINCT FROM OLD.vat_id THEN
    NEW.vies_valid := NULL; NEW.vies_name := NULL; NEW.vies_checked_at := NULL;
  ELSIF is_client THEN
    NEW.vies_valid := OLD.vies_valid; NEW.vies_name := OLD.vies_name; NEW.vies_checked_at := OLD.vies_checked_at;
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER property_tax_details_normalize BEFORE INSERT OR UPDATE ON public.property_tax_details FOR EACH ROW EXECUTE FUNCTION public.normalize_tax_details();

-- Geänderte Steuerdaten einer freigegebenen Seite müssen erneut geprüft werden
CREATE OR REPLACE FUNCTION public.tax_details_require_review()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public
AS $$
BEGIN
  IF NEW.tax_number IS DISTINCT FROM OLD.tax_number OR NEW.vat_id IS DISTINCT FROM OLD.vat_id
     OR NEW.small_business IS DISTINCT FROM OLD.small_business OR NEW.legal_name IS DISTINCT FROM OLD.legal_name THEN
    UPDATE public.properties SET verification_status = 'submitted'
    WHERE id = NEW.property_id AND verification_status = 'approved';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER property_tax_details_review AFTER UPDATE ON public.property_tax_details FOR EACH ROW EXECUTE FUNCTION public.tax_details_require_review();

-- Unternehmen dürfen nur einreichen/zurückziehen, freigeben nur der Betreiber
CREATE OR REPLACE FUNCTION public.protect_property_verification()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public
AS $$
DECLARE
  is_client boolean := auth.role() IN ('authenticated', 'anon') AND NOT public.is_operator();
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF is_client THEN
      NEW.verification_status := 'draft'; NEW.verification_note := NULL;
      NEW.verification_submitted_at := NULL; NEW.verified_at := NULL;
    END IF;
    RETURN NEW;
  END IF;
  IF NOT is_client THEN
    IF NEW.verification_status = 'approved' AND OLD.verification_status IS DISTINCT FROM 'approved' THEN
      NEW.verified_at := now();
    END IF;
    RETURN NEW;
  END IF;
  NEW.verification_note := OLD.verification_note;
  NEW.verified_at := OLD.verified_at;
  NEW.verification_submitted_at := OLD.verification_submitted_at;
  IF NEW.verification_status IS DISTINCT FROM OLD.verification_status THEN
    IF NEW.verification_status = 'submitted' THEN
      IF NOT EXISTS (SELECT 1 FROM public.property_tax_details t WHERE t.property_id = NEW.id) THEN
        RAISE EXCEPTION 'Bitte hinterlegen Sie zuerst Steuernummer und USt-IdNr.';
      END IF;
      NEW.verification_submitted_at := now();
    ELSIF NEW.verification_status <> 'draft' THEN
      RAISE EXCEPTION 'Die Freigabe erfolgt ausschließlich durch den Plattformbetreiber.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER properties_protect_verification BEFORE INSERT OR UPDATE ON public.properties FOR EACH ROW EXECUTE FUNCTION public.protect_property_verification();

-- Öffentlich sichtbar nur nach Freigabe
DROP POLICY "Anyone can view properties" ON public.properties;
CREATE POLICY "Public views approved properties" ON public.properties FOR SELECT TO anon, authenticated USING (verification_status = 'approved');
CREATE POLICY "Owners view own properties" ON public.properties FOR SELECT TO authenticated USING ((SELECT auth.uid()) = owner_id);
CREATE POLICY "Operators view properties" ON public.properties FOR SELECT TO authenticated USING (public.is_operator());

DROP POLICY "Public views active rooms" ON public.rooms;
CREATE POLICY "Public views active rooms" ON public.rooms FOR SELECT TO anon, authenticated
  USING (active = true AND EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.verification_status = 'approved'));
DROP POLICY "Public views active rate plans" ON public.rate_plans;
CREATE POLICY "Public views active rate plans" ON public.rate_plans FOR SELECT TO anon, authenticated
  USING (active = true AND EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.verification_status = 'approved'));
DROP POLICY "Public views active offers" ON public.offers;
CREATE POLICY "Public views active offers" ON public.offers FOR SELECT TO anon, authenticated
  USING (active = true AND EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.verification_status = 'approved'));
DROP POLICY "Public views active places" ON public.property_places;
CREATE POLICY "Public views active places" ON public.property_places FOR SELECT TO anon, authenticated
  USING (active = true AND EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.verification_status = 'approved'));
DROP POLICY "Public views property images" ON public.property_images;
CREATE POLICY "Public views property images" ON public.property_images FOR SELECT TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.verification_status = 'approved'));
CREATE POLICY "Owners view images" ON public.property_images FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())));

-- Buchungen nur bei freigegebenen Unterkünften
DROP POLICY "Guests request bookings" ON public.bookings;
CREATE POLICY "Guests request bookings" ON public.bookings FOR INSERT TO authenticated
  WITH CHECK (
    guest_id = (SELECT auth.uid()) AND status = 'pending' AND created_by = 'guest' AND public.has_role('guest')
    AND NOT public.is_stay_blocked(property_id, room_id, check_in, check_out)
    AND EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.verification_status = 'approved')
  );