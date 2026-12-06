import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { ArrowRight, ChevronLeft, ChevronRight, Coffee, MapPin, Star, Trophy, UtensilsCrossed } from 'lucide-react';
import { btnAccent, cardCls } from '@/lib/ui';
import { loadTopProperties, type TopKind, type TopProperty } from '@/lib/top-properties';
import { mediaUrl } from '@/lib/media';
import { propertyPath } from '@/lib/property-paths';
import { cityFromAddress, formatEuro } from '@/lib/format';

const COPY: Record<TopKind, { title: string; intro: string }> = {
  hotel: { title: 'Top 10 Hotels', intro: 'Die beliebtesten Hotels und Pensionen – automatisch ermittelt aus echten Gästebewertungen und Buchungen der letzten 12 Monate.' },
  apartment: { title: 'Top 10 Ferienwohnungen', intro: 'Die beliebtesten Ferienwohnungen – automatisch ermittelt aus echten Gästebewertungen und Buchungen der letzten 12 Monate.' },
  restaurant: { title: 'Top 10 Gasthäuser', intro: 'Die beliebtesten Gasthäuser – automatisch ermittelt aus echten Gästebewertungen und Reservierungen der letzten 12 Monate.' },
  cafe: { title: 'Top 10 Cafés', intro: 'Die beliebtesten Cafés – automatisch ermittelt aus echten Gästebewertungen und Reservierungen der letzten 12 Monate.' }
};

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Horizontal Top-10 slider above the portal results. Hidden while there is no ranking data yet. */
export function TopPropertiesSlider({ kind, fallbackImage }: {kind: TopKind;fallbackImage: string;}) {
  const [items, setItems] = useState<TopProperty[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [edge, setEdge] = useState({ start: true, end: false });
  const trackRef = useRef<HTMLUListElement>(null);
  const c = COPY[kind];
  const dining = kind === 'restaurant' || kind === 'cafe';
  const DiningIcon = kind === 'cafe' ? Coffee : UtensilsCrossed;
  const headingId = `top-${kind}-title`;

  useEffect(() => {
    let active = true;
    setLoaded(false);
    loadTopProperties(kind).then((list) => {
      if (!active) return;
      setItems(list);
      setLoaded(true);
    });
    return () => {
      active = false;
    };
  }, [kind]);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    const update = () => setEdge({ start: el.scrollLeft <= 4, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4 });
    update();
    el.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      el.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [items]);

  if (!loaded || items.length === 0) return null;

  function scroll(dir: 1 | -1) {
    const el = trackRef.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.85, behavior: reducedMotion() ? 'auto' : 'smooth' });
  }

  const arrow =
  'grid h-11 w-11 place-items-center rounded-md border border-border bg-white text-ink transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary';

  return (
    <section data-ev-id="ev_top_section" aria-labelledby={headingId} aria-roledescription="Karussell" className="mb-10">
      <div data-ev-id="ev_top_head" className="mb-4 flex flex-wrap items-end justify-between gap-4">
        <div data-ev-id="ev_top_headtext" className="max-w-3xl">
          <h2 data-ev-id="ev_top_title" id={headingId} className="flex items-center gap-2 font-heading text-xl font-semibold text-balance">
            <Trophy className="h-5 w-5 text-primary" aria-hidden="true" /> {c.title}
          </h2>
          <p data-ev-id="ev_top_intro" className="mt-1 text-sm leading-relaxed text-muted-foreground text-pretty">{c.intro}</p>
        </div>
        {items.length > 1 &&
        <div data-ev-id="ev_top_nav" className="flex gap-2">
            <button data-ev-id="ev_top_prev" type="button" onClick={() => scroll(-1)} disabled={edge.start} className={arrow} aria-label="Vorherige Unterkünfte">
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>
            <button data-ev-id="ev_top_next" type="button" onClick={() => scroll(1)} disabled={edge.end} className={arrow} aria-label="Nächste Unterkünfte">
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        }
      </div>

      <ul data-ev-id="ev_top_track" ref={trackRef} className="flex snap-x snap-mandatory gap-5 overflow-x-auto pb-3 [scrollbar-width:thin]">
        {items.map((p, i) => {
          const img = mediaUrl(p.cover_path) ?? mediaUrl(p.showcase_image_path) ?? mediaUrl(p.gallery_paths?.[0]) ?? fallbackImage;
          const city = cityFromAddress(p.address);
          const href = propertyPath(p.slug, p.business_type);
          return (
            <li data-ev-id="ev_top_item" key={p.id} className={`${cardCls} flex w-full shrink-0 snap-start flex-col overflow-hidden sm:w-[calc((100%-1.25rem)/2)] lg:w-[calc((100%-2.5rem)/3)]`} aria-label={`Platz ${i + 1} von ${items.length}: ${p.name}`}>
                <Link data-ev-id="ev_top_imgwrap" to={href} tabIndex={-1} aria-hidden="true" className="group relative block overflow-hidden">
                  <img data-ev-id="ev_top_img" src={img} alt="" loading="lazy" className="aspect-[4/3] w-full object-cover transition duration-300 group-hover:scale-[1.03] motion-reduce:transition-none" />
                  <span data-ev-id="ev_top_rank" className="absolute left-3 top-3 inline-flex h-8 items-center gap-1 rounded-md bg-primary px-2.5 text-sm font-semibold text-primary-foreground">
                    <Trophy className="h-3.5 w-3.5" aria-hidden="true" /> Platz {i + 1}
                  </span>
                </Link>
                <div data-ev-id="ev_top_body" className="flex flex-1 flex-col gap-3 p-5">
                  <div data-ev-id="ev_top_info" className="flex min-w-0 flex-col gap-2">
                    <h3 data-ev-id="ev_top_name" className="font-heading text-lg font-semibold">
                      <Link data-ev-id="ev_top_card" to={href} className="hover:text-primary">{p.name}</Link>
                    </h3>
                    {(p.address || city) &&
                    <p data-ev-id="ev_top_city" className="flex items-center gap-1.5 text-sm text-muted-foreground">
                        <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" /> {p.address || city}
                      </p>
                    }
                    {p.tagline && <p data-ev-id="ev_top_tagline" className="line-clamp-2 text-sm text-ink/80">{p.tagline}</p>}
                  </div>
                  <div data-ev-id="ev_top_footer" className="mt-auto flex flex-col gap-3 border-t border-border pt-3">
                  <span data-ev-id="ev_top_meta" className="flex items-center justify-between gap-2 text-sm">
                    {p.avg_rating != null ?
                    <span data-ev-id="ev_top_rating" className="inline-flex items-center gap-1 font-semibold text-ink">
                        <Star className="h-4 w-4 fill-primary text-primary" aria-hidden="true" />
                        {p.avg_rating.toLocaleString('de-DE', { minimumFractionDigits: 1 })}
                        <span data-ev-id="ev_top_count" className="font-normal text-muted-foreground">({p.review_count} {p.review_count === 1 ? 'Bewertung' : 'Bewertungen'})</span>
                      </span> :

                    <span data-ev-id="ev_top_popular" className="text-xs font-medium text-primary">Gefragt bei Gästen</span>
                    }
                    {!dining && p.price_per_night > 0 &&
                    <span data-ev-id="ev_top_price" className="whitespace-nowrap text-muted-foreground">ab <strong data-ev-id="ev_top_price_val" className="font-heading text-lg text-ink">{formatEuro(p.price_per_night)}</strong></span>
                    }
                  </span>
                  <Link data-ev-id="ev_top_cta" to={dining ? `${href}#reservieren` : href} className={`${btnAccent} w-full`}>
                    {dining ?
                    <><DiningIcon className="h-4 w-4" aria-hidden="true" /> Tisch reservieren</> :
                    <>Ansehen <ArrowRight className="h-4 w-4" aria-hidden="true" /></>}
                  </Link>
                  </div>
                </div>
            </li>);

        })}
      </ul>
    </section>);

}
