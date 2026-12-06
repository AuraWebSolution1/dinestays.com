ALTER TABLE public.properties
  ADD COLUMN IF NOT EXISTS weather_location TEXT CHECK (weather_location IS NULL OR char_length(weather_location) <= 120),
  ADD COLUMN IF NOT EXISTS weather_latitude DOUBLE PRECISION CHECK (weather_latitude IS NULL OR (weather_latitude BETWEEN -90 AND 90)),
  ADD COLUMN IF NOT EXISTS weather_longitude DOUBLE PRECISION CHECK (weather_longitude IS NULL OR (weather_longitude BETWEEN -180 AND 180));

COMMENT ON COLUMN public.properties.weather_location IS 'Ortsname für das Live-Wetter (überschreibt Adresse)';
COMMENT ON COLUMN public.properties.weather_latitude IS 'Breitengrad für das Live-Wetter (hat Vorrang)';
COMMENT ON COLUMN public.properties.weather_longitude IS 'Längengrad für das Live-Wetter (hat Vorrang)';