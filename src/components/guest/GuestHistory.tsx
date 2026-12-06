import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { BedDouble, CalendarClock, Coffee, History, Home, Moon, RotateCcw, UtensilsCrossed, type LucideIcon } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/helpers';
import { supabase } from '@/integrations/supabase/client';
import { mediaUrl } from '@/lib/media';
import { propertyPath } from '@/lib/property-paths';
import { BOOKING_STATUS, formatDate, formatEuro, nightsBetween, todayISO } from '@/lib/format';
import { RES_STATUS } from '@/lib/restaurant';
import { partyLabel } from '@/lib/party';
import { ErrorNote, Spinner } from '@/components/ui-bits';
import { btnPrimary, btnSecondary, cardCls } from '@/lib/ui';

type PropRef = {name: string;slug: string;business_type?: string | null;cover_path?: string | null;address?: string | null;} | null;
export type HistoryBooking = Tables<'bookings'> & {properties: PropRef;};
type Reservation = Tables<'table_reservations'> & {properties: PropRef;};
type Kind = 'hotel' | 'apartment' | 'restaurant' | 'cafe';
type Filter = 'all' | Kind;

const KIND: Record<Kind, {label: string;icon: LucideIcon;again: string;}> = {
  hotel: { label: 'Hotel', icon: BedDouble, again: 'Erneut buchen' },
  apartment: { label: 'Ferienwohnung', icon: Home, again: 'Erneut buchen' },
  restaurant: { label: 'Gasthaus', icon: UtensilsCrossed, again: 'Wieder reservieren' },
  cafe: { label: 'Café', icon: Coffee, again: 'Wieder reservieren' }
};

const FILTERS: {id: Filter;label: string;}[] = [
{ id: 'all', label: 'Alle' },
{ id: 'hotel', label: 'Hotels' },
{ id: 'apartment', label: 'Ferienwohnungen' },
{ id: 'restaurant', label: 'Gasthäuser' },
{ id: 'cafe', label: 'Cafés' }];


interface Entry {
  id: string;
  kind: Kind;
  date: string;
  name: string;
  href: string | null;
  image: string | null;
  when: string;
  detail: string;
  status: {label: string;className: string;};
  upcoming: boolean;
  cancelled: boolean;
  amount: string | null;
  nights: number;
}

const PAGE = 12;

