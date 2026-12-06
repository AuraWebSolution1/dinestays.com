import { createClient } from 'npm:@supabase/supabase-js@2';

// Translates the German hotel texts (property, rooms, rate plans, offers, places, slider)
// with DeepL into the languages the hotel enabled. Only the property owner may call it.
// Manually edited translations are never overwritten.
const corsHeaders = {
	'Access-Control-Allow-Origin': '*',
	'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
	'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) =>
	new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const LANGS = ['en', 'it', 'nl'] as const;
type Lang = (typeof LANGS)[number];
const DEEPL_TARGET: Record<Lang, string> = { en: 'EN-GB', it: 'IT', nl: 'NL' };

const PROPERTY_FIELDS = [
	'tagline', 'description', 'about_text', 'arrival_text', 'house_rules', 'booking_headline', 'booking_info_text', 'booking_cta_label',
	'directions_info', 'parking_info', 'transfer_info', 'public_transport_info', 'wifi_info', 'seo_title', 'seo_description',
	'legal_imprint', 'legal_privacy', 'legal_terms', 'legal_travel_policy', 'legal_withdrawal',
];

interface Segment {
	entity: string;
	entity_id: string;
	field: string;
	text: string;
	hash: string;
}

async function hash(text: string) {
	const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
	return Array.from(new Uint8Array(buf)).slice(0, 12).map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function deepl(key: string, texts: string[], lang: Lang): Promise<string[]> {
	const host = key.endsWith(':fx') ? 'https://api-free.deepl.com' : 'https://api.deepl.com';
	const res = await fetch(`${host}/v2/translate`, {
		method: 'POST',
		headers: { Authorization: `DeepL-Auth-Key ${key}`, 'Content-Type': 'application/json' },
		body: JSON.stringify({ text: texts, source_lang: 'DE', target_lang: DEEPL_TARGET[lang], preserve_formatting: true }),
		signal: AbortSignal.timeout(30000),
	});
	if (res.status === 456) throw new Error('quota');
	if (res.status === 403) throw new Error('auth');
	if (!res.ok) throw new Error('deepl');
	const data = (await res.json()) as { translations: { text: string }[] };
	return data.translations.map((t) => t.text);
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
	const propertyId = String(body.property_id ?? '');
	if (!UUID.test(propertyId)) return json({ error: 'Ungültige Anfrage' }, 400);
	const requested = Array.isArray(body.langs) ? (body.langs as unknown[]).filter((l): l is Lang => LANGS.includes(l as Lang)) : null;

	const key = Deno.env.get('DEEPL_API_KEY');
	if (!key) return json({ error: 'Die automatische Übersetzung ist noch nicht eingerichtet (DeepL-Schlüssel fehlt).' }, 503);

	const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: auth } } });
	const { data: userData } = await db.auth.getUser();
	const user = userData?.user;
	if (!user) return json({ error: 'Nicht angemeldet' }, 401);

	const { data: property } = await db.from('properties').select('*').eq('id', propertyId).maybeSingle();
	if (!property || property.owner_id !== user.id) return json({ error: 'Keine Berechtigung' }, 403);

	const langs = (requested ?? (property.languages as Lang[])).filter((l) => (property.languages as string[]).includes(l));
	if (!langs.length) return json({ error: 'Bitte aktivieren Sie zuerst mindestens eine Sprache.' }, 400);

	const [rooms, plans, offers, places, images, existing, excursions] = await Promise.all([
		db.from('rooms').select('id,name,description').eq('property_id', propertyId),
		db.from('rate_plans').select('id,name,description').eq('property_id', propertyId),
		db.from('offers').select('id,name,description').eq('property_id', propertyId),
		db.from('property_places').select('id,description').eq('property_id', propertyId),
		db.from('property_images').select('id,title,subtitle').eq('property_id', propertyId),
		db.from('content_translations').select('entity,entity_id,field,lang,source_hash,manual').eq('property_id', propertyId),
		db.from('property_excursions').select('id,title,description').eq('property_id', propertyId),
	]);

	const raw: Omit<Segment, 'hash'>[] = [];
	const push = (entity: string, id: string, field: string, value: unknown) => {
		const text = typeof value === 'string' ? value.trim() : '';
		if (text) raw.push({ entity, entity_id: id, field, text });
	};
	for (const f of PROPERTY_FIELDS) push('property', property.id, f, (property as Record<string, unknown>)[f]);
	for (const r of rooms.data ?? []) (push('room', r.id, 'name', r.name), push('room', r.id, 'description', r.description));
	for (const p of plans.data ?? []) (push('rate_plan', p.id, 'name', p.name), push('rate_plan', p.id, 'description', p.description));
	for (const o of offers.data ?? []) (push('offer', o.id, 'name', o.name), push('offer', o.id, 'description', o.description));
	for (const p of places.data ?? []) push('place', p.id, 'description', p.description);
	for (const i of images.data ?? []) (push('image', i.id, 'title', i.title), push('image', i.id, 'subtitle', i.subtitle));
	for (const x of excursions.data ?? []) (push('excursion', x.id, 'title', x.title), push('excursion', x.id, 'description', x.description));
	const segments: Segment[] = await Promise.all(raw.map(async (s) => ({ ...s, hash: await hash(s.text) })));

	const known = new Map((existing.data ?? []).map((e) => [`${e.entity}:${e.entity_id}:${e.field}:${e.lang}`, e]));
	const result: Record<string, { translated: number; skipped: number }> = {};

	try {
		for (const lang of langs) {
			const todo = segments.filter((s) => {
				const e = known.get(`${s.entity}:${s.entity_id}:${s.field}:${lang}`);
				return !e || (!e.manual && e.source_hash !== s.hash);
			});
			result[lang] = { translated: 0, skipped: segments.length - todo.length };
			for (let i = 0; i < todo.length; i += 40) {
				const batch = todo.slice(i, i + 40);
				const out = await deepl(key, batch.map((s) => s.text), lang);
				const rows = batch.map((s, j) => ({
					property_id: propertyId,
					entity: s.entity,
					entity_id: s.entity_id,
					field: s.field,
					lang,
					text: (out[j] ?? '').slice(0, 20000),
					source_hash: s.hash,
					manual: false,
				}));
				const { error } = await db.from('content_translations').upsert(rows, { onConflict: 'entity,entity_id,field,lang' });
				if (error) return json({ error: 'Übersetzungen konnten nicht gespeichert werden.' }, 500);
				result[lang].translated += rows.length;
			}
		}
	} catch (e) {
		const msg = (e as Error).message;
		if (msg === 'quota') return json({ error: 'Das Übersetzungskontingent ist aufgebraucht. Bitte wenden Sie sich an den Plattformbetreiber.' }, 502);
		if (msg === 'auth') return json({ error: 'Der Übersetzungsdienst hat den Schlüssel abgelehnt. Bitte wenden Sie sich an den Plattformbetreiber.' }, 502);
		return json({ error: 'Der Übersetzungsdienst ist gerade nicht erreichbar. Bitte später erneut versuchen.' }, 502);
	}

	return json({ ok: true, result });
});
