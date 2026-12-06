import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router';
import { ArrowRight, Baby, Car, Loader2, MapPin, Search, SlidersHorizontal, UtensilsCrossed, Wifi } from 'lucide-react';
import { useHeroImage } from '@/lib/hero-images';
import type { Tables } from '@/integrations/supabase/helpers';
import { supabase } from '@/integrations/supabase/client';
import { PortalBenefits, PortalNotes } from '@/components/PortalInfo';
import { AnimatedWords } from '@/components/AnimatedWords';
import type { CSSProperties } from 'react';
import { PublicHeader } from '@/components/PublicHeader';
import { PortalTypeTabs } from '@/components/PortalTypeTabs';
import { TopPropertiesSlider } from '@/components/TopPropertiesSlider';
import { propertyPath } from '@/lib/property-paths';
import { PortalTileImage, type TileRoom } from '@/components/PortalTileImage';
import apartmentImg from '@/assets/generated/apartment-living.webp';
import { Spinner, ErrorNote } from '@/components/ui-bits';
import { btnAccent, cardCls, inputCls, labelCls } from '@/lib/ui';
import { formatDate, formatEuro, nightsBetween, todayISO } from '@/lib/format';
import { mealOptions } from '@/lib/meals';
import { mediaUrl } from '@/lib/media';
import { partyLabel, toCount } from '@/lib/party';
import { stayFromQuery, stayToQuery } from '@/lib/booking';
import { reasonText, searchAvailability, type PropertyAvailability } from '@/lib/availability';
import { usePageMeta } from '@/hooks/use-page-meta';
import type { Stay } from '@/lib/occupancy';
import roomImg from '@/assets/generated/room.webp';
import houseImg from '@/assets/generated/guesthouse.webp';
import lobbyImg from '@/assets/generated/hero-lobby.webp';

const images = [roomImg, houseImg, lobbyImg];
type PropertyLite = Pick<
  Tables<'properties'>,
  'id' |
  'name' |
  'slug' |
  'tagline' |
  'description' |
  'address' |
  'price_per_night' |
  'has_parking' |
  'wifi_available' |
  'children_allowed' |
  'children_max_age' |
  'cover_path' |
  'showcase_image_path' |
  'meal_breakfast_price' |
  'meal_half_board_price' |
  'meal_full_board_price' |
  'gallery_paths' |
  'gallery_captions'> & {rooms: TileRoom[];};

type Sort = 'name' | 'price_asc' | 'price_desc';

const defaultStay: Stay = { checkIn: '', checkOut: '', guests: '2', children: '0' };

const COPY = {
  hotel: {
    title: 'Hotels – Zimmer direkt buchen',
    description: 'Freie Hotels und Pensionen für Ihren Zeitraum finden und direkt beim Gastgeber buchen – ohne Portalgebühren.',
    path: '/hotels',
    h1: 'Hotels finden und direkt buchen',
    intro: 'Live-Verfügbarkeit aller Partnerhotels. Sie buchen beim Gastgeber selbst – ohne Portalgebühren.',
    search: 'Ort oder Hotel',
    one: 'Hotel',
    many: 'Hotels',
    units: 'Zimmer',
    hero: lobbyImg
  },
  apartment: {
    title: 'Ferienwohnungen – Apartments direkt buchen',
    description: 'Freie Ferienwohnungen und Apartments für Ihren Zeitraum finden und direkt beim Vermieter buchen – ohne Portalgebühren.',
    path: '/ferienwohnungen',
    h1: 'Ferienwohnungen finden und direkt buchen',
    intro: 'Live-Verfügbarkeit aller Ferienwohnungen. Sie buchen beim Vermieter selbst – ohne Portalgebühren.',
    search: 'Ort oder Ferienwohnung',
    one: 'Ferienwohnung',
    many: 'Ferienwohnungen',
    units: 'Wohnungen',
    hero: apartmentImg
  }
} as const;

