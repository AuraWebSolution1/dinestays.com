import type { Tables } from '@/integrations/supabase/helpers';

type LegalKey = 'legal_imprint' | 'legal_privacy' | 'legal_terms' | 'legal_travel_policy' | 'legal_withdrawal';

export interface LegalDoc {
	key: LegalKey;
	label: string;
	hint: string;
}

export const LEGAL_DOCS: LegalDoc[] = [
	{ key: 'legal_imprint', label: 'Impressum', hint: 'Name, Anschrift, Vertretungsberechtigte, Kontakt, Register- und USt-IdNr.' },
	{ key: 'legal_privacy', label: 'Datenschutz', hint: 'Datenschutzerklärung nach DSGVO für Ihre Hotelseite.' },
	{ key: 'legal_terms', label: 'AGB', hint: 'Allgemeine Geschäftsbedingungen für Beherbergungsverträge.' },
	{ key: 'legal_travel_policy', label: 'Reiserichtlinien', hint: 'Storno- und Zahlungsbedingungen, Hausordnung, Haustiere, Ruhezeiten.' },
	{ key: 'legal_withdrawal', label: 'Widerrufsbelehrung', hint: 'Wird bei Online-Zahlung als PDF an die Buchungsbestätigung angehängt. Leer = Standardhinweis (kein Widerrufsrecht bei Beherbergung zu festen Terminen, § 312g Abs. 2 Nr. 9 BGB).' },
];

export const legalText = (p: Pick<Tables<'properties'>, LegalKey>, key: LegalKey) => (p[key] ?? '').trim();

/** Documents a guest must accept before booking (AGB, Reiserichtlinien) – only those filled in. */
export const legalDocsFor = (p: Pick<Tables<'properties'>, LegalKey>) =>
	LEGAL_DOCS.filter((d) => (d.key === 'legal_terms' || d.key === 'legal_travel_policy') && legalText(p, d.key));
