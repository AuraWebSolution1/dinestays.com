import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router';
import { ArrowRight, Coffee, MapPin, Search, UtensilsCrossed } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/helpers';
import { supabase } from '@/integrations/supabase/client';
import { PublicHeader } from '@/components/PublicHeader';
import { PortalTypeTabs } from '@/components/PortalTypeTabs';
import { PortalTileImage } from '@/components/PortalTileImage';
import { PortalBenefits } from '@/components/PortalInfo';
import { TopPropertiesSlider } from '@/components/TopPropertiesSlider';
import { Spinner, ErrorNote } from '@/components/ui-bits';
import { btnAccent, cardCls, inputCls, labelCls } from '@/lib/ui';
import { todayISO } from '@/lib/format';
import { mediaUrl } from '@/lib/media';
import { propertyPath } from '@/lib/property-paths';
import { usePageMeta } from '@/hooks/use-page-meta';
import restaurantImg from '@/assets/generated/restaurant-hero.webp';
import cafeImg from '@/assets/generated/cafe-hero.webp';
import { useHeroImage } from '@/lib/hero-images';

type RestaurantLite = Pick<Tables<'properties'>, 'id' | 'name' | 'slug' | 'tagline' | 'description' | 'address' | 'cover_path' | 'showcase_image_path' | 'reservation_enabled' | 'gallery_paths' | 'gallery_captions'>;
export type DiningKind = 'restaurant' | 'cafe';

const COPY: Record<DiningKind, {
  title: string;
  description: string;
  path: string;
  h1: string;
  intro: string;
  searchLabel: string;
  placeLabel: string;
  one: string;
  many: string;
  empty: string;
  register: string;
  registerHref: string;
  noMatch: string;
  image: string;
}> = {
  restaurant: {
    title: 'Gasthäuser – Tisch online reservieren',
    description: 'Gasthäuser und Wirtschaften entdecken und direkt einen Tisch reservieren – sofort bestätigt, solange Plätze frei sind.',
    path: '/gasthaeuser',
    h1: 'Gasthäuser entdecken und Tisch reservieren',
    intro: 'Sofort bestätigt, solange Plätze frei sind – direkt beim Wirt, ohne Umwege.',
    searchLabel: 'Gasthaus suchen',
    placeLabel: 'Ort oder Gasthaus',
    one: 'Gasthaus',
    many: 'Gasthäuser',
    empty: 'Noch keine Gasthäuser freigeschaltet.',
    register: 'Gasthaus registrieren',
    registerHref: '/registrieren?typ=gasthaus',
    noMatch: 'Kein passendes Gasthaus gefunden.',
    image: restaurantImg
  },
  cafe: {
    title: 'Cafés – Tisch online reservieren',
    description: 'Cafés entdecken und direkt einen Tisch für Frühstück, Kaffee und Kuchen reservieren – sofort bestätigt, solange Plätze frei sind.',
    path: '/cafes',
    h1: 'Cafés entdecken und Tisch reservieren',
    intro: 'Frühstück, Kaffee und Kuchen – sofort bestätigt, solange Plätze frei sind, direkt beim Café.',
    searchLabel: 'Café suchen',
    placeLabel: 'Ort oder Café',
    one: 'Café',
    many: 'Cafés',
    empty: 'Noch keine Cafés freigeschaltet.',
    register: 'Café registrieren',
    registerHref: '/registrieren?typ=cafe',
    noMatch: 'Kein passendes Café gefunden.',
    image: cafeImg
  }
};

