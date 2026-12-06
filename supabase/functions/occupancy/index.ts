import { createClient } from 'npm:@supabase/supabase-js@2';

// Public occupancy feed for the hotel page. Returns only aggregated ratios per night – never guest data.
const corsHeaders = {
	'Access-Control-Allow-Origin': '*',
	'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
	'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) =>
	new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

const DAY = 86_400_000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const iso = (t: number) => new Date(t).toISOString().slice(0, 10);

Deno.serve(async (req) => {
	if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

	let body: { property_id?: unknown; room_id?: unknown; days?: unknown };
	try {
		body = await req.json();
	} catch {
		return json({ error: 'Ungültige Anfrage' }, 400);
	}
	const propertyId = String(body.property_id ?? '');
	const roomId = body.room_id ? String(body.room_id) : null;
	if (!UUID.test(propertyId) || (roomId && !UUID.test(roomId))) return json({ error: 'Ungültige Anfrage' }, 400);
	const days = Math.min(Math.max(Math.floor(Number(body.days) || 180), 1), 366);

	const now = new Date();
	const start = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
	const end = start + days * DAY;

	const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

	const { data: rooms, error: roomErr } = await admin.from('rooms').select('id').eq('property_id', propertyId).eq('active', true);
	if (roomErr) return json({ error: 'Belegung konnte nicht geladen werden' }, 500);
	const capacity = roomId ? 1 : Math.max(1, rooms?.length ?? 0);

	let q = admin
		.from('bookings')
		.select('check_in, check_out')
		.eq('property_id', propertyId)
		.in('status', ['pending', 'confirmed'])
		.lt('check_in', iso(end))
		.gt('check_out', iso(start));
	if (roomId) q = q.eq('room_id', roomId);
	const { data: bookings, error } = await q;
	if (error) return json({ error: 'Belegung konnte nicht geladen werden' }, 500);

	const counts = new Array<number>(days).fill(0);
	for (const b of bookings ?? []) {
		const ci = Math.max(Date.parse(`${b.check_in}T00:00:00Z`), start);
		const co = Math.min(Date.parse(`${b.check_out}T00:00:00Z`), end);
		for (let t = ci; t < co; t += DAY) counts[Math.round((t - start) / DAY)]++;
	}
	// Days blocked by the company count as fully booked (whole property or selected room)
	const { data: blocks } = await admin
		.from('property_blocked_dates')
		.select('room_id, start_date, end_date')
		.eq('property_id', propertyId)
		.lte('start_date', iso(end))
		.gte('end_date', iso(start));
	const full = new Array<boolean>(days).fill(false);
	for (const bl of blocks ?? []) {
		const affectsAll = !bl.room_id || bl.room_id === roomId;
		if (roomId && !affectsAll) continue;
		const s = Math.max(Date.parse(`${bl.start_date}T00:00:00Z`), start);
		const e = Math.min(Date.parse(`${bl.end_date}T00:00:00Z`) + DAY, end);
		for (let t = s; t < e; t += DAY) {
			const i = Math.round((t - start) / DAY);
			if (affectsAll) full[i] = true;
			else counts[i]++;
		}
	}
	const occupancy = counts.map((c, i) => (full[i] ? 1 : Math.min(1, Math.round((c / capacity) * 100) / 100)));

	return json({ from: iso(start), occupancy });
});
