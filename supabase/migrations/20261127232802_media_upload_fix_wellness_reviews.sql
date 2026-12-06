-- 1) Bild-Upload: Rechteprüfung über Helper (Eigentümer oder Betreiber), unabhängig von RLS auf properties
CREATE OR REPLACE FUNCTION public.can_manage_property_media(_folder text)
RETURNS boolean LANGUAGE sql STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.properties p
    WHERE p.id::text = _folder
      AND (p.owner_id = (SELECT auth.uid())
           OR EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id = (SELECT auth.uid()) AND r.role = 'operator'))
  );
$$;
REVOKE ALL ON FUNCTION public.can_manage_property_media(text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.can_manage_property_media(text) TO authenticated;

DROP POLICY IF EXISTS "Owners upload media" ON storage.objects;
DROP POLICY IF EXISTS "Owners update media" ON storage.objects;
DROP POLICY IF EXISTS "Owners delete media" ON storage.objects;
DROP POLICY IF EXISTS "Owners read media" ON storage.objects;
CREATE POLICY "Owners upload media" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'property-media' AND public.can_manage_property_media((storage.foldername(name))[1]));
CREATE POLICY "Owners update media" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'property-media' AND public.can_manage_property_media((storage.foldername(name))[1]))
  WITH CHECK (bucket_id = 'property-media' AND public.can_manage_property_media((storage.foldername(name))[1]));
CREATE POLICY "Owners delete media" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'property-media' AND public.can_manage_property_media((storage.foldername(name))[1]));
CREATE POLICY "Owners read media" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'property-media' AND public.can_manage_property_media((storage.foldername(name))[1]));

-- 2) Wellness-Seite
ALTER TABLE public.properties
  ADD COLUMN wellness_enabled BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN wellness_title TEXT CHECK (char_length(wellness_title) <= 120),
  ADD COLUMN wellness_intro TEXT CHECK (char_length(wellness_intro) <= 3000),
  ADD COLUMN wellness_hours TEXT CHECK (char_length(wellness_hours) <= 500),
  ADD COLUMN wellness_cover_path TEXT;

CREATE TABLE public.wellness_offers (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  property_id UUID NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (char_length(name) BETWEEN 1 AND 150),
  description TEXT CHECK (char_length(description) <= 2000),
  category TEXT NOT NULL DEFAULT 'massage' CHECK (category IN ('massage','spa','sauna','beauty','fitness','package','other')),
  duration_minutes INTEGER CHECK (duration_minutes IS NULL OR duration_minutes BETWEEN 5 AND 1440),
  price NUMERIC(10,2) CHECK (price IS NULL OR price >= 0),
  image_path TEXT,
  active BOOLEAN NOT NULL DEFAULT true,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.wellness_offers ENABLE ROW LEVEL SECURITY;
CREATE INDEX wellness_offers_property_id_idx ON public.wellness_offers(property_id);
CREATE POLICY "Public views active wellness" ON public.wellness_offers FOR SELECT TO anon, authenticated
  USING (active = true AND EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.verification_status = 'approved' AND NOT p.suspended));
CREATE POLICY "Owners view wellness" ON public.wellness_offers FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())));
CREATE POLICY "Owners add wellness" ON public.wellness_offers FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())));
CREATE POLICY "Owners update wellness" ON public.wellness_offers FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())));
CREATE POLICY "Owners delete wellness" ON public.wellness_offers FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())));

-- 3) Gästebewertungen (erst nach Freigabe durch das Hotel öffentlich)
CREATE TABLE public.property_reviews (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  property_id UUID NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  booking_id UUID NOT NULL UNIQUE REFERENCES public.bookings(id) ON DELETE CASCADE,
  guest_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  author_name TEXT NOT NULL CHECK (char_length(author_name) BETWEEN 1 AND 80),
  rating SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  title TEXT CHECK (char_length(title) <= 120),
  comment TEXT NOT NULL CHECK (char_length(comment) BETWEEN 10 AND 2000),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  reply TEXT CHECK (char_length(reply) <= 1500),
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.property_reviews ENABLE ROW LEVEL SECURITY;
CREATE INDEX property_reviews_property_id_idx ON public.property_reviews(property_id, status);
CREATE INDEX property_reviews_guest_id_idx ON public.property_reviews(guest_id);

CREATE POLICY "Public views approved reviews" ON public.property_reviews FOR SELECT TO anon, authenticated
  USING (status = 'approved' AND EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.verification_status = 'approved' AND NOT p.suspended));
CREATE POLICY "Guests view own reviews" ON public.property_reviews FOR SELECT TO authenticated
  USING (guest_id = (SELECT auth.uid()));
CREATE POLICY "Guests review own past stays" ON public.property_reviews FOR INSERT TO authenticated
  WITH CHECK (
    guest_id = (SELECT auth.uid()) AND status = 'pending' AND reply IS NULL AND reviewed_at IS NULL
    AND EXISTS (SELECT 1 FROM public.bookings b
      WHERE b.id = booking_id AND b.guest_id = (SELECT auth.uid()) AND b.property_id = property_reviews.property_id
        AND b.status = 'confirmed' AND b.check_out <= current_date)
  );
CREATE POLICY "Guests delete own reviews" ON public.property_reviews FOR DELETE TO authenticated
  USING (guest_id = (SELECT auth.uid()));
CREATE POLICY "Owners view reviews" ON public.property_reviews FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())));
CREATE POLICY "Owners moderate reviews" ON public.property_reviews FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())));
CREATE POLICY "Operators view reviews" ON public.property_reviews FOR SELECT TO authenticated
  USING (public.is_operator());
CREATE POLICY "Operators delete reviews" ON public.property_reviews FOR DELETE TO authenticated
  USING (public.is_operator());

-- Hotel darf nur freigeben/ablehnen und antworten, nie den Gasttext ändern
CREATE FUNCTION public.protect_review_content()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  IF NEW.rating IS DISTINCT FROM OLD.rating OR NEW.comment IS DISTINCT FROM OLD.comment
     OR NEW.title IS DISTINCT FROM OLD.title OR NEW.author_name IS DISTINCT FROM OLD.author_name
     OR NEW.guest_id IS DISTINCT FROM OLD.guest_id OR NEW.booking_id IS DISTINCT FROM OLD.booking_id
     OR NEW.property_id IS DISTINCT FROM OLD.property_id OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
    RAISE EXCEPTION 'Bewertungsinhalte des Gastes können nicht geändert werden.';
  END IF;
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    NEW.reviewed_at := now();
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER protect_review_content BEFORE UPDATE ON public.property_reviews
  FOR EACH ROW EXECUTE FUNCTION public.protect_review_content();

-- Gäste-ID nicht an anonyme Besucher ausliefern
REVOKE SELECT ON public.property_reviews FROM anon;
GRANT SELECT (id, property_id, author_name, rating, title, comment, status, reply, created_at) ON public.property_reviews TO anon;