export default function Hotels({ kind = 'hotel' }: {kind?: 'hotel' | 'apartment';}) {
  const c = COPY[kind];
  const heroBg = useHeroImage(kind, c.hero);
  usePageMeta({
    title: c.title,
    description: c.description,
    canonical: `${window.location.origin}${c.path}`
  });
  const [params, setParams] = useSearchParams();
  const [list, setList] = useState<PropertyLite[]>([]);
  const [loading, setLoading] = useState(true);
  const initial = stayFromQuery(params);
  const [form, setForm] = useState<Stay>(initial?.stay ?? defaultStay);
  const [place, setPlace] = useState(params.get('ort') ?? '');
  const [stay, setStay] = useState<Stay | null>(initial?.stay.checkIn && initial.stay.checkOut ? initial.stay : null);
  const [avail, setAvail] = useState<Map<string, PropertyAvailability>>(new Map());
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [onlyFree, setOnlyFree] = useState(true);
  const [filters, setFilters] = useState({ parking: false, wifi: false, meals: false, kids: false });
  const [maxPrice, setMaxPrice] = useState('');
  const [sort, setSort] = useState<Sort>('name');

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    supabase.
    from('properties').
    select(
      'id, name, slug, tagline, description, address, price_per_night, has_parking, wifi_available, children_allowed, children_max_age, cover_path, showcase_image_path, meal_breakfast_price, meal_half_board_price, meal_full_board_price, gallery_paths, gallery_captions, rooms(name, active, sort_order, gallery_paths, gallery_captions)'
    ).
    eq('verification_status', 'approved').
    eq('business_type', kind).
    order('name').
    then(({ data, error: err }) => {
      if (err) setError(err.message);
      setList(data ?? []);
      setLoading(false);
    });
  }, [kind]);

  useEffect(() => {
    if (!stay) {
      setAvail(new Map());
      return;
    }
    let active = true;
    setChecking(true);
    searchAvailability({ checkIn: stay.checkIn, checkOut: stay.checkOut, adults: toCount(stay.guests, 1), children: toCount(stay.children) }).then((r) => {
      if (!active) return;
      setError(r.error);
      setAvail(new Map(r.results.map((x) => [x.property_id, x])));
      setChecking(false);
    });
    return () => {
      active = false;
    };
  }, [stay]);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (form.checkIn && form.checkOut && form.checkOut <= form.checkIn) return setError('Die Abreise muss nach der Anreise liegen.');
    setError(null);
    const q = new URLSearchParams(stayToQuery(form));
    if (place.trim()) q.set('ort', place.trim());
    setParams(q, { replace: true });
    setStay(form.checkIn && form.checkOut ? { ...form } : null);
  }

  const nights = stay ? nightsBetween(stay.checkIn, stay.checkOut) : 0;
  const needle = (params.get('ort') ?? '').toLowerCase();

  const results = useMemo(() => {
    const max = Number(maxPrice) || Infinity;
    const kids = stay ? toCount(stay.children) : 0;
    const rows = list.
    filter((p) => !needle || `${p.name} ${p.address ?? ''} ${p.tagline ?? ''}`.toLowerCase().includes(needle)).
    filter((p) => !filters.parking || p.has_parking).
    filter((p) => !filters.wifi || p.wifi_available).
    filter((p) => !filters.meals || mealOptions(p).length > 0).
    filter((p) => !(filters.kids || kids > 0) || p.children_allowed).
    map((p) => {
      const a = avail.get(p.id) ?? null;
      return { p, a, price: a?.min_price ?? Number(p.price_per_night) };
    }).
    filter((r) => r.price <= max).
    filter((r) => !stay || !onlyFree || !r.a || r.a.available);
    if (sort === 'price_asc') rows.sort((x, y) => x.price - y.price);
    if (sort === 'price_desc') rows.sort((x, y) => y.price - x.price);
    return rows;
  }, [list, needle, filters, maxPrice, avail, stay, onlyFree, sort]);

  const toggle = (k: keyof typeof filters) => setFilters((f) => ({ ...f, [k]: !f[k] }));
  const chip = (on: boolean) =>
  `inline-flex min-h-10 items-center gap-1.5 rounded-md border px-3 text-sm font-medium transition ${on ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-white hover:bg-muted'}`;

  return (
    <div data-ev-id="ev_4e0b9da2b2" className="min-h-screen bg-muted font-sans text-ink antialiased">
			<PublicHeader />
			<section data-ev-id="ev_e69f2430f4" className="relative isolate overflow-hidden">
				{heroBg && <img data-ev-id="ev_6a23384fe5" src={heroBg} alt="" fetchPriority="high" className="absolute inset-0 -z-10 h-full w-full object-cover" />}
				<div data-ev-id="ev_8af6b02c25" className="absolute inset-0 -z-10 bg-gradient-to-b from-black/60 via-black/45 to-black/70" aria-hidden="true" />
				<div data-ev-id="ev_121e310627" className="mx-auto max-w-7xl px-5 pt-10 pb-10 lg:px-8 lg:pt-14">
					<div data-ev-id="ev_0340ef9bad" className="mb-6"><PortalTypeTabs active={kind} /></div>
					<h1 data-ev-id="ev_e3e438f018" className="max-w-2xl font-heading text-3xl font-bold tracking-tight text-white text-balance sm:text-5xl"><AnimatedWords key={kind} text={c.h1} highlight="direkt buchen" highlightClass="text-gradient-flow-light" /></h1>
					<p data-ev-id="ev_bb4ba844bb" style={{ '--reveal-delay': '350ms' } as CSSProperties} className="reveal mt-3 max-w-xl text-white/85 text-pretty">{c.intro}</p>
					<form data-ev-id="ev_3211abe122" onSubmit={submit} className="mt-8 grid gap-3 rounded-xl bg-white p-4 shadow-2xl shadow-black/30 sm:grid-cols-2 sm:p-5 lg:grid-cols-[1.4fr_1fr_1fr_0.7fr_0.7fr_auto] lg:items-end" aria-label={`${c.one} suchen`}>
						<label data-ev-id="ev_4edd38caed" className={labelCls}>
							{c.search}
							<input data-ev-id="ev_56849a84c9" value={place} onChange={(e) => setPlace(e.target.value)} placeholder="z. B. Garmisch" className={inputCls} />
						</label>
						<label data-ev-id="ev_49cce5a068" className={labelCls}>
							Anreise
							<input data-ev-id="ev_ff9e46b033"
              type="date"
              min={todayISO()}
              value={form.checkIn}
              onChange={(e) => setForm((f) => ({ ...f, checkIn: e.target.value, checkOut: f.checkOut && f.checkOut <= e.target.value ? '' : f.checkOut }))}
              className={inputCls} />
              
						</label>
						<label data-ev-id="ev_d733b9c794" className={labelCls}>
							Abreise
							<input data-ev-id="ev_aea47a351f" type="date" min={form.checkIn || todayISO()} value={form.checkOut} onChange={(e) => setForm((f) => ({ ...f, checkOut: e.target.value }))} className={inputCls} />
						</label>
						<label data-ev-id="ev_2df694f9a2" className={labelCls}>
							Erwachsene
							<input data-ev-id="ev_bc1077407c" type="number" min={1} max={20} value={form.guests} onChange={(e) => setForm((f) => ({ ...f, guests: e.target.value }))} className={inputCls} />
						</label>
						<label data-ev-id="ev_43f63a9f8f" className={labelCls}>
							Kinder
							<input data-ev-id="ev_0ff6c0d6b4" type="number" min={0} max={20} value={form.children} onChange={(e) => setForm((f) => ({ ...f, children: e.target.value }))} className={inputCls} />
						</label>
						<button data-ev-id="ev_37d207aba7" type="submit" className={`${btnAccent} w-full sm:col-span-2 lg:col-span-1`}>
							<Search className="h-4 w-4" aria-hidden="true" /> Suchen
						</button>
					</form>
				</div>
			</section>

			<main data-ev-id="ev_55d96e0347" className="mx-auto max-w-7xl px-5 py-8 lg:px-8">
        <TopPropertiesSlider key={kind} kind={kind} fallbackImage={c.hero} />
        <PortalBenefits />
				<div data-ev-id="ev_551ab2bb0e" className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter">
					<SlidersHorizontal className="mr-1 h-4 w-4 text-muted-foreground" aria-hidden="true" />
					<button data-ev-id="ev_e887235c3b" type="button" className={chip(filters.parking)} aria-pressed={filters.parking} onClick={() => toggle('parking')}>
						<Car className="h-4 w-4" aria-hidden="true" /> Parken
					</button>
					<button data-ev-id="ev_76cee37dff" type="button" className={chip(filters.wifi)} aria-pressed={filters.wifi} onClick={() => toggle('wifi')}>
						<Wifi className="h-4 w-4" aria-hidden="true" /> WLAN
					</button>
					<button data-ev-id="ev_587be3aade" type="button" className={chip(filters.meals)} aria-pressed={filters.meals} onClick={() => toggle('meals')}>
						<UtensilsCrossed className="h-4 w-4" aria-hidden="true" /> Verpflegung
					</button>
					<button data-ev-id="ev_001d9fdfa9" type="button" className={chip(filters.kids)} aria-pressed={filters.kids} onClick={() => toggle('kids')}>
						<Baby className="h-4 w-4" aria-hidden="true" /> Kinderfreundlich
					</button>
					<label data-ev-id="ev_077ccbdafe" className="ml-auto flex items-center gap-2 text-sm">
						<span data-ev-id="ev_c66421ae62" className="text-muted-foreground">max. €/Nacht</span>
						<input data-ev-id="ev_a9fac3a08a" type="number" min={0} value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} className="h-10 w-24 rounded-md border border-input bg-white px-2.5" aria-label="Höchstpreis pro Nacht" />
					</label>
					<select data-ev-id="ev_0335616f49" value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="h-10 rounded-md border border-input bg-white px-2.5 text-sm" aria-label="Sortierung">
						<option data-ev-id="ev_cbc3f36aff" value="name">Name A–Z</option>
						<option data-ev-id="ev_f83d0edee0" value="price_asc">Preis aufsteigend</option>
						<option data-ev-id="ev_1381ba2788" value="price_desc">Preis absteigend</option>
					</select>
				</div>

				<div data-ev-id="ev_6a217d6e42" className="mt-5 flex flex-wrap items-center justify-between gap-3">
					<p data-ev-id="ev_d2a39b905c" className="text-sm text-muted-foreground" aria-live="polite">
						{stay ?
            <>
								<strong data-ev-id="ev_3e64ce26bd" className="text-ink">{results.length}</strong> {results.length === 1 ? c.one : c.many} für {formatDate(stay.checkIn)} – {formatDate(stay.checkOut)} ·{' '}
								{partyLabel(toCount(stay.guests, 1), toCount(stay.children))}
							</> :

            <>
								<strong data-ev-id="ev_73b350d08a" className="text-ink">{results.length}</strong> {results.length === 1 ? c.one : c.many} · Zeitraum wählen für Live-Verfügbarkeit
							</>
            }
					</p>
					{stay &&
          <label data-ev-id="ev_6533f322be" className="flex items-center gap-2 text-sm">
							<input data-ev-id="ev_d472ca9535" type="checkbox" checked={onlyFree} onChange={(e) => setOnlyFree(e.target.checked)} className="h-4 w-4 accent-[var(--color-accent)]" />
							Nur freie {c.many}
						</label>
          }
				</div>
				<div data-ev-id="ev_e31b937a17" className="mt-3">
					<ErrorNote message={error} />
				</div>

				{loading ?
        <div data-ev-id="ev_deaaa71b62" className="flex justify-center p-16">
						<Spinner />
					</div> :
        list.length === 0 ?
        <p data-ev-id="ev_78e17d09bf" className={`${cardCls} mt-6 p-10 text-center text-muted-foreground`}>
						Noch keine {c.many} freigeschaltet.{' '}
						<Link data-ev-id="ev_14c1050b22" to={`/registrieren?typ=${kind === 'apartment' ? 'ferienwohnung' : 'hotel'}`} className="font-semibold text-primary hover:underline">
							{c.one} registrieren
						</Link>
					</p> :
        results.length === 0 ?
        <p data-ev-id="ev_117faba073" className={`${cardCls} mt-6 p-10 text-center text-muted-foreground`}>Kein passendes Angebot gefunden. Passen Sie Zeitraum oder Filter an.</p> :

        <ul data-ev-id="ev_99584ba1b7" className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
						{results.map(({ p, a, price }, i) => {
            const img = mediaUrl(p.showcase_image_path) ?? mediaUrl(p.cover_path) ?? images[i % images.length];
            const free = !stay || !a || a.available;
            const q = stay ? stayToQuery(stay) : '';
            const meals = mealOptions(p);
            return (
              <li data-ev-id="ev_90ba66ac8f" key={p.id} className={`${cardCls} flex flex-col overflow-hidden`}>
									<PortalTileImage cover={img} gallery={p.gallery_paths} captions={p.gallery_captions} rooms={p.rooms} name={p.name} />
									<div data-ev-id="ev_cd9ca4bd50" className="flex flex-1 flex-col gap-3 p-5">
										<div data-ev-id="ev_c9f1e91147" className="flex min-w-0 flex-col gap-2">
											<h2 data-ev-id="ev_c0c73616cb" className="font-heading text-lg font-semibold">
												<Link data-ev-id="ev_bd5e356d47" to={`${propertyPath(p.slug, kind)}${q ? `?${q}` : ''}`} className="hover:text-primary">
													{p.name}
												</Link>
											</h2>
											{p.address &&
                    <p data-ev-id="ev_2bdef575ef" className="flex items-center gap-1.5 text-sm text-muted-foreground">
													<MapPin className="h-4 w-4 shrink-0" aria-hidden="true" /> {p.address}
												</p>
                    }
											{(p.tagline || p.description) && <p data-ev-id="ev_02701ec81d" className="line-clamp-2 text-sm text-ink/80">{p.tagline || p.description}</p>}
											<ul data-ev-id="ev_25955776ae" className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs font-medium text-primary">
												{p.wifi_available &&
                      <li data-ev-id="ev_cd7aa402fd" className="flex items-center gap-1">
														<Wifi className="h-3.5 w-3.5" aria-hidden="true" /> WLAN
													</li>
                      }
												{p.has_parking &&
                      <li data-ev-id="ev_f8156fe841" className="flex items-center gap-1">
														<Car className="h-3.5 w-3.5" aria-hidden="true" /> Parken
													</li>
                      }
												{meals.length > 0 &&
                      <li data-ev-id="ev_e553098f3c" className="flex items-center gap-1">
														<UtensilsCrossed className="h-3.5 w-3.5" aria-hidden="true" /> {meals.map((m) => m.label).join(', ')}
													</li>
                      }
												{p.children_allowed &&
                      <li data-ev-id="ev_8026f7d102" className="flex items-center gap-1">
														<Baby className="h-3.5 w-3.5" aria-hidden="true" /> Kinder bis {p.children_max_age} J.
													</li>
                      }
											</ul>
										</div>
										<div data-ev-id="ev_0cfec97641" className="mt-auto flex flex-col gap-2 border-t border-border pt-3">
											{stay &&
                    <span data-ev-id="ev_1aaf3a395e"
                    className={`self-start rounded-md px-2 py-0.5 text-xs font-semibold ring-1 ${
                    checking ? 'bg-muted text-muted-foreground ring-border' : free ? 'bg-emerald-50 text-emerald-700 ring-emerald-200' : 'bg-red-50 text-red-700 ring-red-200'}`
                    }>
                      
													{checking ?
                      <span data-ev-id="ev_b37b42b77a" className="flex items-center gap-1">
															<Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" /> Prüfe …
														</span> :
                      free ?
                      a && a.free_rooms > 1 ? `${a.free_rooms} ${c.units} frei` : 'Verfügbar' :

                      reasonText(a?.reason)
                      }
												</span>
                    }
											<span data-ev-id="ev_f935744bce" className="text-sm text-muted-foreground">
												ab <strong data-ev-id="ev_7fb54d9531" className="font-heading text-2xl text-ink">{formatEuro(price)}</strong> / Nacht
											</span>
											{nights > 0 && free && <span data-ev-id="ev_d2a861ca60" className="text-xs text-muted-foreground">{formatEuro(price * nights)} für {nights} {nights === 1 ? 'Nacht' : 'Nächte'}</span>}
											<Link data-ev-id="ev_f578f1d8ff"
                    to={free && stay ? `${propertyPath(p.slug, kind)}/buchen?${q}` : `${propertyPath(p.slug, kind)}${q ? `?${q}` : ''}`}
                    className={`${btnAccent} mt-1 w-full`}>
                      
												{free && stay ? 'Jetzt buchen' : 'Ansehen'} <ArrowRight className="h-4 w-4" aria-hidden="true" />
											</Link>
										</div>
									</div>
								</li>);

          })}
					</ul>
        }
        <PortalNotes />
			</main>
		</div>);

}