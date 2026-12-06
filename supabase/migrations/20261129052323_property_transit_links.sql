-- ÖPNV-Anbindung: Haltestellen, Fahrpläne, Ticket- und Verbindungslinks je Betrieb
CREATE TABLE public.property_transit_links (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  property_id UUID NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  kind TEXT NOT NULL DEFAULT 'bus' CHECK (kind IN ('bus','train','tram','airport','shuttle','ticket','other')),
  label TEXT NOT NULL CHECK (char_length(label) BETWEEN 1 AND 100),
  note TEXT CHECK (note IS NULL OR char_length(note) <= 160),
  url TEXT CHECK (url IS NULL OR (url ~ '^https://' AND char_length(url) <= 500)),
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX property_transit_links_property_id_idx ON public.property_transit_links(property_id);
ALTER TABLE public.property_transit_links ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public views transit links" ON public.property_transit_links FOR SELECT TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.verification_status = 'approved'));
CREATE POLICY "Owners view transit links" ON public.property_transit_links FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())));
CREATE POLICY "Owners add transit links" ON public.property_transit_links FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())));
CREATE POLICY "Owners update transit links" ON public.property_transit_links FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())));
CREATE POLICY "Owners delete transit links" ON public.property_transit_links FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())));
