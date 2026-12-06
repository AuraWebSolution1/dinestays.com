import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface FooterPage {
	slug: string;
	title: string;
}

/** Published platform legal pages that should appear in the footer. */
export function useFooterPages() {
	const [pages, setPages] = useState<FooterPage[]>([]);
	useEffect(() => {
		if (!supabase) return;
		supabase
			.from('platform_pages')
			.select('slug, title')
			.eq('published', true)
			.eq('show_in_footer', true)
			.order('sort_order')
			.then(({ data }) => setPages(data ?? []));
	}, []);
	return pages;
}
