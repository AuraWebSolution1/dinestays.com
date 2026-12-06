-- Lebensmittelinformationen (LMIV): Speisen mit Allergenen & Zusatzstoffen je Gasthaus
CREATE TABLE public.menu_items (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  property_id UUID NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  category TEXT NOT NULL DEFAULT 'Hauptgerichte' CHECK (char_length(category) BETWEEN 1 AND 60),
  name TEXT NOT NULL CHECK (char_length(name) BETWEEN 1 AND 120),
  description TEXT CHECK (description IS NULL OR char_length(description) <= 400),
  price NUMERIC(10,2) CHECK (price IS NULL OR price >= 0),
  allergens TEXT[] NOT NULL DEFAULT '{}' CHECK (allergens <@ ARRAY['gluten','crustaceans','eggs','fish','peanuts','soy','milk','nuts','celery','mustard','sesame','sulphites','lupin','molluscs']::TEXT[]),
  additives TEXT[] NOT NULL DEFAULT '{}' CHECK (additives <@ ARRAY['1','2','3','4','5','6','7','8','9','10','11','12']::TEXT[]),
  vegetarian BOOLEAN NOT NULL DEFAULT false,
  vegan BOOLEAN NOT NULL DEFAULT false,
  active BOOLEAN NOT NULL DEFAULT true,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX menu_items_property_id_idx ON public.menu_items(property_id);
ALTER TABLE public.menu_items ENABLE ROW LEVEL SECURITY;

-- Speisekarte ist öffentlicher Inhalt: sichtbar, wenn aktiv und Betrieb freigegeben
CREATE POLICY "Public views active menu items" ON public.menu_items FOR SELECT TO anon, authenticated
  USING (active = true AND EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.verification_status = 'approved'));
CREATE POLICY "Owners view own menu items" ON public.menu_items FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())));
CREATE POLICY "Owners add menu items" ON public.menu_items FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())));
CREATE POLICY "Owners update menu items" ON public.menu_items FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())));
CREATE POLICY "Owners delete menu items" ON public.menu_items FOR DELETE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.properties p WHERE p.id = property_id AND p.owner_id = (SELECT auth.uid())));
CREATE POLICY "Operators view menu items" ON public.menu_items FOR SELECT TO authenticated
  USING (public.is_operator());

CREATE OR REPLACE FUNCTION public.menu_items_touch()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;
CREATE TRIGGER menu_items_touch BEFORE UPDATE ON public.menu_items
  FOR EACH ROW EXECUTE FUNCTION public.menu_items_touch();

-- Allgemeiner Hinweis (z. B. Spuren, Kreuzkontamination) je Betrieb
ALTER TABLE public.properties ADD COLUMN food_info_note TEXT CHECK (food_info_note IS NULL OR char_length(food_info_note) <= 600);
