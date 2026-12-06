import { supabase } from '@/integrations/supabase/client';
import type { Json } from '@/integrations/supabase/types';

/** Writes a manual entry (e.g. login) to the platform log. Failures are ignored. */
export async function logEvent(action: string, entity: string, details: Record<string, Json> = {}) {
	if (!supabase) return;
	const { data } = await supabase.auth.getUser();
	const user = data.user;
	if (!user) return;
	await supabase.from('audit_logs').insert({ actor_id: user.id, actor_email: user.email ?? null, action, entity, details });
}

export const ENTITY_LABEL: Record<string, string> = {
	properties: 'Hotel',
	bookings: 'Buchung',
	property_tax_details: 'Steuerdaten',
	domain_orders: 'Domainbestellung',
	domain_prices: 'Domainpreis',
	company_suspensions: 'Unternehmenssperre',
	platform_pages: 'Rechtsseite',
	rooms: 'Zimmer',
	invoices: 'Rechnung',
	auth: 'Anmeldung',
};

export const ACTION_LABEL: Record<string, string> = {
	insert: 'Angelegt',
	update: 'Geändert',
	delete: 'Gelöscht',
	login: 'Login',
};
