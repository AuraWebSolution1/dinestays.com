import { createClient } from 'npm:@supabase/supabase-js@2';

// Public availability search for the booking portal and checkout.
// Returns only aggregated yes/no per hotel and room – never guest data.
const corsHeaders = {
	'Access-Control-Allow-Origin': '*',
	'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
	'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) =>
	new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

const DAY = 86_400_000;
const ISO = /^\d{4}-\d{2}-\d{2}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const toT = (iso: string) => Date.parse(`${iso}T00:00:00Z`);
const iso = (t: number) => new Date(t).toISOString().slice(0, 10);
const clamp = (v: unknown, min: number, max: number) => Math.min(max, Math.max(min, Math.floor(Number(v)) || min));

interface Span {
	check_in: string;
	check_out: string;
}

/** Highest number of overlapping bookings on any night of the stay. */
function maxConcurrent(list: Span[], checkIn: string, checkOut: string) {
	let max = 0;
	for (let t = toT(checkIn); t < toT(checkOut); t += DAY) {
		const d = iso(t);
		const n = list.filter((b) => b.check_in <= d && b.check_out > d).length;
		if (n > max) max = n;
	}
	return max;
}

Deno.serve(async (req) => {
	if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

	let body: Record<string, unknown>;
	try {
		body = await req.json();
	} catch {
		return json({ error: 'Ungültige Anfrage' }, 400);
	}
	const checkIn = String(body.check_in ?? '');
	const checkOut = String(body.check_out ?? '');
	if (!ISO.test(checkIn) || !ISO.test(checkOut) || checkOut <= checkIn) return json({ error: 'Ungültiger Zeitraum' }, 400);
	if ((toT(checkOut) - toT(checkIn)) / DAY > 90) return json({ error: 'Maximal 90 Nächte' }, 400);
	const adults = clamp(body.adults, 1, 50);
	const children = clamp(body.children, 0, 50);
	const propertyId = body.property_id ? String(body.property_id) : null;
	if (propertyId && !UUID.test(propertyId)) return json({ error: 'Ungültige Anfrage' }, 400);

	const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

	let pq = admin.from('properties').select('id, children_allowed, price_per_night').eq('verification_status', 'approved').eq('suspended', false);
	if (propertyId) pq = pq.eq('id', propertyId);
	const { data: props, error: propErr } = await pq;
	if (propErr) return json({ error: 'Verfügbarkeit konnte nicht geladen werden' }, 500);
	const ids = (props ?? []).map((p) => p.id);
	if (!ids.length) return json({ results: [] });

	const [roomsRes, bookingsRes, blocksRes] = await Promise.all([
		admin.from('rooms').select('id, property_id, capacity, base_price').in('property_id', ids).eq('active', true),
		admin
			.from('bookings')
			.select('property_id, room_id, check_in, check_out')
			.in('property_id', ids)
			.in('status', ['pending', 'confirmed'])
			.lt('check_in', checkOut)
			.gt('check_out', checkIn),
		admin
			.from('property_blocked_dates')
			.select('property_id, room_id, start_date, end_date')
			.in('property_id', ids)
			.lt('start_date', checkOut)
			.gte('end_date', checkIn),
	]);
	if (roomsRes.error || bookingsRes.error || blocksRes.error) return json({ error: 'Verfügbarkeit konnte nicht geladen werden' }, 500);
	const rooms = roomsRes.data ?? [];
	const bookings = bookingsRes.data ?? [];
	const blocks = blocksRes.data ?? [];

	const results = (props ?? []).map((p) => {
		const party = adults + (p.children_allowed ? children : 0);
		const pRooms = rooms.filter((r) => r.property_id === p.id);
		const pBookings = bookings.filter((b) => b.property_id === p.id);
		const pBlocks = blocks.filter((b) => b.property_id === p.id);

		if (children > 0 && !p.children_allowed) {
			return { property_id: p.id, available: false, reason: 'children', free_rooms: 0, min_price: null, rooms: pRooms.map((r) => ({ id: r.id, available: false, reason: 'children' })) };
		}
		if (pBlocks.some((b) => !b.room_id)) {
			return { property_id: p.id, available: false, reason: 'blocked', free_rooms: 0, min_price: null, rooms: pRooms.map((r) => ({ id: r.id, available: false, reason: 'blocked' })) };
		}
		if (!pRooms.length) {
			const free = pBookings.length === 0;
			return { property_id: p.id, available: free, reason: free ? null : 'booked', free_rooms: free ? 1 : 0, min_price: Number(p.price_per_night), rooms: [] };
		}

		const states = pRooms.map((r) => {
			let reason: string | null = null;
			if (pBlocks.some((b) => b.room_id === r.id)) reason = 'blocked';
			else if (pBookings.some((b) => b.room_id === r.id)) reason = 'booked';
			else if (r.capacity < party) reason = 'capacity';
			return { id: r.id, reason, price: Number(r.base_price) };
		});
		// Bookings without a room take one free room each per night
		const unassigned = maxConcurrent(pBookings.filter((b) => !b.room_id), checkIn, checkOut);
		const open = states.filter((s) => s.reason !== 'blocked' && s.reason !== 'booked').length - unassigned;
		const fitting = states.filter((s) => !s.reason);
		const available = fitting.length > 0 && open > 0;
		const reason = available ? null : open > 0 && states.some((s) => s.reason === 'capacity') ? 'capacity' : 'booked';
		return {
			property_id: p.id,
			available,
			reason,
			free_rooms: available ? Math.min(fitting.length, open) : 0,
			min_price: fitting.length ? Math.min(...fitting.map((s) => s.price)) : null,
			rooms: states.map((s) => ({ id: s.id, available: !s.reason && open > 0, reason: s.reason ?? (open > 0 ? null : 'booked') })),
		};
	});

	return json({ results });
});
