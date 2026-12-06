-- Operator-managed hero backgrounds for the public portals (Hotels, Ferienwohnungen, Gasthäuser).
-- Image paths are shown on public pages, so public read is intended.
CREATE TABLE public.platform_hero_images (
  slot TEXT PRIMARY KEY CHECK (slot IN ('hotel', 'apartment', 'restaurant')),
  image_path TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.platform_hero_images ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public reads hero images" ON public.platform_hero_images FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Operators insert hero images" ON public.platform_hero_images FOR INSERT TO authenticated WITH CHECK (public.is_operator());
CREATE POLICY "Operators update hero images" ON public.platform_hero_images FOR UPDATE TO authenticated USING (public.is_operator()) WITH CHECK (public.is_operator());
CREATE POLICY "Operators delete hero images" ON public.platform_hero_images FOR DELETE TO authenticated USING (public.is_operator());

-- Public bucket for platform-wide media; only operators may manage files.
INSERT INTO storage.buckets (id, name, public) VALUES ('platform-media', 'platform-media', true)
  ON CONFLICT (id) DO NOTHING;
CREATE POLICY "Operators upload platform media" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'platform-media' AND public.is_operator());
CREATE POLICY "Operators update platform media" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'platform-media' AND public.is_operator())
  WITH CHECK (bucket_id = 'platform-media' AND public.is_operator());
CREATE POLICY "Operators delete platform media" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'platform-media' AND public.is_operator());
CREATE POLICY "Operators read platform media" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'platform-media' AND public.is_operator());