/** Guest area: timeline of all bookings and table reservations across hotels, holiday flats and inns. */
export function GuestHistory({ bookings }: {bookings: HistoryBooking[];}) {
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>('all');
  const [limit, setLimit] = useState(PAGE);

  useEffect(() => {
    if (!supabase) return;
    supabase.
    from('table_reservations').
    select('*, properties(name, slug, business_type, cover_path, address)').
    order('reservation_date', { ascending: false }).
    then(({ data, error: err }) => {
      if (err) setError(err.message);
      setReservations((data ?? []) as Reservation[]);
      setLoading(false);
    });
  }, []);

  const entries = useMemo<Entry[]>(() => {
    const today = todayISO();
    const stays: Entry[] = bookings.map((b) => {
      const kind: Kind = b.properties?.business_type === 'apartment' ? 'apartment' : 'hotel';
      const nights = nightsBetween(b.check_in, b.check_out);
      return {
        id: `b-${b.id}`,
        kind,
        date: b.check_in,
        name: b.properties?.name ?? KIND[kind].label,
        href: b.properties ? propertyPath(b.properties.slug, b.properties.business_type) : null,
        image: mediaUrl(b.properties?.cover_path),
        when: `${formatDate(b.check_in)} – ${formatDate(b.check_out)}`,
        detail: `${nights} ${nights === 1 ? 'Nacht' : 'Nächte'} · ${partyLabel(b.guests, b.children)}`,
        status: BOOKING_STATUS[b.status] ?? BOOKING_STATUS.pending,
        upcoming: b.status !== 'cancelled' && b.check_in >= today,
        cancelled: b.status === 'cancelled',
        amount: formatEuro(b.total_price),
        nights: b.status === 'cancelled' ? 0 : nights
      };
    });
    const tables: Entry[] = reservations.map((r) => ({
      id: `r-${r.id}`,
      kind: r.properties?.business_type === 'cafe' ? 'cafe' : 'restaurant',
      date: r.reservation_date,
      name: r.properties?.name ?? 'Gasthaus',
      href: r.properties ? propertyPath(r.properties.slug, r.properties.business_type ?? 'restaurant') : null,
      image: mediaUrl(r.properties?.cover_path),
      when: `${formatDate(r.reservation_date)}, ${r.start_time.slice(0, 5)} Uhr`,
      detail: `Tisch für ${r.party_size} ${r.party_size === 1 ? 'Person' : 'Personen'}`,
      status: RES_STATUS[r.status] ?? RES_STATUS.confirmed,
      upcoming: r.status === 'confirmed' && r.reservation_date >= today,
      cancelled: r.status === 'cancelled',
      amount: null,
      nights: 0
    }));
    return [...stays, ...tables].sort((a, b) => b.date.localeCompare(a.date));
  }, [bookings, reservations]);

  const counts = useMemo(() => {
    const c: Record<Filter, number> = { all: entries.length, hotel: 0, apartment: 0, restaurant: 0, cafe: 0 };
    entries.forEach((e) => c[e.kind]++);
    return c;
  }, [entries]);

  const stats = useMemo(() => {
    const done = entries.filter((e) => !e.cancelled);
    return {
      stays: done.filter((e) => e.kind === 'hotel' || e.kind === 'apartment').length,
      nights: done.reduce((s, e) => s + e.nights, 0),
      visits: done.filter((e) => e.kind === 'restaurant' || e.kind === 'cafe').length,
      places: new Set(done.map((e) => e.name)).size
    };
  }, [entries]);

  const visible = filter === 'all' ? entries : entries.filter((e) => e.kind === filter);
  const shown = visible.slice(0, limit);
  const years = useMemo(() => {
    const map = new Map<string, Entry[]>();
    shown.forEach((e) => {
      const y = e.date.slice(0, 4);
      map.set(y, [...(map.get(y) ?? []), e]);
    });
    return [...map.entries()];
  }, [shown]);

  if (loading) return <div data-ev-id="ev_gh_loading" className="flex justify-center p-10"><Spinner /></div>;

  if (!entries.length) {
    return (
      <div data-ev-id="ev_gh_empty" className={`${cardCls} flex flex-col items-center gap-4 p-10 text-center`}>
        <span data-ev-id="ev_gh_empty_icon" className="grid h-12 w-12 place-items-center rounded-full bg-secondary text-primary">
          <History className="h-6 w-6" aria-hidden="true" />
        </span>
        <ErrorNote message={error} />
        <p data-ev-id="ev_gh_empty_text" className="max-w-md text-pretty text-muted-foreground">
          Ihr Verlauf ist noch leer. Sobald Sie ein Hotel, eine Ferienwohnung oder einen Tisch im Gasthaus buchen, erscheint es hier.
        </p>
        <Link data-ev-id="ev_gh_empty_cta" to="/hotels" className={btnPrimary}>Unterkünfte entdecken</Link>
      </div>);

  }

  const stat = (label: string, value: number, Icon: LucideIcon) =>
  <li data-ev-id="ev_gh_stat" className={`${cardCls} flex items-center gap-3 p-4`}>
      <span data-ev-id="ev_gh_stat_icon" className="grid h-10 w-10 shrink-0 place-items-center rounded-md bg-secondary text-primary">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>
      <span data-ev-id="ev_gh_stat_text" className="flex flex-col">
        <span data-ev-id="ev_gh_stat_val" className="font-heading text-xl font-bold leading-none text-ink">{value}</span>
        <span data-ev-id="ev_gh_stat_label" className="mt-1 text-xs text-muted-foreground">{label}</span>
      </span>
    </li>;


  return (
    <div data-ev-id="ev_gh_root" className="flex flex-col gap-6">
      <ErrorNote message={error} />
      <ul data-ev-id="ev_gh_stats" className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Ihre Reisebilanz">
        {stat('Aufenthalte', stats.stays, BedDouble)}
        {stat('Nächte', stats.nights, Moon)}
        {stat('Gasthausbesuche', stats.visits, UtensilsCrossed)}
        {stat('Verschiedene Gastgeber', stats.places, Home)}
      </ul>

      <div data-ev-id="ev_gh_filters" className="flex flex-wrap gap-2" role="group" aria-label="Verlauf filtern">
        {FILTERS.map((f) =>
        <button data-ev-id="ev_gh_filter"
        key={f.id}
        type="button"
        aria-pressed={filter === f.id}
        onClick={() => {
          setFilter(f.id);
          setLimit(PAGE);
        }}
        className={`inline-flex min-h-10 items-center gap-2 rounded-md border px-3 text-sm font-medium transition ${filter === f.id ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-white hover:bg-muted'}`}>
            {f.label}
            <span data-ev-id="ev_gh_filter_n" className={`rounded px-1.5 text-xs ${filter === f.id ? 'bg-white/20' : 'bg-muted text-muted-foreground'}`}>{counts[f.id]}</span>
          </button>
        )}
      </div>

      {visible.length === 0 ?
      <p data-ev-id="ev_gh_none" className={`${cardCls} p-6 text-sm text-muted-foreground`}>In dieser Kategorie gibt es noch keine Einträge.</p> :

      years.map(([year, list]) =>
      <section data-ev-id="ev_gh_year" key={year} aria-labelledby={`gh-year-${year}`} className="flex flex-col gap-3">
            <h2 data-ev-id="ev_gh_year_title" id={`gh-year-${year}`} className="font-heading text-xl font-semibold text-ink">{year}</h2>
            <ol data-ev-id="ev_gh_list" className="relative flex flex-col gap-4 border-l-2 border-border pl-6">
              {list.map((e) => {
            const K = KIND[e.kind];
            const Icon = K.icon;
            return (
              <li data-ev-id="ev_gh_item" key={e.id} className="relative">
                    <span data-ev-id="ev_gh_dot" className={`absolute -left-[33px] top-6 h-4 w-4 rounded-full border-2 border-white ${e.upcoming ? 'bg-accent' : e.cancelled ? 'bg-muted-foreground/40' : 'bg-primary'}`} aria-hidden="true" />
                    <article data-ev-id="ev_gh_card" className={`${cardCls} flex flex-col gap-4 p-4 sm:flex-row sm:items-center ${e.cancelled ? 'opacity-75' : ''}`}>
                      <span data-ev-id="ev_gh_thumb" className="grid h-20 w-full shrink-0 place-items-center overflow-hidden rounded-md bg-secondary text-primary sm:w-28">
                        {e.image ?
                    <img data-ev-id="ev_gh_img" src={e.image} alt="" loading="lazy" className="h-full w-full object-cover" /> :
                    <Icon className="h-7 w-7" aria-hidden="true" />
                    }
                      </span>
                      <div data-ev-id="ev_gh_main" className="min-w-0 flex-1">
                        <p data-ev-id="ev_gh_kind" className="flex flex-wrap items-center gap-2 text-xs font-medium text-muted-foreground">
                          <Icon className="h-3.5 w-3.5" aria-hidden="true" /> {K.label}
                          {e.upcoming && <span data-ev-id="ev_gh_upcoming" className="rounded bg-accent/15 px-1.5 py-0.5 font-semibold text-ink">Bevorstehend</span>}
                        </p>
                        {e.href ?
                    <Link data-ev-id="ev_gh_name" to={e.href} className="mt-0.5 block truncate font-heading text-lg font-semibold text-ink hover:text-primary">{e.name}</Link> :
                    <p data-ev-id="ev_gh_name_plain" className="mt-0.5 truncate font-heading text-lg font-semibold text-ink">{e.name}</p>
                    }
                        <p data-ev-id="ev_gh_when" className="mt-1 flex flex-wrap items-center gap-x-2 text-sm text-ink/85">
                          <CalendarClock className="h-4 w-4 text-muted-foreground" aria-hidden="true" /> {e.when}
                          <span data-ev-id="ev_gh_detail" className="text-muted-foreground">· {e.detail}</span>
                        </p>
                      </div>
                      <div data-ev-id="ev_gh_side" className="flex flex-wrap items-center gap-3 sm:flex-col sm:items-end">
                        <span data-ev-id="ev_gh_status" className={`inline-flex items-center rounded px-2 py-0.5 text-xs font-semibold ring-1 ring-inset ${e.status.className}`}>{e.status.label}</span>
                        {e.amount && <span data-ev-id="ev_gh_amount" className="font-heading font-bold text-ink">{e.amount}</span>}
                        {e.href && !e.upcoming &&
                    <Link data-ev-id="ev_gh_again" to={e.href} className={`${btnSecondary} min-h-9 px-3 text-sm`} aria-label={`${K.again}: ${e.name}`}>
                            <RotateCcw className="h-4 w-4" aria-hidden="true" /> {K.again}
                          </Link>
                    }
                      </div>
                    </article>
                  </li>);

          })}
            </ol>
          </section>
      )
      }

      {visible.length > limit &&
      <button data-ev-id="ev_gh_more" type="button" onClick={() => setLimit((l) => l + PAGE)} className={`${btnSecondary} self-center`}>
          Ältere Einträge anzeigen ({visible.length - limit})
        </button>
      }
    </div>);

}
