-- Mehrsprachige Hotelseiten: aktivierte Sprachen je Unterkunft + übersetzte Inhalte
ALTER TABLE public.properties
  ADD COLUMN languages TEXT[] NOT NULL DEFAULT '{}'
  CONSTRAINT properties_languages_check CHECK (languages <@ ARRAY['en','it','nl']::text[]);

CREATE TABLE public.content_translations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  property_id UUID NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  entity TEXT NOT NULL CHECK (entity IN ('property','room','rate_plan','offer','place','image')),
  entity_id UUID NOT NULL,
  field TEXT NOT NULL CHECK (field ~ '^[a-z_]{1,40}$'),
  lang TEXT NOT NULL CHECK (lang IN ('en','it','nl')),
  text TEXT NOT NULL CHECK (char_length(text) <= 20000),
  source_hash TEXT NOT NULL DEFAULT '',
  manual BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT content_translations_unique UNIQUE (entity, entity_id, field, lang)
);

CREATE INDEX content_translations_property_lang_idx ON public.content_translations(property_id, lang);

ALTER TABLE public.content_translations ENABLE ROW LEVEL SECURITY;

-- Besucher sehen Übersetzungen nur von freigegebenen, nicht gesperrten Hotels
CREATE POLICY "Public views translations of live hotels" ON public.content_translations
  FOR SELECT TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.verification_status = 'approved' AND NOT p.suspended));

CREATE POLICY "Owners view own translations" ON public.content_translations
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())));

CREATE POLICY "Operators view translations" ON public.content_translations
  FOR SELECT TO authenticated
  USING (public.is_operator());

CREATE POLICY "Owners add translations" ON public.content_translations
  FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())));

CREATE POLICY "Owners update translations" ON public.content_translations
  FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())));

CREATE POLICY "Owners delete translations" ON public.content_translations
  FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())));

CREATE OR REPLACE FUNCTION public.content_translations_touch()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER content_translations_touch BEFORE UPDATE ON public.content_translations
  FOR EACH ROW EXECUTE FUNCTION public.content_translations_touch();