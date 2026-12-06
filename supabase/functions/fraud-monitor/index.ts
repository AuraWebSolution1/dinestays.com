import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2';

// Betrugsschutz: markiert auffällige Buchungen/Gäste für den Plattformbetreiber
const corsHeaders = {
	'Access-Control-Allow-Origin': '*',
	'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
	'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) =>
	new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
const euro = (n: number) => new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(n);

interface Flag {
	kind: string;
	ref_key: string;
	property_id: string | null;
	guest_email: string | null;
	severity: 'low' | 'medium' | 'high';
	details: string;
}

async function saveFlags(admin: SupabaseClient, flags: Flag[]) {
	let created = 0;
	for (const f of flags) {
		const { data: existing } = await admin.from('fraud_flags').select('id').eq('kind', f.kind).eq('ref_key', f.ref_key).maybeSingle();
		if (existing) {
			await admin.from('fraud_flags').update({ details: f.details, severity: f.severity, last_seen_at: new Date().toISOString() }).eq('id', existing.id);
		} else {
			const { error } = await admin.from('fraud_flags').insert(f);
			if (!error) created++;
		}
	}
	return created;
}

function groupBy<T>(list: T[], key: (x: T) => string) {
	const m = new Map<string, T[]>();
	for (const x of list) {
		const k = key(x);
		if (!k) continue;
		m.set(k, [...(m.get(k) ?? []), x]);
	}
	return m;
}

Deno.serve(async (req) => {
	if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
	const auth = req.headers.get('Authorization') ?? '';
	const token = auth.replace(/^Bearer\s+/i, '');
	if (!token) return json({ error: 'Nicht angemeldet' }, 401);
	const url = Deno.env.get('SUPABASE_URL')!;
	const db = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: auth } } });
	const { data: u } = await db.auth.getUser(token);
	if (!u?.user) return json({ error: 'Nicht angemeldet' }, 401);
	const { data: isOperator } = await db.rpc('is_operator');
	if (isOperator !== true) return json({ error: 'Kein Zugriff' }, 403);

	// Scan über alle Betriebe hinweg (nur für geprüfte Betreiber)
	const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
	const { data: s } = await admin.from('fraud_settings').select('*').maybeSingle();
	const cfg = { high: Number(s?.high_amount ?? 2000), failed: Number(s?.failed_payments ?? 3), repeat: Number(s?.repeat_bookings ?? 3), noShows: Number(s?.no_shows ?? 2) };
	const ago = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString();
	const flags: Flag[] = [];

	// 1) Viele fehlgeschlagene Zahlungen pro E-Mail (7 Tage)
	const { data: failed } = await admin.from('payments').select('id, booking_id, property_id, amount').eq('status', 'failed').gte('created_at', ago(24 * 7));
	const bookingIds = [...new Set((failed ?? []).map((p) => p.booking_id))];
	const emailOf = new Map<string, string>();
	if (bookingIds.length) {
		const { data: bs } = await admin.from('bookings').select('id, guest_email').in('id', bookingIds);
		for (const b of bs ?? []) emailOf.set(b.id, String(b.guest_email).toLowerCase());
	}
	for (const [email, list] of groupBy(failed ?? [], (p) => emailOf.get(p.booking_id) ?? '')) {
		if (list.length < cfg.failed) continue;
		flags.push({
			kind: 'failed_payments',
			ref_key: email,
			property_id: list[0].property_id,
			guest_email: email,
			severity: list.length >= cfg.failed * 2 ? 'high' : 'medium',
			details: `${list.length} fehlgeschlagene Zahlungen in 7 Tagen (zusammen ${euro(list.reduce((x, p) => x + Number(p.amount), 0))}).`,
		});
	}

	// 2) Gleiche E-Mail mit vielen Buchungen/Reservierungen in 24 Stunden
	const [{ data: recentB }, { data: recentR }] = await Promise.all([
		admin.from('bookings').select('id, guest_email, property_id').eq('created_by', 'guest').gte('created_at', ago(24)),
		admin.from('table_reservations').select('id, guest_email, property_id').eq('created_by', 'guest').gte('created_at', ago(24)),
	]);
	const recent = [...(recentB ?? []).map((b) => ({ ...b, t: 'b' })), ...(recentR ?? []).map((r) => ({ ...r, t: 'r' }))];
	const today = new Date().toISOString().slice(0, 10);
	for (const [email, list] of groupBy(recent, (x) => String(x.guest_email).toLowerCase())) {
		if (list.length < cfg.repeat) continue;
		const hotels = new Set(list.map((x) => x.property_id)).size;
		flags.push({
			kind: 'repeat_email',
			ref_key: `${email}:${today}`,
			property_id: list[0].property_id,
			guest_email: email,
			severity: list.length >= cfg.repeat * 2 || hotels > 2 ? 'high' : 'medium',
			details: `${list.filter((x) => x.t === 'b').length} Buchungen und ${list.filter((x) => x.t === 'r').length} Reservierungen in 24 Stunden bei ${hotels} Betrieb(en).`,
		});
	}

	// 3) Hohe Beträge (30 Tage)
	const { data: big } = await admin.from('bookings').select('id, guest_email, guest_name, property_id, total_price, check_in').gte('total_price', cfg.high).gte('created_at', ago(24 * 30));
	for (const b of big ?? []) {
		flags.push({
			kind: 'high_amount',
			ref_key: `booking:${b.id}`,
			property_id: b.property_id,
			guest_email: String(b.guest_email).toLowerCase(),
			severity: Number(b.total_price) >= cfg.high * 2 ? 'high' : 'low',
			details: `Buchung über ${euro(Number(b.total_price))} von ${b.guest_name}, Anreise ${b.check_in}.`,
		});
	}

	// 4) No-Shows
	const { data: noShows } = await admin.from('table_reservations').select('guest_email, property_id').eq('status', 'no_show');
	for (const [email, list] of groupBy(noShows ?? [], (x) => (String(x.guest_email).includes('@') ? String(x.guest_email).toLowerCase() : ''))) {
		if (list.length < cfg.noShows) continue;
		flags.push({
			kind: 'no_show',
			ref_key: email,
			property_id: list[list.length - 1].property_id,
			guest_email: email,
			severity: list.length >= cfg.noShows * 2 ? 'high' : 'medium',
			details: `${list.length}× nicht zur Reservierung erschienen (${new Set(list.map((x) => x.property_id)).size} Betrieb(e)).`,
		});
	}

	const created = await saveFlags(admin, flags);
	return json({ checked: flags.length, created });
});
