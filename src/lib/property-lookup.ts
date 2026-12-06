import type { Tables } from '@/integrations/supabase/helpers';
import { supabase } from '@/integrations/supabase/client';

/**
 * Loads a business by its current address. If the address was changed, the old one is
 * looked up in previous_slugs so old links (and search engine results) keep working.
 */
export async function loadPropertyBySlug(slug: string): Promise<{ data: Tables<'properties'> | null }> {
	if (!supabase || !slug) return { data: null };
	const { data } = await supabase.from('properties').select('*').eq('slug', slug).maybeSingle();
	if (data) return { data };
	const { data: old } = await supabase.from('properties').select('*').contains('previous_slugs', [slug]).limit(1).maybeSingle();
	return { data: old ?? null };
}
