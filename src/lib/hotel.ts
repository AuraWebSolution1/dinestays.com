import type { LucideIcon } from 'lucide-react';
import { Banknote, Building2, CreditCard, FileText, Landmark, Wallet, Sparkles, UtensilsCrossed, Mountain, ConciergeBell, Gift, ShieldCheck } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/helpers';

export const PAYMENT_METHODS: { id: string; label: string; description: string; icon: LucideIcon }[] = [
	{ id: 'card', label: 'Kreditkarte', description: 'Visa, Mastercard, American Express', icon: CreditCard },
	{ id: 'paypal', label: 'PayPal', description: 'Zahlung über das PayPal-Konto', icon: Wallet },
	{ id: 'klarna', label: 'Klarna', description: 'Sofort oder später bezahlen', icon: Banknote },
	{ id: 'sepa', label: 'SEPA-Lastschrift', description: 'Abbuchung vom Bankkonto', icon: Landmark },
	{ id: 'invoice', label: 'Rechnung', description: 'Zahlung per Überweisung nach Rechnung', icon: FileText },
	{ id: 'onsite', label: 'Zahlung vor Ort', description: 'Bar oder Karte bei Anreise', icon: Building2 },
];

/** Online payment with automatic split – offered when the hotel connected the provider. */
export const ONLINE_METHODS: { id: string; provider: 'stripe' | 'paypal' | 'mollie'; label: string; description: string; icon: LucideIcon }[] = [
	{ id: 'online_card', provider: 'stripe', label: 'Kreditkarte – jetzt online bezahlen', description: 'Visa, Mastercard, Amex, Apple Pay, Google Pay', icon: CreditCard },
	{ id: 'online_paypal', provider: 'paypal', label: 'PayPal – jetzt online bezahlen', description: 'Sicher bezahlen mit Ihrem PayPal-Konto', icon: Wallet },
	{ id: 'online_mollie', provider: 'mollie', label: 'Mollie – jetzt online bezahlen', description: 'Kreditkarte, iDEAL, Bancontact und mehr', icon: ShieldCheck },
];

export const onlineProviderOf = (id: string | null | undefined) => ONLINE_METHODS.find((m) => m.id === id)?.provider ?? null;

export const paymentLabel = (id: string | null | undefined) =>
	[...ONLINE_METHODS, ...PAYMENT_METHODS].find((m) => m.id === id)?.label ?? id ?? '';

export const OFFER_CATEGORIES: { id: string; label: string; icon: LucideIcon }[] = [
	{ id: 'spa', label: 'Spa & Wellness', icon: Sparkles },
	{ id: 'food', label: 'Kulinarik', icon: UtensilsCrossed },
	{ id: 'activity', label: 'Erlebnisse', icon: Mountain },
	{ id: 'service', label: 'Service', icon: ConciergeBell },
	{ id: 'other', label: 'Sonstiges', icon: Gift },
];

export const PRICE_UNITS: Record<string, string> = {
	per_stay: 'pro Aufenthalt',
	per_night: 'pro Nacht',
	per_person: 'pro Person',
};

export function offerTotal(o: Pick<Tables<'offers'>, 'price' | 'price_unit'>, nights: number, guests: number) {
	const p = Number(o.price);
	if (o.price_unit === 'per_night') return p * Math.max(nights, 1);
	if (o.price_unit === 'per_person') return p * Math.max(guests, 1);
	return p;
}

export interface BookingExtra {
	id: string;
	name: string;
	price: number;
	unit: string;
	total: number;
}

export function parseExtras(value: unknown): BookingExtra[] {
	return Array.isArray(value) ? (value as BookingExtra[]).filter((x) => x && typeof x.name === 'string') : [];
}
