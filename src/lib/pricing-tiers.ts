import type { Tables } from '@/integrations/supabase/helpers';

export type PricingTier = Tables<'platform_pricing_tiers'>;

/** Fallback when the database is unavailable – mirrors the initial seed. */
export const DEFAULT_TIERS: Pick<PricingTier, 'id' | 'name' | 'price' | 'unit' | 'audience' | 'features' | 'highlight' | 'cta_label'>[] = [
	{ id: 'basis', name: 'Basis', price: '49 €', unit: '/ Monat', audience: 'Ferienwohnungen & kleine Gastgeber bis 5 Einheiten', features: ['Hotelseite im eigenen Design', 'Direktbuchung & Anfragen', 'Gästebereich mit Rechnungen', 'E-Mail-Benachrichtigungen', 'SSL & Hosting in Deutschland'], highlight: false, cta_label: 'Demo anfragen' },
	{ id: 'business', name: 'Business', price: '99 €', unit: '/ Monat', audience: 'Pensionen & Boutique-Hotels bis 30 Zimmer', features: ['Alles aus Basis', 'Zimmer, Preispläne & Extras', 'Hero-Slider & Buchungsmaske anpassbar', 'Zahlungsarten frei wählbar', 'E-Mail-Branding & FAQ-Chatbot'], highlight: true, cta_label: 'Demo anfragen' },
	{ id: 'premium', name: 'Premium', price: 'auf Anfrage', unit: '', audience: 'Hotels & Gruppen mit mehreren Häusern', features: ['Alles aus Business', 'Channel-Manager & PMS-Schnittstellen', 'Individuelle Integrationen', 'Persönlicher Ansprechpartner', 'SLA & Priorität-Support'], highlight: false, cta_label: 'Angebot anfordern' }
];
