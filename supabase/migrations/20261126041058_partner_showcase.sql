-- Opt-in: hotels can present themselves in the partner slider on the platform home page.
ALTER TABLE public.properties
  ADD COLUMN showcase_enabled BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN showcase_text TEXT CHECK (showcase_text IS NULL OR char_length(showcase_text) <= 240),
  ADD COLUMN showcase_image_path TEXT;
CREATE INDEX properties_showcase_idx ON public.properties(showcase_enabled) WHERE showcase_enabled = true;