/** Portal list of all approved Gasthäuser or Cafés with table reservation. */
export default function Restaurants({ kind = 'restaurant' }: {kind?: DiningKind;}) {
  const c = COPY[kind];
  const heroImg = c.image;
  const heroBg = useHeroImage(kind, heroImg);
  usePageMeta({
    title: c.title,
    description: c.description,
    canonical: `${window.location.origin}${c.path}`
  });
  const [list, setList] = useState<RestaurantLite[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState(params.get('ort') ?? '');
  const [form, setForm] = useState({ date: params.get('datum') ?? '', time: params.get('zeit') ?? '', party: params.get('personen') ?? '2' });
  const [search, setSearch] = useState({ place: params.get('ort') ?? '', date: params.get('datum') ?? '', time: params.get('zeit') ?? '', party: params.get('personen') ?? '' });

  function submit(e: FormEvent) {
    e.preventDefault();
    const q = new URLSearchParams();
    if (query.trim()) q.set('ort', query.trim());
    if (form.date) q.set('datum', form.date);
    if (form.time) q.set('zeit', form.time);
    if (form.party) q.set('personen', form.party);
    setParams(q, { replace: true });
    setSearch({ place: query.trim(), date: form.date, time: form.time, party: form.party });
  }

  /** Carries date, time and party size into the reservation form. */
  const reserveQuery = useMemo(() => {
    const q = new URLSearchParams();
    if (search.date) q.set('datum', search.date);
    if (search.time) q.set('zeit', search.time);
    if (search.party) q.set('personen', search.party);
    const s = q.toString();
    return s ? `?${s}` : '';
  }, [search]);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    setLoading(true);
    supabase.
    from('properties').
    select('id, name, slug, tagline, description, address, cover_path, showcase_image_path, reservation_enabled, gallery_paths, gallery_captions').
    eq('verification_status', 'approved').
    eq('business_type', kind).
    order('name').
    then(({ data, error: err }) => {
      if (err) setError(err.message);
      setList(data ?? []);
      setLoading(false);
    });
  }, [kind]);

  const results = useMemo(() => {
    const q = search.place.toLowerCase();
    return q ? list.filter((p) => `${p.name} ${p.address ?? ''} ${p.tagline ?? ''}`.toLowerCase().includes(q)) : list;
  }, [list, search.place]);

  const Icon = kind === 'cafe' ? Coffee : UtensilsCrossed;

  return (
    <div data-ev-id="ev_0eee375485" className="min-h-screen bg-muted font-sans text-ink antialiased">
			<PublicHeader />
			<section data-ev-id="ev_9a7fc07c0b" className="relative isolate overflow-hidden">
				{heroBg && <img data-ev-id="ev_8e4dbfea7a" src={heroBg} alt="" fetchPriority="high" className="absolute inset-0 -z-10 h-full w-full object-cover" />}
				<div data-ev-id="ev_d593d53f3f" className="absolute inset-0 -z-10 bg-gradient-to-b from-black/60 via-black/45 to-black/70" aria-hidden="true" />
				<div data-ev-id="ev_f675b7dfc0" className="mx-auto flex max-w-7xl flex-col gap-6 px-5 pt-10 pb-10 lg:px-8 lg:pt-14">
					<PortalTypeTabs active={kind} />
					<div data-ev-id="ev_abc60a21af">
						<h1 data-ev-id="ev_1aba8280f7" className="max-w-2xl font-heading text-3xl font-bold tracking-tight text-white text-balance sm:text-5xl">{c.h1}</h1>
						<p data-ev-id="ev_22e77fffee" className="mt-3 max-w-xl text-white/85 text-pretty">{c.intro}</p>
					</div>
					<form data-ev-id="ev_89c1fbd06b" onSubmit={submit} aria-label={c.searchLabel} className="grid gap-3 rounded-xl bg-white p-4 shadow-2xl shadow-black/30 sm:grid-cols-2 sm:p-5 lg:grid-cols-[1.4fr_1fr_0.8fr_0.7fr_auto] lg:items-end">
						<label data-ev-id="ev_7c587a58c5" className={labelCls}>
							{c.placeLabel}
							<input data-ev-id="ev_b72f06ac1e" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="z. B. Garmisch" className={inputCls} />
						</label>
						<label data-ev-id="ev_565ff96622" className={labelCls}>
							Datum
							<input data-ev-id="ev_a5117b8838" type="date" min={todayISO()} value={form.date} onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))} className={inputCls} />
						</label>
						<label data-ev-id="ev_779ff51949" className={labelCls}>
							Uhrzeit
							<input data-ev-id="ev_e2c53af499" type="time" step={900} value={form.time} onChange={(e) => setForm((f) => ({ ...f, time: e.target.value }))} className={inputCls} />
						</label>
						<label data-ev-id="ev_298fc275db" className={labelCls}>
							Personen
							<input data-ev-id="ev_3cd6c0d965" type="number" min={1} max={20} value={form.party} onChange={(e) => setForm((f) => ({ ...f, party: e.target.value }))} className={inputCls} />
						</label>
						<button data-ev-id="ev_8ff2d5c1b0" type="submit" className={`${btnAccent} w-full sm:col-span-2 lg:col-span-1`}>
							<Search className="h-4 w-4" aria-hidden="true" /> Suchen
						</button>
					</form>
				</div>
			</section>

			<main data-ev-id="ev_594ebd432d" className="mx-auto max-w-7xl px-5 py-8 lg:px-8">
				<TopPropertiesSlider kind={kind} fallbackImage={heroImg} />
				<PortalBenefits kind={kind} />
				<ErrorNote message={error} />
				<p data-ev-id="ev_7285562218" className="text-sm text-muted-foreground" aria-live="polite">
					<strong data-ev-id="ev_45f9baa416" className="text-ink">{results.length}</strong> {results.length === 1 ? c.one : c.many}
				</p>
				{loading ?
        <div data-ev-id="ev_8f3aefc3b6" className="flex justify-center p-16"><Spinner /></div> :
        list.length === 0 ?
        <p data-ev-id="ev_8a2cc1a5f3" className={`${cardCls} mt-4 p-10 text-center text-muted-foreground`}>
						{c.empty}{' '}
						<Link data-ev-id="ev_fb77c2dc85" to={c.registerHref} className="font-semibold text-primary hover:underline">{c.register}</Link>
					</p> :
        results.length === 0 ?
        <p data-ev-id="ev_1f76946b2c" className={`${cardCls} mt-4 p-10 text-center text-muted-foreground`}>{c.noMatch}</p> :

        <ul data-ev-id="ev_ca801cd6c9" className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
						{results.map((p) => {
            const img = mediaUrl(p.showcase_image_path) ?? mediaUrl(p.cover_path) ?? heroImg;
            const href = propertyPath(p.slug, kind);
            return (
              <li data-ev-id="ev_8c163cbc7b" key={p.id} className={`${cardCls} flex flex-col overflow-hidden`}>
									<PortalTileImage cover={img} gallery={p.gallery_paths} captions={p.gallery_captions} name={p.name} />
									<div data-ev-id="ev_2dd1d0da49" className="flex flex-1 flex-col gap-2 p-5">
										<h2 data-ev-id="ev_f41c4fce2d" className="font-heading text-lg font-semibold">
											<Link data-ev-id="ev_d51694af9d" to={href} className="hover:text-primary">{p.name}</Link>
										</h2>
										{p.address &&
                  <p data-ev-id="ev_65b51277bc" className="flex items-center gap-1.5 text-sm text-muted-foreground"><MapPin className="h-4 w-4 shrink-0" aria-hidden="true" /> {p.address}</p>
                  }
										{(p.tagline || p.description) && <p data-ev-id="ev_30309d1ab2" className="line-clamp-2 text-sm text-ink/80">{p.tagline || p.description}</p>}
										<Link data-ev-id="ev_c2b45e4e47" to={`${href}${p.reservation_enabled ? `${reserveQuery}#reservieren` : ''}`} className={`${btnAccent} mt-auto w-full`}>
											{p.reservation_enabled ? <><Icon className="h-4 w-4" aria-hidden="true" /> Tisch reservieren</> : <>Ansehen <ArrowRight className="h-4 w-4" aria-hidden="true" /></>}
										</Link>
									</div>
								</li>);

          })}
					</ul>
        }
			</main>
		</div>);

}
