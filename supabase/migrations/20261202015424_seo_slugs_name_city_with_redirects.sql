-- SEO-freundliche Adressen (Name + Ort). Alte Adressen bleiben als Weiterleitung erhalten.
ALTER TABLE public.properties ADD COLUMN IF NOT EXISTS previous_slugs text[] NOT NULL DEFAULT '{}';
CREATE INDEX IF NOT EXISTS properties_previous_slugs_idx ON public.properties USING gin (previous_slugs);

-- Pflegt die Liste alter Adressen serverseitig; Clients können sie nicht manipulieren.
CREATE OR REPLACE FUNCTION public.track_previous_slugs()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  list text[];
BEGIN
  IF TG_OP = 'INSERT' THEN
    NEW.previous_slugs := '{}';
    RETURN NEW;
  END IF;
  IF NEW.slug IS DISTINCT FROM OLD.slug THEN
    list := array_remove(array_append(array_remove(COALESCE(OLD.previous_slugs, '{}'), OLD.slug), OLD.slug), NEW.slug);
    IF array_length(list, 1) > 20 THEN
      list := list[array_length(list, 1) - 19:];
    END IF;
    NEW.previous_slugs := list;
  ELSE
    NEW.previous_slugs := OLD.previous_slugs;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS properties_track_previous_slugs ON public.properties;
CREATE TRIGGER properties_track_previous_slugs
BEFORE INSERT OR UPDATE ON public.properties
FOR EACH ROW EXECUTE FUNCTION public.track_previous_slugs();

GRANT SELECT (previous_slugs) ON public.properties TO anon, authenticated;

-- Einmalige Umstellung bestehender Betriebe auf name-ort
CREATE OR REPLACE FUNCTION pg_temp.seo_slug(t text)
RETURNS text
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT left(trim(both '-' FROM regexp_replace(
    translate(
      replace(replace(replace(replace(lower(coalesce(t, '')), 'ä', 'ae'), 'ö', 'oe'), 'ü', 'ue'), 'ß', 'ss'),
      'àáâãåèéêëìíîïòóôõùúûýÿçñ', 'aaaaaeeeeiiiioooouuuyycn'),
    '[^a-z0-9]+', '-', 'g')), 60);
$$;

DO $$
DECLARE
  r record;
  base text;
  city text;
  cand text;
  n int;
BEGIN
  FOR r IN SELECT id, name, slug, address, weather_location FROM public.properties ORDER BY created_at LOOP
    city := pg_temp.seo_slug(coalesce(substring(r.address FROM '\d{4,5}\s+([^,\n]+)'), split_part(coalesce(r.weather_location, ''), ',', 1)));
    base := pg_temp.seo_slug(r.name);
    IF base = '' THEN
      base := r.slug;
    END IF;
    IF city <> '' AND position(city IN base) = 0 THEN
      base := trim(both '-' FROM left(base || '-' || city, 80));
    END IF;
    cand := base;
    n := 2;
    WHILE EXISTS (SELECT 1 FROM public.properties WHERE slug = cand AND id <> r.id) LOOP
      cand := base || '-' || n;
      n := n + 1;
    END LOOP;
    IF cand <> r.slug THEN
      UPDATE public.properties SET slug = cand WHERE id = r.id;
    END IF;
  END LOOP;
END;
$$;