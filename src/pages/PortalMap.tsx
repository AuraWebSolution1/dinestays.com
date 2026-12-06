import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { ArrowRight, BedDouble, Coffee, Home, LocateFixed, MapPin, Search, UtensilsCrossed, X } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/helpers';
import { supabase } from '@/integrations/supabase/client';
import { PublicHeader } from '@/components/PublicHeader';
import { PortalTypeTabs } from '@/components/PortalTypeTabs';
import { LeafletMap, type MapMarker } from '@/components/LeafletMap';
import { ErrorNote, Spinner } from '@/components/ui-bits';
import { useDocumentTitle } from '@/hooks/use-document-title';
import { propertyPath } from '@/lib/booking';
import { distanceKm, formatDistance } from '@/lib/places';
import { mediaUrl } from '@/lib/media';
import { formatEuro } from '@/lib/format';
import { btnAccent, btnSecondary, cardCls, inputCls, labelCls } from '@/lib/ui';
import heroFallback from '@/assets/generated/restaurant-hero.webp';

type Row = Pick<Tables<'properties'>, 'id' | 'name' | 'slug' | 'address' | 'tagline' | 'business_type' | 'latitude' | 'longitude' | 'price_per_night' | 'cover_path' | 'showcase_image_path' | 'reservation_enabled'>;
type Kind = 'hotel' | 'apartment' | 'restaurant' | 'cafe';

const KINDS: {id: Kind;label: string;color: string;icon: typeof BedDouble;}[] = [
{ id: 'hotel', label: 'Hotels', color: '#1d4ed8', icon: BedDouble },
{ id: 'apartment', label: 'Ferienwohnungen', color: '#0f766e', icon: Home },
{ id: 'restaurant', label: 'Gasthäuser', color: '#b45309', icon: UtensilsCrossed },
{ id: 'cafe', label: 'Cafés', color: '#9d174d', icon: Coffee }];

const kindOf = (t: string | null): Kind => t === 'restaurant' || t === 'apartment' || t === 'cafe' ? t : 'hotel';
const RADII = [10, 25, 50, 100, 0];
// Fallback map centre: Germany / Alpine region
const CENTER: [number, number] = [48.5, 10.5];

