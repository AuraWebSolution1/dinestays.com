-- Preispläne der Landingpage, nur vom Plattformbetreiber änderbar, öffentlich lesbar (Marketing-Inhalt).
CREATE TABLE public.platform_pricing_tiers (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  price TEXT NOT NULL,
  unit TEXT NOT NULL DEFAULT '',
  audience TEXT NOT NULL DEFAULT '',
  features TEXT[] NOT NULL DEFAULT '{}',
  highlight BOOLEAN NOT NULL DEFAULT false,
  cta_label TEXT NOT NULL DEFAULT 'Demo anfragen',
  active BOOLEAN NOT NULL DEFAULT true,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.platform_pricing_tiers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public reads active tiers" ON public.platform_pricing_tiers FOR SELECT TO anon, authenticated USING (active = true OR public.is_operator());
CREATE POLICY "Operators insert tiers" ON public.platform_pricing_tiers FOR INSERT TO authenticated WITH CHECK (public.is_operator());
CREATE POLICY "Operators update tiers" ON public.platform_pricing_tiers FOR UPDATE TO authenticated USING (public.is_operator()) WITH CHECK (public.is_operator());
CREATE POLICY "Operators delete tiers" ON public.platform_pricing_tiers FOR DELETE TO authenticated USING (public.is_operator());
CREATE INDEX platform_pricing_tiers_sort_idx ON public.platform_pricing_tiers (sort_order);

CREATE FUNCTION public.touch_pricing_tier_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$;
CREATE TRIGGER platform_pricing_tiers_touch BEFORE UPDATE ON public.platform_pricing_tiers
  FOR EACH ROW EXECUTE FUNCTION public.touch_pricing_tier_updated_at();

INSERT INTO public.platform_pricing_tiers (name, price, unit, audience, features, highlight, cta_label, sort_order) VALUES
('Basis', '49 €', '/ Monat', 'Ferienwohnungen & kleine Gastgeber bis 5 Einheiten', ARRAY['Hotelseite im eigenen Design','Direktbuchung & Anfragen','Gästebereich mit Rechnungen','E-Mail-Benachrichtigungen','SSL & Hosting in Deutschland'], false, 'Demo anfragen', 1),
('Business', '99 €', '/ Monat', 'Pensionen & Boutique-Hotels bis 30 Zimmer', ARRAY['Alles aus Basis','Zimmer, Preispläne & Extras','Hero-Slider & Buchungsmaske anpassbar','Zahlungsarten frei wählbar','E-Mail-Branding & FAQ-Chatbot'], true, 'Demo anfragen', 2),
('Premium', 'auf Anfrage', '', 'Hotels & Gruppen mit mehreren Häusern', ARRAY['Alles aus Business','Channel-Manager & PMS-Schnittstellen','Individuelle Integrationen','Persönlicher Ansprechpartner','SLA & Priorität-Support'], false, 'Angebot anfordern', 3);