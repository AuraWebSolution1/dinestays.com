-- Bildtitel für die Betriebsgalerie (parallel zu gallery_paths, max. 5)
ALTER TABLE public.properties ADD COLUMN gallery_captions TEXT[] NOT NULL DEFAULT '{}'
  CHECK (cardinality(gallery_captions) <= 5);

-- Bis zu 5 Bilder mit Titel je Zimmer / Wohnung
ALTER TABLE public.rooms ADD COLUMN gallery_paths TEXT[] NOT NULL DEFAULT '{}'
  CHECK (cardinality(gallery_paths) <= 5);
ALTER TABLE public.rooms ADD COLUMN gallery_captions TEXT[] NOT NULL DEFAULT '{}'
  CHECK (cardinality(gallery_captions) <= 5);

-- Bestehendes Zimmerbild als erstes Galeriebild übernehmen
UPDATE public.rooms SET gallery_paths = ARRAY[image_path], gallery_captions = ARRAY['']
  WHERE image_path IS NOT NULL AND cardinality(gallery_paths) = 0;