/** Booking portal: full-width map with GPS search across hotels, holiday flats and inns. */
export default function PortalMap() {
  useDocumentTitle('Karte – Hotels, Ferienwohnungen, Gasthäuser & Cafés');
  const [list, setList] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [kinds, setKinds] = useState<Kind[]>(['hotel', 'apartment', 'restaurant', 'cafe']);
  const [query, setQuery] = useState('');
  const [me, setMe] = useState<{lat: number;lng: number;} | null>(null);
  const [locating, setLocating] = useState(false);
  const [radius, setRadius] = useState(25);
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    supabase.
    from('properties').
    select('id, name, slug, address, tagline, business_type, latitude, longitude, price_per_night, cover_path, showcase_image_path, reservation_enabled').
    eq('verification_status', 'approved').
    not('latitude', 'is', null).
    not('longitude', 'is', null).
    order('name').
    then(({ data, error: err }) => {
      if (err) setError(err.message);
      setList(data ?? []);
      setLoading(false);
    });
  }, []);

  function locate() {
    if (!('geolocation' in navigator)) return setError('Ihr Browser unterstützt keine Standortbestimmung.');
    setError(null);
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setMe({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLocating(false);
      },
      (err) => {
        setLocating(false);
        setError(err.code === err.PERMISSION_DENIED ? 'Standortfreigabe abgelehnt. Bitte erlauben Sie den Zugriff in Ihrem Browser oder suchen Sie nach Ort/Name.' : 'Ihr Standort konnte nicht ermittelt werden.');
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  }

  const rows = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return list.
    filter((p) => kinds.includes(kindOf(p.business_type))).
    filter((p) => !needle || `${p.name} ${p.address ?? ''} ${p.tagline ?? ''}`.toLowerCase().includes(needle)).
    map((p) => ({ p, km: me ? distanceKm(me.lat, me.lng, Number(p.latitude), Number(p.longitude)) : null })).
    filter((r) => !me || !radius || (r.km ?? 0) <= radius).
    sort((a, b) => a.km != null && b.km != null ? a.km - b.km : a.p.name.localeCompare(b.p.name, 'de'));
  }, [list, kinds, query, me, radius]);

  const markers: MapMarker[] = useMemo(() => [
  ...(me ? [{ id: 'me', lat: me.lat, lng: me.lng, color: '#dc2626', label: 'Ihr Standort', main: true }] : []),
  ...rows.map(({ p, km }) => {
    const k = KINDS.find((x) => x.id === kindOf(p.business_type))!;
    return { id: p.id, lat: Number(p.latitude), lng: Number(p.longitude), color: k.color, label: `${p.name}${km != null ? ` · ${formatDistance(km)}` : ''}` };
  })],
  [rows, me]);

  const toggleKind = (k: Kind) => setKinds((l) => l.includes(k) ? l.length > 1 ? l.filter((x) => x !== k) : l : [...l, k]);

  return (
    <div data-ev-id="ev_pm_root" className="min-h-screen bg-muted font-sans text-ink antialiased">
      <PublicHeader />
      <section data-ev-id="ev_pm_head" className="bg-ink text-white">
        <div data-ev-id="ev_pm_head_in" className="mx-auto flex max-w-7xl flex-col gap-5 px-5 py-8 lg:px-8">
          <PortalTypeTabs active="map" />
          <div data-ev-id="ev_pm_head_txt">
            <h1 data-ev-id="ev_pm_h1" className="font-heading text-3xl font-bold text-balance sm:text-4xl">Unterkünfte & Gasthäuser auf der Karte</h1>
            <p data-ev-id="ev_pm_sub" className="mt-2 max-w-2xl text-white/80 text-pretty">Finden Sie per GPS Hotels, Ferienwohnungen und Wirtschaften in Ihrer Nähe – oder suchen Sie nach Ort und Name.</p>
          </div>
          <div data-ev-id="ev_pm_filters" className="grid gap-3 rounded-xl bg-white p-4 text-ink lg:grid-cols-[1fr_auto_auto] lg:items-end">
            <label data-ev-id="ev_pm_q_l" className={labelCls}>
              Ort oder Name
              <span data-ev-id="ev_pm_q_w" className="relative block">
                <Search className="pointer-events-none absolute left-3 top-1/2 mt-[3px] h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                <input data-ev-id="ev_pm_q" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="z. B. Garmisch, Seehotel …" className={`${inputCls} pl-9`} />
              </span>
            </label>
            <div data-ev-id="ev_pm_gps" className="flex flex-wrap items-end gap-2">
              {me &&
              <label data-ev-id="ev_pm_r_l" className={labelCls}>
                  Umkreis
                  <select data-ev-id="ev_pm_r" value={radius} onChange={(e) => setRadius(Number(e.target.value))} className={inputCls}>
                    {RADII.map((r) => <option data-ev-id="ev_pm_r_o" key={r} value={r}>{r ? `${r} km` : 'Alle'}</option>)}
                  </select>
                </label>
              }
              <button data-ev-id="ev_pm_locate" type="button" onClick={locate} disabled={locating} className={btnAccent}>
                {locating ? <Spinner className="h-4 w-4 border-2" /> : <LocateFixed className="h-4 w-4" aria-hidden="true" />} {me ? 'Standort aktualisieren' : 'In meiner Nähe'}
              </button>
              {me &&
              <button data-ev-id="ev_pm_clear" type="button" onClick={() => setMe(null)} className={btnSecondary} aria-label="Standortsuche beenden">
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              }
            </div>
            <fieldset data-ev-id="ev_pm_kinds" className="flex flex-wrap gap-2">
              <legend data-ev-id="ev_pm_kinds_l" className="sr-only">Art der Unterkunft</legend>
              {KINDS.map((k) => {
                const on = kinds.includes(k.id);
                return (
                  <button data-ev-id="ev_pm_kind" key={k.id} type="button" aria-pressed={on} onClick={() => toggleKind(k.id)} className={`inline-flex min-h-11 items-center gap-2 rounded-md border px-3 text-sm font-semibold transition ${on ? 'border-transparent text-white' : 'border-border bg-white text-ink/70 hover:bg-muted'}`} style={on ? { background: k.color } : undefined}>
                    <k.icon className="h-4 w-4" aria-hidden="true" /> {k.label}
                  </button>);

              })}
            </fieldset>
          </div>
        </div>
      </section>

      <main data-ev-id="ev_pm_main" id="main-content" className="flex flex-col gap-6 pb-10">
        <div data-ev-id="ev_pm_map" className="w-full">
          <LeafletMap center={CENTER} markers={markers} activeId={active} onMarkerClick={(id) => id !== 'me' && setActive(id)} className="h-[55vh] min-h-[360px] rounded-none border-x-0 lg:h-[65vh]" label="Karte mit Hotels, Ferienwohnungen und Gasthäusern" />
        </div>

        <div data-ev-id="ev_pm_list_wrap" className="mx-auto w-full max-w-7xl px-5 lg:px-8">
          <ErrorNote message={error} />
          <div data-ev-id="ev_pm_legend" className="my-4 flex flex-wrap items-center justify-between gap-3">
            <p data-ev-id="ev_pm_count" className="text-sm font-semibold" aria-live="polite">
              {loading ? 'Lädt …' : `${rows.length} Treffer${me && radius ? ` im Umkreis von ${radius} km` : ''}`}
            </p>
            <ul data-ev-id="ev_pm_legend_l" className="flex flex-wrap gap-4 text-sm text-muted-foreground" aria-label="Legende">
              {KINDS.map((k) => <li data-ev-id="ev_pm_legend_i" key={k.id} className="flex items-center gap-1.5"><span data-ev-id="ev_pm_dot" className="h-3 w-3 rounded-full" style={{ background: k.color }} aria-hidden="true" />{k.label}</li>)}
              {me && <li data-ev-id="ev_pm_legend_me" className="flex items-center gap-1.5"><span data-ev-id="ev_pm_dot_me" className="h-3 w-3 rounded-full bg-red-600" aria-hidden="true" />Ihr Standort</li>}
            </ul>
          </div>

          {loading ?
          <div data-ev-id="ev_pm_load" className="flex justify-center py-10"><Spinner /></div> :
          rows.length === 0 ?
          <p data-ev-id="ev_pm_empty" className={`${cardCls} p-8 text-center text-muted-foreground`}>Keine Treffer. Vergrößern Sie den Umkreis oder ändern Sie die Suche.</p> :

          <ul data-ev-id="ev_pm_list" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {rows.map(({ p, km }) => {
              const k = KINDS.find((x) => x.id === kindOf(p.business_type))!;
              const href = propertyPath(p.slug, p.business_type);
              const img = mediaUrl(p.showcase_image_path) ?? mediaUrl(p.cover_path) ?? heroFallback;
              return (
                <li data-ev-id="ev_pm_item" key={p.id} onMouseEnter={() => setActive(p.id)} onFocus={() => setActive(p.id)} className={`${cardCls} flex overflow-hidden transition ${active === p.id ? 'ring-2 ring-primary' : ''}`}>
                    <img data-ev-id="ev_pm_img" src={img} alt="" loading="lazy" className="w-28 shrink-0 object-cover sm:w-32" />
                    <div data-ev-id="ev_pm_body" className="flex min-w-0 flex-1 flex-col gap-1.5 p-4">
                      <span data-ev-id="ev_pm_kind_b" className="inline-flex items-center gap-1 text-xs font-semibold" style={{ color: k.color }}>
                        <k.icon className="h-3.5 w-3.5" aria-hidden="true" /> {k.label}
                        {km != null && <span data-ev-id="ev_pm_km" className="ml-1 text-ink/70">· {formatDistance(km)}</span>}
                      </span>
                      <h2 data-ev-id="ev_pm_name" className="truncate font-heading font-semibold">
                        <Link data-ev-id="ev_pm_link" to={href} className="hover:text-primary">{p.name}</Link>
                      </h2>
                      {p.address && <p data-ev-id="ev_pm_addr" className="flex items-start gap-1 text-xs text-muted-foreground"><MapPin className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" /><span data-ev-id="ev_pm_addr_t" className="line-clamp-2">{p.address}</span></p>}
                      <div data-ev-id="ev_pm_foot" className="mt-auto flex items-center justify-between gap-2 pt-1">
                        <span data-ev-id="ev_pm_price" className="text-sm">
                          {k.id !== 'restaurant' && k.id !== 'cafe' && Number(p.price_per_night) > 0 ? <>ab <strong data-ev-id="ev_pm_price_v">{formatEuro(p.price_per_night)}</strong></> : (k.id === 'restaurant' || k.id === 'cafe') && p.reservation_enabled ? 'Tisch online reservierbar' : ''}
                        </span>
                        <Link data-ev-id="ev_pm_go" to={href} className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-primary hover:underline" aria-label={`${p.name} ansehen`}>
                          Ansehen <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </Link>
                      </div>
                    </div>
                  </li>);

            })}
            </ul>
          }
        </div>
      </main>
    </div>);

}
