import { Link } from 'react-router';
import { ArrowRight, Sparkles } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/helpers';
import { mediaUrl } from '@/lib/media';
import { cardCls } from '@/lib/ui';
import { useHotelI18n } from '@/contexts/HotelI18nContext';
import wellnessHero from '@/assets/generated/wellness-hero.webp';

/** Teaser on the hotel page that links to the separate wellness page. */
export function HotelWellnessTeaser({ property, href, count }: {property: Tables<'properties'>;href: string;count: number;}) {
  const { t } = useHotelI18n();
  if (!property.wellness_enabled) return null;
  const img = mediaUrl(property.wellness_cover_path) ?? wellnessHero;
  return (
    <section data-ev-id="ev_66dd8f1f0d" className={`${cardCls} grid overflow-hidden md:grid-cols-2`} aria-labelledby="wellness-teaser">
			<img data-ev-id="ev_345e18c2b7" src={img} alt="" loading="lazy" className="aspect-[16/10] h-full w-full object-cover md:aspect-auto" />
			<div data-ev-id="ev_0933abc862" className="flex flex-col gap-3 p-6">
				<h2 data-ev-id="ev_6a269f3e85" id="wellness-teaser" className="flex items-center gap-2 font-heading text-xl font-semibold">
					<Sparkles className="h-5 w-5 text-primary" aria-hidden="true" /> {property.wellness_title || t('Wellness & Spa')}
				</h2>
				{property.wellness_intro && <p data-ev-id="ev_58a9618baa" className="line-clamp-4 text-sm leading-relaxed text-ink/80 text-pretty">{property.wellness_intro}</p>}
				{count > 0 && <p data-ev-id="ev_475ec65b6c" className="text-sm text-muted-foreground">{t('{n} Anwendungen und Angebote', { n: count })}</p>}
				<Link data-ev-id="ev_cd7a37e681" to={href} className="mt-auto inline-flex min-h-11 items-center gap-2 self-start rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90">
					{t('Wellnessangebote ansehen')} <ArrowRight className="h-4 w-4" aria-hidden="true" />
				</Link>
			</div>
		</section>);

}