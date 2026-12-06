import { supabase } from '@/integrations/supabase/client';

export type TopKind = 'hotel' | 'apartment' | 'restaurant' | 'cafe';

export interface TopProperty {
	id: string;
	name: string;
	slug: string;
	business_type: string;
	tagline: string | null;
	address: string | null;
	price_per_night: number;
	cover_path: string | null;
	showcase_image_path: string | null;
	gallery_paths: string[];
	avg_rating: number | null;
	review_count: number;
}

interface RankRow {
	id: string;
	avg_rating: number | null;
	review_count: number;
}

/** Top 10 per business type – ranked on the server from approved guest reviews and real bookings. */
export async function loadTopProperties(kind: TopKind): Promise<TopProperty[]> {
	if (!supabase) return [];
	const { data, error } = await supabase.functions.invoke<{ results: RankRow[] }>('top-properties', { body: { kind } });
	if (error || !data?.results?.length) return [];
	const ids = data.results.map((r) => r.id);
	const { data: props } = await supabase
		.from('properties')
		.select('id, name, slug, business_type, tagline, address, price_per_night, cover_path, showcase_image_path, gallery_paths')
		.in('id', ids);
	const byId = new Map((props ?? []).map((p) => [p.id, p]));
	return data.results.flatMap((r) => {
		const p = byId.get(r.id);
		return p ? [{ ...p, price_per_night: Number(p.price_per_night), avg_rating: r.avg_rating, review_count: r.review_count }] : [];
	});
}
