ALTER TABLE public.properties
  ADD COLUMN IF NOT EXISTS about_text TEXT,
  ADD COLUMN IF NOT EXISTS arrival_text TEXT,
  ADD COLUMN IF NOT EXISTS house_rules TEXT;

ALTER TABLE public.properties
  ADD CONSTRAINT properties_about_text_len CHECK (about_text IS NULL OR char_length(about_text) <= 5000),
  ADD CONSTRAINT properties_arrival_text_len CHECK (arrival_text IS NULL OR char_length(arrival_text) <= 3000),
  ADD CONSTRAINT properties_house_rules_len CHECK (house_rules IS NULL OR char_length(house_rules) <= 3000);