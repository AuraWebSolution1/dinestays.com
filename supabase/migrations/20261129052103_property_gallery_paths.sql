-- Bis zu 5 Galeriebilder pro Betrieb für die Portal-Kacheln (Zimmer, Wohnung, Gaststube …)
ALTER TABLE public.properties ADD COLUMN gallery_paths TEXT[] NOT NULL DEFAULT '{}'
  CHECK (cardinality(gallery_paths) <= 5);
