import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import type { Tables } from '@/integrations/supabase/helpers';
import { supabase } from '@/integrations/supabase/client';
import { PublicHeader } from '@/components/PublicHeader';
import { Footer } from '@/components/Footer';
import { Spinner } from '@/components/ui-bits';
import { usePageMeta } from '@/hooks/use-page-meta';

type Page = Tables<'platform_pages'>;
const dateFmt = new Intl.DateTimeFormat('de-DE', { dateStyle: 'long' });

export default function PlatformPage() {
  const { slug = '' } = useParams();
  const [page, setPage] = useState<Page | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!supabase) return;
    setLoading(true);
    supabase.from('platform_pages').select('*').eq('slug', slug).eq('published', true).maybeSingle().then(({ data }) => {
      setPage(data ?? null);
      setLoading(false);
    });
  }, [slug]);

  usePageMeta({
    title: page ? `${page.title} – DineStays` : 'Seite – DineStays',
    description: page ? `${page.title} der Hotelplattform DineStays.` : null,
    canonical: `${window.location.origin}/seite/${slug}`
  });

  return (
    <div data-ev-id="ev_97116fc905" className="flex min-h-screen flex-col bg-white">
			<PublicHeader />
			<main data-ev-id="ev_490bb61d8d" className="mx-auto w-full max-w-3xl flex-1 px-5 py-14 lg:py-20">
				{loading ?
        <div data-ev-id="ev_533f5ad660" className="flex justify-center py-20"><Spinner /></div> :
        page ?
        <article data-ev-id="ev_9fb78011d1">
						<h1 data-ev-id="ev_dc67f1e082" className="font-heading text-3xl font-bold text-balance text-ink sm:text-4xl">{page.title}</h1>
						<p data-ev-id="ev_eac7eb624f" className="mt-2 text-sm text-muted-foreground">Stand: {dateFmt.format(new Date(page.updated_at))}</p>
						<div data-ev-id="ev_56b0995010" className="mt-8 text-base leading-relaxed whitespace-pre-line text-pretty text-ink/85">
							{page.content || 'Für diese Seite wurde noch kein Text hinterlegt.'}
						</div>
					</article> :

        <div data-ev-id="ev_1859b5da4d" className="py-20 text-center">
						<h1 data-ev-id="ev_ce060755e2" className="font-heading text-2xl font-bold text-ink">Seite nicht gefunden</h1>
						<Link data-ev-id="ev_c2a3b510f9" to="/" className="mt-4 inline-block font-semibold text-primary hover:underline">Zur Startseite</Link>
					</div>
        }
			</main>
			<Footer />
		</div>);

}