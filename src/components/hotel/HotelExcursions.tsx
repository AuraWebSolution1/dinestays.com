import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ExternalLink, MapPin, Mountain } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/helpers';
import { mediaUrl } from '@/lib/media';
import { cardCls } from '@/lib/ui';
import { useHotelI18n } from '@/contexts/HotelI18nContext';

/** Top 10 excursion destinations as a compact image-tile slider, maintained by the business. */
export function HotelExcursions({ excursions, name }: {excursions: Tables<'property_excursions'>[];name: string;}) {
  const { t } = useHotelI18n();
  const track = useRef<HTMLUListElement>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);

  const update = useCallback(() => {
    const el = track.current;
    if (!el) return;
    setCanPrev(el.scrollLeft > 4);
    setCanNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, [update, excursions.length]);

  if (!excursions.length) return null;
  const count = excursions.length;

  const scroll = (dir: number) => {
    const el = track.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.max(el.clientWidth * 0.8, 200), behavior: 'smooth' });
  };

  const arrow = 'grid h-10 w-10 place-items-center rounded-md border border-border bg-white transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40';

  return (
    <section data-ev-id="ev_0d522c8cf9" className={`${cardCls} flex flex-col gap-4 p-5 sm:p-6`} aria-labelledby="excursions-title" aria-roledescription={t('Karussell')}>
			<div data-ev-id="ev_9f365d32cc" className="flex flex-wrap items-end justify-between gap-3">
				<div data-ev-id="ev_a6b1913178">
					<h2 data-ev-id="ev_7570dbb519" id="excursions-title" className="flex items-center gap-2 font-heading text-xl font-semibold">
						<Mountain className="h-5 w-5 text-primary" aria-hidden="true" /> {t('Top {n} Ausflugsziele', { n: count })}
					</h2>
					<p data-ev-id="ev_149a902eb0" className="mt-1 text-sm text-muted-foreground text-pretty">{t('Unsere Empfehlungen für Ihren Aufenthalt rund um {name}.', { name })}</p>
				</div>
				{count > 1 &&
        <div data-ev-id="ev_a162304f32" className="flex items-center gap-2">
						<button data-ev-id="ev_a6ef1ca709" type="button" onClick={() => scroll(-1)} disabled={!canPrev} aria-label={t('Vorheriges Ausflugsziel')} className={arrow}>
							<ChevronLeft className="h-5 w-5" aria-hidden="true" />
						</button>
						<button data-ev-id="ev_6b11d60675" type="button" onClick={() => scroll(1)} disabled={!canNext} aria-label={t('Nächstes Ausflugsziel')} className={arrow}>
							<ChevronRight className="h-5 w-5" aria-hidden="true" />
						</button>
					</div>
        }
			</div>

			<ul data-ev-id="ev_ab266455f6"
      ref={track}
      onScroll={update}
      className="-mx-1 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth px-1 pb-2 [scrollbar-width:thin]"
      aria-label={t('Ausflugsziel auswählen')}>
        
				{excursions.map((x, i) => {
          const img = mediaUrl(x.image_path);
          return (
            <li data-ev-id="ev_a0951045cf" key={x.id} className="w-[11.5rem] shrink-0 snap-start sm:w-52">
							<article data-ev-id="ev_93c3610b84" className="group flex h-full flex-col overflow-hidden rounded-lg border border-border bg-white transition hover:-translate-y-0.5 hover:shadow-md motion-reduce:hover:translate-y-0">
								<div data-ev-id="ev_b8b8742288" className="relative aspect-[4/3] overflow-hidden bg-muted">
									{img ?
                  <img data-ev-id="ev_411b1f3576" src={img} alt={x.title} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105 motion-reduce:group-hover:scale-100" /> :

                  <div data-ev-id="ev_021c811f32" className="grid h-full w-full place-items-center text-muted-foreground">
											<Mountain className="h-7 w-7" aria-hidden="true" />
										</div>
                  }
									<span data-ev-id="ev_b047a1e1eb" className="absolute left-2 top-2 grid h-7 min-w-7 place-items-center rounded bg-primary px-1.5 text-xs font-bold text-primary-foreground shadow-sm" aria-label={t('Platz {n}', { n: i + 1 })}>
										{i + 1}
									</span>
								</div>
								<div data-ev-id="ev_7ddefc025e" className="flex flex-1 flex-col gap-1.5 p-3">
									<h3 data-ev-id="ev_17d15def27" className="line-clamp-2 font-heading text-sm font-semibold leading-snug text-balance">{x.title}</h3>
									{x.distance &&
                  <p data-ev-id="ev_d06df794a2" className="flex items-center gap-1 text-xs font-medium text-muted-foreground">
											<MapPin className="h-3 w-3" aria-hidden="true" /> {x.distance}
										</p>
                  }
									{x.description && <p data-ev-id="ev_ec524b9e8f" className="line-clamp-3 text-xs leading-relaxed text-ink/75" title={x.description}>{x.description}</p>}
									{x.link_url &&
                  <a data-ev-id="ev_0668d210a5" href={x.link_url} target="_blank" rel="noopener noreferrer" className="mt-auto inline-flex min-h-8 items-center gap-1 self-start pt-1 text-xs font-semibold text-primary hover:underline">
											{t('Mehr erfahren')} <ExternalLink className="h-3 w-3" aria-hidden="true" />
										</a>
                  }
								</div>
							</article>
						</li>);

        })}
			</ul>
		</section>);

}
