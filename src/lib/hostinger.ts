import type { Tables } from '@/integrations/supabase/helpers';
import { supabase } from '@/integrations/supabase/client';
import { functionError } from '@/lib/notify';

export interface DomainOffer {
	domain: string;
	available: boolean;
	alternative: boolean;
	restriction: string | null;
	item_id: string | null;
	price: number | null;
	renewal: number | null;
	currency: string | null;
}

type Property = Tables<'properties'>;

async function call<T>(body: Record<string, unknown>, fallback: string): Promise<{ data: T | null; error: string | null }> {
	if (!supabase) return { data: null, error: 'Keine Verbindung zum Server.' };
	const { data, error } = await supabase.functions.invoke<T>('hostinger-domains', { body });
	if (error) return { data: null, error: await functionError(error, fallback) };
	return { data: data ?? null, error: null };
}

export const searchDomains = (query: string) =>
	call<{ results: DomainOffer[] }>({ action: 'search', query }, 'Die Domainsuche ist fehlgeschlagen.');

export const purchaseDomain = (propertyId: string, domain: string, itemId: string) =>
	call<{ purchased?: boolean; pending?: boolean; message?: string; property?: Property }>(
		{ action: 'purchase', property_id: propertyId, domain, item_id: itemId },
		'Der Kauf ist fehlgeschlagen.',
	);

export const setHostingerDns = (propertyId: string, target?: string) =>
	call<{ ok: boolean; property?: Property }>({ action: 'dns', property_id: propertyId, target }, 'DNS konnte nicht gesetzt werden.');

/** Main domain under which every business gets its own subdomain (must match the edge function). */
export const SUBDOMAIN_BASE = 'hotel-alpenrose.de';

/** "Gasthof Zur Linde" → "gasthof-zur-linde" */
export function subdomainLabel(input: string): string {
	return input
		.toLowerCase()
		.replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
		.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '')
		.slice(0, 63);
}

/** Operator: create <label>.hotel-alpenrose.de at Hostinger and assign it to the business. */
export const createSubdomain = (propertyId: string, label: string, target: string) =>
	call<{ ok: boolean; domain: string; property?: Property }>(
		{ action: 'subdomain', property_id: propertyId, label, target },
		'Die Subdomain konnte nicht angelegt werden.',
	);

export interface SaleOffer {
	domain: string;
	available: boolean;
	price_cents: number | null;
}

/** Hotels: availability for the endings AuraWeb sells, with AuraWeb's fixed yearly prices. */
export const checkDomainForSale = (query: string) =>
	call<{ results: SaleOffer[] }>({ action: 'check', query }, 'Die Verfügbarkeit konnte nicht geprüft werden.');

/** Operator: approve a hotel's order – buys the domain at Hostinger and assigns it. */
export const approveDomainOrder = (orderId: string) =>
	call<{ purchased?: boolean; pending?: boolean; message?: string; order?: Tables<'domain_orders'>; property?: Property }>(
		{ action: 'approve_order', order_id: orderId },
		'Der Kauf ist fehlgeschlagen.',
	);

/** Hostinger catalog prices are in cents. */
export function formatCents(cents: number | null, currency: string | null) {
	if (cents == null) return '–';
	return new Intl.NumberFormat('de-DE', { style: 'currency', currency: currency || 'EUR' }).format(cents / 100);
}
