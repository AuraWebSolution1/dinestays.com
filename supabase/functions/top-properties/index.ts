import { createClient } from 'npm:@supabase/supabase-js@2';

// Public Top-10 ranking for the booking portals (hotels, holiday flats, inns).
// Ranked automatically from approved guest reviews and real bookings of the last 12 months.
// Returns only ids, average rating and review count – never guest data or booking numbers.
const corsHeaders = {
	'Access-Control-Allow-Origin': '*',
	'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
	'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) =>
	new Response(JSON.stringify(body), {
		status,
		headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=600' },
	});

const KINDS = ['hotel', 'apartment', 'restaurant', 'cafe'];
const PRIOR_RATING = 4;
const PRIOR_WEIGHT = 3;
const PAGE = 1000;

type Page<T> = PromiseLike<{ data: T[] | null; error: unknown }>;

async function fetchAll<T>(build: (from: number, to: number) => Page<T>): Promise<T[]> {
	const out: T[] = [];
	for (let from = 0; from < 50_000; from += PAGE) {
		const { data, error } = await build(from, from + PAGE - 1);
		if (error) throw error;
		out.push(...(data ?? []));
		if (!data || data.length < PAGE) break;
	}
	return out;
}

Deno.serve(async (req) => {
	if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

	let body: Record<string, unknown> = {};
	try {
		body = await req.json();
	} catch {
		// empty body
	}
	const kind = String(body.kind ?? '');
	if (!KINDS.includes(kind)) return json({ error: 'Ungültige Anfrage' }, 400);

	const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

	try {
		const props = await fetchAll<{ id: string; name: string }>((a, b) =>
			admin.from('properties').select('id, name').eq('business_type', kind).eq('verification_status', 'approved').eq('suspended', false).range(a, b),
		);
		if (!props.length) return json({ results: [] });
		const ids = new Set(props.map((p) => p.id));
		const since = new Date(Date.now() - 365 * 86_400_000).toISOString();

		const [reviews, visits] = await Promise.all([
			fetchAll<{ property_id: string; rating: number }>((a, b) => admin.from('property_reviews').select('property_id, rating').eq('status', 'approved').range(a, b)),
			kind === 'restaurant' || kind === 'cafe'
				? fetchAll<{ property_id: string }>((a, b) =>
						admin.from('table_reservations').select('property_id').in('status', ['confirmed', 'completed']).gte('created_at', since).range(a, b),
					)
				: fetchAll<{ property_id: string }>((a, b) => admin.from('bookings').select('property_id').eq('status', 'confirmed').gte('created_at', since).range(a, b)),
		]);

		const stats = new Map<string, { n: number; sum: number; visits: number }>();
		const get = (id: string) => {
			let s = stats.get(id);
			if (!s) stats.set(id, (s = { n: 0, sum: 0, visits: 0 }));
			return s;
		};
		for (const r of reviews) {
			if (!ids.has(r.property_id)) continue;
			const s = get(r.property_id);
			s.n += 1;
			s.sum += Number(r.rating) || 0;
		}
		for (const v of visits) if (ids.has(v.property_id)) get(v.property_id).visits += 1;

		const maxVisits = Math.max(0, ...[...stats.values()].map((s) => s.visits));
		const ranked = [...stats.entries()]
			.map(([id, s]) => {
				// Bayesian average: few reviews do not outrank many good ones
				const bayes = (PRIOR_WEIGHT * PRIOR_RATING + s.sum) / (PRIOR_WEIGHT + s.n);
				const ratingScore = (bayes - 1) / 4;
				const visitScore = maxVisits ? Math.log1p(s.visits) / Math.log1p(maxVisits) : 0;
				return {
					id,
					score: 0.6 * ratingScore + 0.4 * visitScore,
					avg_rating: s.n ? Math.round((s.sum / s.n) * 10) / 10 : null,
					review_count: s.n,
				};
			})
			.sort((x, y) => y.score - x.score || y.review_count - x.review_count)
			.slice(0, 10)
			.map(({ id, avg_rating, review_count }) => ({ id, avg_rating, review_count }));

		return json({ results: ranked });
	} catch {
		return json({ error: 'Top-Liste konnte nicht geladen werden' }, 500);
	}
});
