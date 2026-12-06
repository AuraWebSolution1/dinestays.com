import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, ChevronLeft, ChevronRight, MapPin } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/helpers';
import { supabase } from '@/integrations/supabase/client';
import { mediaUrl } from '@/lib/media';
import { canonicalFor } from '@/lib/domains';
import fallbackImg from '@/assets/generated/hero-slide-exterior.webp';

type Partner = Pick<
  Tables<'properties'>,
  'id' | 'name' | 'slug' | 'tagline' | 'address' | 'showcase_text' | 'showcase_image_path' | 'cover_path' | 'logo_path' | 'price_per_night' | 'custom_domain' | 'domain_status' | 'business_type'>;

const AUTOPLAY = 5000;

function city(address: string | null) {
  if (!address) return null;
  const parts = address.split(',').map((s) => s.trim()).filter(Boolean);
  return (parts[parts.length - 1] ?? '').replace(/^\d{4,5}\s*/, '') || null;
}

export function PartnersSection() {
  const [partners, setPartners] = useState<Partner[]>([]);
  const [paused, setPaused] = useState(false);
  const trackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!supabase) return;
    supabase.
    from('properties').
    select('id, name, slug, tagline, address, showcase_text, showcase_image_path, cover_path, logo_path, price_per_night, custom_domain, domain_status, business_type').
    eq('showcase_enabled', true).
    eq('verification_status', 'approved').
    order('updated_at', { ascending: false }).
    limit(24).
    then(({ data }) => setPartners(data ?? []));
  }, []);

  function scroll(dir: 1 | -1) {
    const el = trackRef.current;
    if (!el) return;
    const card = el.querySelector<HTMLElement>('[data-card]');
    const step = card ? card.offsetWidth + 20 : el.clientWidth;
    const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 4;
    if (dir === 1 && atEnd) el.scrollTo({ left: 0, behavior: 'smooth' });else
    if (dir === -1 && el.scrollLeft <= 4) el.scrollTo({ left: el.scrollWidth, behavior: 'smooth' });else
    el.scrollBy({ left: step * dir, behavior: 'smooth' });
  }

  useEffect(() => {
    if (paused || partners.length < 2) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = window.setInterval(() => scroll(1), AUTOPLAY);
    return () => window.clearInterval(t);
  }, [paused, partners.length]);

  if (partners.length === 0) return null;

  return (
    <section data-ev-id="ev_405f658451" id="partner" className="scroll-mt-16 bg-background py-20 lg:py-28" aria-labelledby="partner-title">
			<div data-ev-id="ev_688ca01e35" className="mx-auto max-w-7xl px-5 lg:px-8">
				<div data-ev-id="ev_e82fd6996a" className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
					<div data-ev-id="ev_082731789f" className="flex max-w-2xl flex-col gap-4">
						<p data-ev-id="ev_10c7146be2" className="flex items-center gap-2 text-sm font-semibold text-accent">
							<span data-ev-id="ev_1375408749" className="h-px w-6 bg-current" aria-hidden="true" /> Unsere Partner
						</p>
						<h2 data-ev-id="ev_648312707e" id="partner-title" className="font-heading text-3xl font-bold leading-tight tracking-tight text-balance sm:text-4xl lg:text-[2.75rem]">
							Unterkünfte, die bereits <span data-ev-id="ev_2b1443b2f2" className="text-gradient-flow">direkt buchen lassen</span>
						</h2>
						<p data-ev-id="ev_9e3f56b04a" className="text-lg text-muted-foreground text-pretty">
							Entdecken Sie Hotels, Pensionen und Ferienwohnungen, die mit DineStays ihre eigene Buchungsseite betreiben.
						</p>
					</div>
					{partners.length > 1 &&
          <div data-ev-id="ev_4bd7b11924" className="flex gap-2">
							<button data-ev-id="ev_b6dd28240e" type="button" onClick={() => scroll(-1)} aria-label="Vorherige Partner" className="grid h-11 w-11 place-items-center rounded-md border border-border text-ink transition hover:bg-muted">
								<ChevronLeft className="h-5 w-5" aria-hidden="true" />
							</button>
							<button data-ev-id="ev_178e84a3c3" type="button" onClick={() => scroll(1)} aria-label="Nächste Partner" className="grid h-11 w-11 place-items-center rounded-md bg-primary text-primary-foreground transition hover:bg-primary/90">
								<ChevronRight className="h-5 w-5" aria-hidden="true" />
							</button>
						</div>
          }
				</div>

				<div data-ev-id="ev_2ca9da8af6"
        ref={trackRef}
        className="-mx-5 mt-12 flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-smooth px-5 pb-4 [scrollbar-width:none] lg:-mx-8 lg:px-8 [&::-webkit-scrollbar]:hidden"
        role="region"
        aria-roledescription="Karussell"
        aria-label="Partner-Unterkünfte"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocus={() => setPaused(true)}
        onBlur={() => setPaused(false)}
        onTouchStart={() => setPaused(true)}>
					
					{partners.map((p) => {
            const img = mediaUrl(p.showcase_image_path) ?? mediaUrl(p.cover_path) ?? fallbackImg;
            const logo = mediaUrl(p.logo_path);
            const place = city(p.address);
            const text = p.showcase_text || p.tagline;
            return (
              <a data-ev-id="ev_7f0b325fb9"
              key={p.id}
              data-card
              href={canonicalFor(p)}
              target="_blank"
              rel="noopener"
              className="group relative flex w-[85%] shrink-0 snap-start flex-col overflow-hidden rounded-xl border border-border bg-card transition hover:-translate-y-1 hover:shadow-xl hover:shadow-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:w-[calc(50%-10px)] lg:w-[calc(33.333%-14px)]">
								
								<div data-ev-id="ev_9303042397" className="relative aspect-[4/3] overflow-hidden bg-muted">
									<img data-ev-id="ev_a9b624b1b3" src={img} alt={`Unterkunft ${p.name}`} loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover:scale-105" />
									{logo &&
                  <span data-ev-id="ev_70740653ea" className="absolute left-4 top-4 grid h-12 w-12 place-items-center overflow-hidden rounded-lg bg-white p-1.5 shadow-md">
											<img data-ev-id="ev_0a15feae9c" src={logo} alt="" className="h-full w-full object-contain" />
										</span>
                  }
									<span data-ev-id="ev_7fc369304f" className="absolute bottom-4 right-4 rounded-md bg-night/85 px-3 py-1.5 text-sm font-semibold text-white shadow backdrop-blur">
										ab {Number(p.price_per_night).toLocaleString('de-DE', { maximumFractionDigits: 0 })} € / Nacht
									</span>
								</div>
								<div data-ev-id="ev_af9b4f020f" className="flex flex-1 flex-col gap-2 p-5">
									{place &&
                  <p data-ev-id="ev_698f99e6f4" className="flex items-center gap-1.5 text-sm text-muted-foreground">
											<MapPin className="h-4 w-4 text-accent" aria-hidden="true" /> {place}
										</p>
                  }
									<h3 data-ev-id="ev_9439e56626" className="font-heading text-xl font-bold">{p.name}</h3>
									{text && <p data-ev-id="ev_2869b6a838" className="line-clamp-3 text-sm leading-relaxed text-muted-foreground text-pretty">{text}</p>}
									<span data-ev-id="ev_3ebec2eb7d" className="mt-auto inline-flex items-center gap-1.5 pt-3 text-sm font-semibold text-primary">
										Unterkunft ansehen
										<ArrowUpRight className="h-4 w-4 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
									</span>
								</div>
							</a>);
          })}
				</div>
			</div>
		</section>);
}