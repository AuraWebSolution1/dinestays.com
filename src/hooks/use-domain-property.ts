import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { hostVariants, isPlatformHost } from '@/lib/domains';

/** On a hotel's own domain, resolves the hotel slug for that domain. */
export function useDomainProperty() {
	const host = window.location.hostname.toLowerCase();
	const skip = isPlatformHost(host) || !supabase;
	const [state, setState] = useState<{ loading: boolean; slug: string | null }>({ loading: !skip, slug: null });

	useEffect(() => {
		if (skip || !supabase) return;
		supabase
			.from('properties')
			.select('slug')
			.in('custom_domain', hostVariants(host))
			.limit(1)
			.maybeSingle()
			.then(({ data }) => setState({ loading: false, slug: data?.slug ?? null }));
	}, [host, skip]);

	return state;
}
