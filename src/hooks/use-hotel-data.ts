import { useEffect, useState } from 'react';
import type { Tables } from '@/integrations/supabase/helpers';
import { supabase } from '@/integrations/supabase/client';
import { loadPropertyBySlug } from '@/lib/property-lookup';

export interface HotelBookingData {
	property: Tables<'properties'>;
	rooms: Tables<'rooms'>[];
	plans: Tables<'rate_plans'>[];
	offers: Tables<'offers'>[];
	slides: Tables<'property_images'>[];
}

/** Loads a hotel with everything needed for booking. */
export function useHotelData(slug: string | undefined) {
	const [data, setData] = useState<HotelBookingData | null>(null);
	const [loading, setLoading] = useState(true);

	useEffect(() => {
		if (!supabase || !slug) {
			setLoading(false);
			return;
		}
		const db = supabase;
		let active = true;
		(async () => {
			const { data: p } = await loadPropertyBySlug(slug);
			if (!p) {
				if (active) setLoading(false);
				return;
			}
			const [rooms, plans, offers, slides] = await Promise.all([
				db.from('rooms').select('*').eq('property_id', p.id).eq('active', true).order('sort_order'),
				db.from('rate_plans').select('*').eq('property_id', p.id).eq('active', true).order('price_adjustment'),
				db.from('offers').select('*').eq('property_id', p.id).eq('active', true).order('sort_order'),
				db.from('property_images').select('*').eq('property_id', p.id).eq('kind', 'hero').order('sort_order'),
			]);
			if (!active) return;
			setData({ property: p, rooms: rooms.data ?? [], plans: plans.data ?? [], offers: offers.data ?? [], slides: slides.data ?? [] });
			setLoading(false);
		})();
		return () => {
			active = false;
		};
	}, [slug]);

	return { data, loading };
}
