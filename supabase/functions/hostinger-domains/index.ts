import { createClient } from 'npm:@supabase/supabase-js@2';

// Domain search, purchase and DNS setup via the Hostinger API.
// Only platform operators may call this function (checked via platform_operators + RLS).
const corsHeaders = {
	'Access-Control-Allow-Origin': '*',
	'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
	'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) =>
	new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

const API = 'https://developers.hostinger.com';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const LABEL = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
const IPV4 = /^(\d{1,3}\.){3}\d{1,3}$/;
const HOST = /^(?=.{1,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/;
const DEFAULT_TLDS = ['de', 'com', 'eu', 'at', 'ch', 'net'];
// Main domain (in the operator's Hostinger account) under which every business gets its own subdomain.
const SUBDOMAIN_BASE = (Deno.env.get('SUBDOMAIN_BASE_DOMAIN') || 'hotel-alpenrose.de').toLowerCase();
const RESERVED_LABELS = ['www', 'mail', 'smtp', 'imap', 'pop', 'ftp', 'api', 'admin', 'autodiscover', 'autoconfig', 'webmail', 'cpanel', 'ns1', 'ns2'];

async function hostinger(path: string, init: RequestInit = {}) {
	const token = Deno.env.get('HOSTINGER_API_TOKEN');
	if (!token) throw new Error('Der Hostinger-API-Schlüssel ist noch nicht hinterlegt.');
	const res = await fetch(`${API}${path}`, {
		...init,
		headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', Accept: 'application/json', ...(init.headers ?? {}) },
		signal: AbortSignal.timeout(20000),
	});
	const text = await res.text();
	let data: unknown = null;
	try {
		data = text ? JSON.parse(text) : null;
	} catch {
		data = null;
	}
	return { status: res.status, ok: res.ok, data: data as Record<string, unknown> | unknown[] | null };
}

function apiError(status: number, data: unknown): string {
	const msg = data && typeof data === 'object' && 'message' in data ? String((data as { message: unknown }).message) : '';
	if (status === 401) return 'Hostinger hat den API-Schlüssel abgelehnt. Bitte Schlüssel prüfen.';
	if (status === 429) return 'Zu viele Anfragen an Hostinger. Bitte kurz warten.';
	return msg ? `Hostinger: ${msg.slice(0, 300)}` : `Hostinger-Fehler (${status}).`;
}

function splitDomain(input: string): { name: string; tld: string | null } | null {
	const d = input.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '').replace(/^www\./, '');
	const parts = d.split('.').filter(Boolean);
	if (!parts.length || !LABEL.test(parts[0])) return null;
	const tld = parts.slice(1).join('.');
	if (tld && !parts.slice(1).every((p) => LABEL.test(p))) return null;
	return { name: parts[0], tld: tld || null };
}

/** Registrable apex of a hostname (www.hotel.de -> hotel.de). Handles common two-part TLDs. */
function apexOf(host: string): string {
	const parts = host.toLowerCase().replace(/\.$/, '').split('.');
	const twoPart = ['co.uk', 'org.uk', 'co.at', 'or.at', 'com.au'];
	const n = twoPart.includes(parts.slice(-2).join('.')) ? 3 : 2;
	return parts.slice(-n).join('.');
}

interface Price {
	id: string;
	price: number;
	first_period_price?: number;
	currency: string;
	period: number;
	period_unit: string;
}

async function domainPrices(): Promise<Map<string, Price>> {
	const res = await hostinger('/api/billing/v1/catalog?category=DOMAIN');
	const map = new Map<string, Price>();
	if (!res.ok || !Array.isArray(res.data)) return map;
	for (const item of res.data as { prices?: Price[] }[]) {
		for (const p of item.prices ?? []) {
			const m = /domain-([a-z0-9.-]+?)-([a-z]{3})-(\d+)([a-z])$/i.exec(p.id ?? '');
			if (!m || m[3] !== '1' || m[4] !== 'y') continue;
			const tld = m[1].replace(/-/g, '.');
			const existing = map.get(tld);
			// Prefer EUR prices
			if (!existing || (existing.currency?.toUpperCase() !== 'EUR' && p.currency?.toUpperCase() === 'EUR')) map.set(tld, p);
		}
	}
	return map;
}

Deno.serve(async (req) => {
	if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
	const auth = req.headers.get('Authorization');
	if (!auth) return json({ error: 'Nicht angemeldet' }, 401);

	let body: Record<string, unknown>;
	try {
		body = await req.json();
	} catch {
		return json({ error: 'Ungültige Anfrage' }, 400);
	}

	const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
		global: { headers: { Authorization: auth } },
	});
	const { data: userData } = await db.auth.getUser();
	const user = userData?.user;
	if (!user) return json({ error: 'Nicht angemeldet' }, 401);
	const action = String(body.action ?? '');
	const { data: op } = await db.from('platform_operators').select('user_id').eq('user_id', user.id).maybeSingle();

	try {
		// Hotels: availability check limited to the endings AuraWeb sells, with AuraWeb's fixed prices.
		if (action === 'check') {
			const { data: role } = await db.from('user_roles').select('role').eq('user_id', user.id).maybeSingle();
			if (role?.role !== 'company' && !op) return json({ error: 'Nur für Unternehmen' }, 403);
			const parsed = splitDomain(String(body.query ?? ''));
			if (!parsed) return json({ error: 'Bitte einen gültigen Domainnamen eingeben, z. B. hotel-alpenglanz' }, 400);
			const { data: priceRows } = await db.from('domain_prices').select('tld, price_cents').eq('active', true);
			const offered = new Map((priceRows ?? []).map((r) => [r.tld as string, r.price_cents as number]));
			if (!offered.size) return json({ results: [] });
			const tlds = parsed.tld ? (offered.has(parsed.tld) ? [parsed.tld] : []) : [...offered.keys()];
			if (!tlds.length) return json({ error: `Die Endung .${parsed.tld} wird nicht angeboten.` }, 400);
			const avail = await hostinger('/api/domains/v1/availability', { method: 'POST', body: JSON.stringify({ domain: parsed.name, tlds, with_alternatives: false }) });
			if (!avail.ok || !Array.isArray(avail.data)) return json({ error: 'Die Verfügbarkeit konnte gerade nicht geprüft werden.' }, 502);
			const results = (avail.data as { domain: string | null; is_available: boolean }[])
				.filter((r) => r.domain)
				.map((r) => {
					const tld = r.domain!.split('.').slice(1).join('.');
					return { domain: r.domain, available: r.is_available, price_cents: offered.get(tld) ?? null };
				});
			return json({ results });
		}

		if (!op) return json({ error: 'Nur für Plattformbetreiber' }, 403);

		// Operator approves a hotel's domain order: buy at Hostinger and assign the domain.
		if (action === 'approve_order') {
			const orderId = String(body.order_id ?? '');
			if (!UUID.test(orderId)) return json({ error: 'Ungültige Anfrage' }, 400);
			const { data: order } = await db.from('domain_orders').select('*').eq('id', orderId).maybeSingle();
			if (!order) return json({ error: 'Bestellung nicht gefunden' }, 404);
			if (order.status !== 'pending' && order.status !== 'failed') return json({ error: 'Diese Bestellung wurde bereits bearbeitet.' }, 409);
			const prices = await domainPrices();
			const item = prices.get(order.tld);
			if (!item) return json({ error: `Für .${order.tld} wurde bei Hostinger kein Tarif gefunden.` }, 502);

			const res = await hostinger('/api/domains/v1/portfolio', { method: 'POST', body: JSON.stringify({ domain: order.domain, item_id: item.id }) });
			if (res.status === 202) return json({ pending: true, message: 'Die Zahlung bei Hostinger wird noch verarbeitet. Bitte später erneut freigeben.' });
			if (!res.ok) {
				const msg = apiError(res.status, res.data);
				await db.from('domain_orders').update({ status: 'failed', note: msg.slice(0, 600) }).eq('id', orderId);
				return json({ error: msg }, 502);
			}
			const { data: updatedOrder } = await db
				.from('domain_orders')
				.update({ status: 'purchased', decided_at: new Date().toISOString(), note: null })
				.eq('id', orderId)
				.select()
				.single();
			await db.from('properties').update({ custom_domain: order.domain }).eq('id', order.property_id);
			const { data: property } = await db
				.from('properties')
				.update({ domain_status: 'connecting', domain_note: 'Ihre Domain wurde von DineStays registriert und wird jetzt eingerichtet.' })
				.eq('id', order.property_id)
				.select()
				.single();
			return json({ purchased: true, order: updatedOrder, property });
		}

		if (action === 'search') {
			const parsed = splitDomain(String(body.query ?? ''));
			if (!parsed) return json({ error: 'Bitte einen gültigen Domainnamen eingeben, z. B. hotel-alpenglanz.de' }, 400);
			const tlds = parsed.tld ? [parsed.tld] : DEFAULT_TLDS;
			const [avail, prices] = await Promise.all([
				hostinger('/api/domains/v1/availability', {
					method: 'POST',
					body: JSON.stringify({ domain: parsed.name, tlds, with_alternatives: tlds.length === 1 }),
				}),
				domainPrices(),
			]);
			if (!avail.ok || !Array.isArray(avail.data)) return json({ error: apiError(avail.status, avail.data) }, 502);
			const results = (avail.data as { domain: string | null; is_available: boolean; is_alternative: boolean; restriction: string | null }[])
				.filter((r) => r.domain)
				.map((r) => {
					const tld = r.domain!.split('.').slice(1).join('.');
					const p = prices.get(tld);
					return {
						domain: r.domain,
						available: r.is_available,
						alternative: r.is_alternative,
						restriction: r.restriction,
						item_id: p?.id ?? null,
						price: p ? (p.first_period_price ?? p.price) : null,
						renewal: p?.price ?? null,
						currency: p?.currency ?? null,
					};
				});
			return json({ results });
		}

		if (action === 'purchase') {
			const propertyId = String(body.property_id ?? '');
			const domain = String(body.domain ?? '').toLowerCase();
			const itemId = String(body.item_id ?? '');
			if (!UUID.test(propertyId) || !HOST.test(domain) || !/^[a-z0-9-]{3,120}$/i.test(itemId)) return json({ error: 'Ungültige Anfrage' }, 400);

			const { data: prop } = await db.from('properties').select('id, custom_domain').eq('id', propertyId).maybeSingle();
			if (!prop) return json({ error: 'Unterkunft nicht gefunden' }, 404);

			const res = await hostinger('/api/domains/v1/portfolio', { method: 'POST', body: JSON.stringify({ domain, item_id: itemId }) });
			if (res.status === 202) return json({ pending: true, message: 'Die Zahlung wird noch verarbeitet – die Domain ist noch nicht registriert. Bitte in hPanel prüfen.' });
			if (!res.ok) return json({ error: apiError(res.status, res.data) }, 502);

			// Keep the hotel's www-variant if it matches, otherwise assign the purchased domain.
			const current = (prop.custom_domain ?? '').toLowerCase();
			const assign = current && apexOf(current) === domain ? current : domain;
			if (assign !== current) {
				const { error } = await db.from('properties').update({ custom_domain: assign }).eq('id', propertyId);
				if (error) {
					const taken = error.message.includes('custom_domain');
					return json({ error: taken ? `Domain gekauft, aber ${assign} ist bereits einer anderen Unterkunft zugeordnet.` : 'Domain gekauft, Zuordnung fehlgeschlagen.' }, 409);
				}
			}
			const { data: updated } = await db
				.from('properties')
				.update({ domain_status: 'connecting', domain_note: 'Ihre Domain wurde von DineStays registriert und wird jetzt eingerichtet.' })
				.eq('id', propertyId)
				.select()
				.single();
			return json({ purchased: true, property: updated });
		}

		if (action === 'dns') {
			const propertyId = String(body.property_id ?? '');
			if (!UUID.test(propertyId)) return json({ error: 'Ungültige Anfrage' }, 400);
			const { data: prop } = await db.from('properties').select('id, custom_domain, domain_dns_target').eq('id', propertyId).maybeSingle();
			if (!prop?.custom_domain) return json({ error: 'Für diese Unterkunft ist keine Domain hinterlegt.' }, 400);
			const target = String(body.target ?? prop.domain_dns_target ?? '').trim().toLowerCase().replace(/\.$/, '');
			if (!target || !(IPV4.test(target) || HOST.test(target))) return json({ error: 'Bitte zuerst ein gültiges DNS-Ziel (IP oder Hostname) eintragen.' }, 400);

			const host = prop.custom_domain.toLowerCase();
			const apex = apexOf(host);
			const sub = host === apex ? '@' : host.slice(0, -(apex.length + 1));
			const zone = IPV4.test(target)
				? [
						{ name: '@', type: 'A', ttl: 3600, records: [{ content: target }] },
						{ name: 'www', type: 'A', ttl: 3600, records: [{ content: target }] },
						...(sub !== '@' && sub !== 'www' ? [{ name: sub, type: 'A', ttl: 3600, records: [{ content: target }] }] : []),
					]
				: sub === '@'
					? null
					: [{ name: sub, type: 'CNAME', ttl: 3600, records: [{ content: `${target}.` }] }];
			if (!zone) return json({ error: 'Für eine Hauptdomain ohne „www“ wird eine IP-Adresse als DNS-Ziel benötigt.' }, 400);

			const res = await hostinger(`/api/dns/v1/zones/${encodeURIComponent(apex)}`, { method: 'PUT', body: JSON.stringify({ overwrite: true, zone }) });
			if (!res.ok) {
				if (res.status === 404) return json({ error: `${apex} liegt nicht in Ihrem Hostinger-Konto.` }, 404);
				return json({ error: apiError(res.status, res.data) }, 502);
			}
			const { data: updated } = await db
				.from('properties')
				.update({ domain_dns_target: target, domain_status: 'connecting' })
				.eq('id', propertyId)
				.select()
				.single();
			return json({ ok: true, records: zone, property: updated });
		}

		// Operator: create <label>.<SUBDOMAIN_BASE> in Hostinger DNS and assign it to the business.
		if (action === 'subdomain') {
			if (!op) return json({ error: 'Nur der Plattformbetreiber darf Subdomains anlegen.' }, 403);
			const propertyId = String(body.property_id ?? '');
			if (!UUID.test(propertyId)) return json({ error: 'Ungültige Anfrage' }, 400);
			const label = String(body.label ?? '').trim().toLowerCase();
			if (!LABEL.test(label) || RESERVED_LABELS.includes(label)) return json({ error: 'Bitte einen gültigen Subdomain-Namen wählen (nur a–z, 0–9 und Bindestrich).' }, 400);
			const target = String(body.target ?? '').trim().toLowerCase().replace(/\.$/, '');
			if (!target || !(IPV4.test(target) || HOST.test(target))) return json({ error: 'Bitte ein gültiges DNS-Ziel (IP oder Hostname) eintragen.' }, 400);
			const fqdn = `${label}.${SUBDOMAIN_BASE}`;

			const { data: prop } = await db.from('properties').select('id, custom_domain').eq('id', propertyId).maybeSingle();
			if (!prop) return json({ error: 'Unternehmen nicht gefunden.' }, 404);
			const { data: taken } = await db.from('properties').select('id').eq('custom_domain', fqdn).neq('id', propertyId).maybeSingle();
			if (taken) return json({ error: `${fqdn} ist bereits einem anderen Unternehmen zugeordnet.` }, 409);

			const record = IPV4.test(target)
				? { name: label, type: 'A', ttl: 3600, records: [{ content: target }] }
				: { name: label, type: 'CNAME', ttl: 3600, records: [{ content: `${target}.` }] };
			// overwrite only replaces records with the same name+type – the rest of the zone stays untouched
			const res = await hostinger(`/api/dns/v1/zones/${encodeURIComponent(SUBDOMAIN_BASE)}`, { method: 'PUT', body: JSON.stringify({ overwrite: true, zone: [record] }) });
			if (!res.ok) {
				if (res.status === 404) return json({ error: `${SUBDOMAIN_BASE} liegt nicht im Hostinger-Konto des API-Schlüssels.` }, 404);
				return json({ error: apiError(res.status, res.data) }, 502);
			}
			if (prop.custom_domain !== fqdn) await db.from('properties').update({ custom_domain: fqdn }).eq('id', propertyId);
			const { data: updated } = await db
				.from('properties')
				.update({ domain_dns_target: target, domain_status: 'connecting', domain_note: `Ihre Subdomain ${fqdn} wird gerade von DineStays eingerichtet.` })
				.eq('id', propertyId)
				.select()
				.single();
			return json({ ok: true, domain: fqdn, record, property: updated });
		}

		return json({ error: 'Unbekannte Aktion' }, 400);
	} catch (e) {
		const msg = e instanceof Error && e.message.includes('API-Schlüssel') ? e.message : 'Hostinger ist gerade nicht erreichbar.';
		return json({ error: msg }, 502);
	}
});
