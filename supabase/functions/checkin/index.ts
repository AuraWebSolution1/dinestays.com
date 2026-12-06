import { createClient } from 'npm:@supabase/supabase-js@2';

// Public guest check-in/out via QR token or PIN + e-mail. Returns only the guest's own stay summary.
const corsHeaders = {
	'Access-Control-Allow-Origin': '*',
	'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
	'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) =>
	new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PIN = /^\d{6}$/;
const SLUG = /^[a-z0-9-]{1,100}$/;
const ACTIONS = ['lookup', 'check_in', 'check_out'];
const berlinToday = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin' }).format(new Date());
const fmtDate = (s: string) => new Date(`${s}T00:00:00`).toLocaleDateString('de-DE');

type Admin = ReturnType<typeof createClient>;

/** QR check-in / check-out for a table reservation in a Gasthaus (only on the reservation day). */
async function tableCheckin(admin: Admin, action: string, token: string) {
	const { data: r } = await admin
		.from('table_reservations')
		.select('id, property_id, guest_name, reservation_date, start_time, party_size, status, checked_in_at, checked_out_at')
		.eq('checkin_token', token)
		.maybeSingle();
	if (!r) return json({ error: 'Keine passende Buchung oder Reservierung gefunden.' }, 404);
	const { data: p } = await admin.from('properties').select('name, slug, business_type, wifi_available, wifi_info, suspended').eq('id', r.property_id).maybeSingle();
	if (!p || !['restaurant', 'cafe'].includes(p.business_type) || p.suspended) return json({ error: 'Betrieb nicht gefunden.' }, 404);
	if (r.status === 'cancelled') return json({ error: 'Diese Reservierung wurde storniert.' }, 409);
	if (r.status === 'no_show') return json({ error: 'Diese Reservierung wurde als nicht erschienen markiert. Bitte wenden Sie sich an das Personal.' }, 409);

	const today = berlinToday();
	const date = String(r.reservation_date);
	const row: Record<string, unknown> = { ...r };
	if (action === 'check_in') {
		if (row.checked_in_at) return json({ error: 'Sie sind bereits eingecheckt.' }, 409);
		if (today !== date) return json({ error: `Der Check-in ist nur am Tag der Reservierung (${fmtDate(date)}) möglich.` }, 409);
		const now = new Date().toISOString();
		const { error } = await admin.from('table_reservations').update({ checked_in_at: now, status: 'completed' }).eq('id', r.id);
		if (error) return json({ error: 'Check-in fehlgeschlagen. Bitte versuchen Sie es erneut.' }, 500);
		row.checked_in_at = now;
	}
	if (action === 'check_out') {
		if (!row.checked_in_at) return json({ error: 'Bitte checken Sie zuerst ein.' }, 409);
		if (row.checked_out_at) return json({ error: 'Sie sind bereits ausgecheckt.' }, 409);
		const now = new Date().toISOString();
		const { error } = await admin.from('table_reservations').update({ checked_out_at: now }).eq('id', r.id);
		if (error) return json({ error: 'Check-out fehlgeschlagen. Bitte versuchen Sie es erneut.' }, 500);
		row.checked_out_at = now;
	}
	const checkedIn = Boolean(row.checked_in_at);
	const size = Number(r.party_size);
	return json({
		kind: 'table',
		property: p.name,
		slug: p.slug,
		guest: String(r.guest_name ?? '').split(' ')[0],
		check_in: date,
		check_out: date,
		room_name: null,
		party: `${size} ${size === 1 ? 'Person' : 'Personen'}`,
		check_in_time: String(r.start_time).slice(0, 5),
		check_out_time: null,
		checked_in_at: row.checked_in_at ?? null,
		checked_out_at: row.checked_out_at ?? null,
		wifi: checkedIn && !row.checked_out_at && p.wifi_available ? p.wifi_info || 'WLAN verfügbar – fragen Sie das Personal nach den Zugangsdaten.' : null,
		can_check_in: !checkedIn && today === date,
		can_check_out: checkedIn && !row.checked_out_at,
	});
}

Deno.serve(async (req) => {
	if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

	let body: { action?: unknown; token?: unknown; slug?: unknown; pin?: unknown; email?: unknown };
	try {
		body = await req.json();
	} catch {
		return json({ error: 'Ungültige Anfrage' }, 400);
	}
	const action = String(body.action ?? 'lookup');
	if (!ACTIONS.includes(action)) return json({ error: 'Ungültige Anfrage' }, 400);

	const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
	const cols = 'id, property_id, guest_name, guest_email, check_in, check_out, room_name, status, checked_in_at, checked_out_at, guests, children';

	let booking: Record<string, unknown> | null = null;
	const token = body.token ? String(body.token) : '';
	if (token) {
		if (!UUID.test(token)) return json({ error: 'Ungültiger Check-in-Code.' }, 400);
		const { data } = await admin.from('bookings').select(cols).eq('checkin_token', token).maybeSingle();
		booking = data;
		if (!booking) return tableCheckin(admin, action, token);
	} else {
		const slug = String(body.slug ?? '').toLowerCase();
		const pin = String(body.pin ?? '').trim();
		const email = String(body.email ?? '').trim().toLowerCase();
		if (!SLUG.test(slug) || !PIN.test(pin) || !email.includes('@')) return json({ error: 'Bitte PIN und E-Mail-Adresse prüfen.' }, 400);
		const { data: prop } = await admin.from('properties').select('id').eq('slug', slug).maybeSingle();
		if (!prop) return json({ error: 'Unterkunft nicht gefunden.' }, 404);
		const { data } = await admin.from('bookings').select(cols).eq('property_id', prop.id).eq('checkin_pin', pin).limit(20);
		booking = (data ?? []).find((b) => String(b.guest_email).toLowerCase() === email) ?? null;
	}
	if (!booking) return json({ error: 'Keine passende Buchung gefunden. Bitte prüfen Sie Ihre Angaben.' }, 404);

	const { data: p } = await admin
		.from('properties')
		.select('name, slug, checkin_enabled, wifi_available, wifi_info, check_in_time, check_out_time')
		.eq('id', booking.property_id as string)
		.maybeSingle();
	if (!p) return json({ error: 'Unterkunft nicht gefunden.' }, 404);
	if (!p.checkin_enabled) return json({ error: 'Der Online-Check-in ist für diese Unterkunft deaktiviert. Bitte melden Sie sich an der Rezeption.' }, 403);
	if (booking.status !== 'confirmed') return json({ error: 'Diese Buchung ist noch nicht bestätigt oder wurde storniert.' }, 409);

	const today = berlinToday();
	const checkIn = String(booking.check_in);
	const checkOut = String(booking.check_out);
	const inStay = today >= checkIn && today <= checkOut;

	if (action === 'check_in') {
		if (booking.checked_in_at) return json({ error: 'Sie sind bereits eingecheckt.' }, 409);
		if (today < checkIn) return json({ error: `Der Check-in ist ab dem Anreisetag (${fmtDate(checkIn)}) möglich.` }, 409);
		if (today > checkOut) return json({ error: 'Der Aufenthalt ist bereits beendet.' }, 409);
		const now = new Date().toISOString();
		const { error } = await admin.from('bookings').update({ checked_in_at: now }).eq('id', booking.id as string);
		if (error) return json({ error: 'Check-in fehlgeschlagen. Bitte versuchen Sie es erneut.' }, 500);
		booking.checked_in_at = now;
	}
	if (action === 'check_out') {
		if (!booking.checked_in_at) return json({ error: 'Bitte checken Sie zuerst ein.' }, 409);
		if (booking.checked_out_at) return json({ error: 'Sie sind bereits ausgecheckt.' }, 409);
		const now = new Date().toISOString();
		const { error } = await admin.from('bookings').update({ checked_out_at: now }).eq('id', booking.id as string);
		if (error) return json({ error: 'Check-out fehlgeschlagen. Bitte versuchen Sie es erneut.' }, 500);
		booking.checked_out_at = now;
	}

	const adults = Number(booking.guests ?? 1);
	const kids = Number(booking.children ?? 0);
	const checkedIn = Boolean(booking.checked_in_at);
	const checkedOut = Boolean(booking.checked_out_at);
	return json({
		property: p.name,
		slug: p.slug,
		guest: String(booking.guest_name ?? '').split(' ')[0],
		check_in: checkIn,
		check_out: checkOut,
		room_name: booking.room_name ?? null,
		party: `${adults} ${adults === 1 ? 'Erwachsener' : 'Erwachsene'}${kids > 0 ? ` · ${kids} ${kids === 1 ? 'Kind' : 'Kinder'}` : ''}`,
		check_in_time: p.check_in_time,
		check_out_time: p.check_out_time,
		checked_in_at: booking.checked_in_at ?? null,
		checked_out_at: booking.checked_out_at ?? null,
		wifi: checkedIn && p.wifi_available ? p.wifi_info || 'WLAN verfügbar – Zugangsdaten erhalten Sie vor Ort.' : null,
		can_check_in: !checkedIn && inStay,
		can_check_out: checkedIn && !checkedOut,
	});
});
