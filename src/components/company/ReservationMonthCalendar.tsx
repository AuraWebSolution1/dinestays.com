import { useEffect, useMemo, useState } from 'react';
import { Ban, CalendarDays, CheckCircle2, ChevronLeft, ChevronRight, Globe } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/helpers';
import { supabase } from '@/integrations/supabase/client';
import { ErrorNote } from '@/components/ui-bits';
import { btnSecondary, cardCls } from '@/lib/ui';
import { isClosedDay, isoDate, peakSeats, seatLevel, type SeatLevel } from '@/lib/restaurant';

type Property = Tables<'properties'>;
type Row = Pick<Tables<'table_reservations'>, 'reservation_date' | 'start_time' | 'party_size' | 'status'>;

const pad = (n: number) => String(n).padStart(2, '0');
const CELL: Record<SeatLevel | 'closed', string> = {
  low: 'bg-emerald-50 hover:bg-emerald-100 text-emerald-950',
  mid: 'bg-amber-50 hover:bg-amber-100 text-amber-950',
  full: 'bg-red-50 hover:bg-red-100 text-red-950',
  closed: 'bg-muted hover:bg-muted/70 text-muted-foreground'
};
const DOT: Record<SeatLevel | 'closed', string> = { low: 'bg-emerald-500', mid: 'bg-amber-400', full: 'bg-red-500', closed: 'bg-muted-foreground/40' };
const LEGEND: [SeatLevel | 'closed', string][] = [
['low', 'Viele Plätze frei'],
['mid', 'Wenige Plätze frei'],
['full', 'Ausgebucht'],
['closed', 'Geschlossen / gesperrt']];


/** Month overview of the online reservation calendar for the Gasthaus owner. */
export function ReservationMonthCalendar({
  property,
  date,
  onPick,
  version,
  onSaved






}: {property: Property;date: string;onPick: (iso: string) => void;version: number;onSaved: (p: Property) => void;}) {
  const today = isoDate();
  const [month, setMonth] = useState(() => date.slice(0, 7));
  const [rows, setRows] = useState<Row[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (date.slice(0, 7) !== month) setMonth(date.slice(0, 7));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date]);

  const grid = useMemo(() => {
    const [y, m] = month.split('-').map(Number);
    const first = new Date(y, m - 1, 1);
    const count = new Date(y, m, 0).getDate();
    const cells: (string | null)[] = Array.from({ length: (first.getDay() + 6) % 7 }, () => null);
    for (let d = 1; d <= count; d++) cells.push(`${month}-${pad(d)}`);
    return { cells, start: `${month}-01`, end: `${month}-${pad(count)}`, label: first.toLocaleDateString('de-DE', { month: 'long', year: 'numeric' }) };
  }, [month]);

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    supabase.
    from('table_reservations').
    select('reservation_date, start_time, party_size, status').
    eq('property_id', property.id).
    gte('reservation_date', grid.start).
    lte('reservation_date', grid.end).
    in('status', ['confirmed', 'completed']).
    limit(5000).
    then(({ data, error: err }) => {
      if (!active) return;
      if (err) setError(err.message);
      setRows(data ?? []);
    });
    return () => {
      active = false;
    };
  }, [property.id, grid.start, grid.end, version]);

  const byDay = useMemo(() => {
    const map = new Map<string, Row[]>();
    for (const r of rows) {
      if (!map.has(r.reservation_date)) map.set(r.reservation_date, []);
      map.get(r.reservation_date)!.push(r);
    }
    return map;
  }, [rows]);

  const seats = property.reservation_seats;
  const dur = property.reservation_duration_minutes;
  const blocked = (property.reservation_closed_dates ?? []).includes(date);
  const noHours = !blocked && isClosedDay({ ...property, reservation_closed_dates: [] }, date);

  async function update(patch: Partial<Property>) {
    if (!supabase) return;
    setBusy(true);
    setError(null);
    const { data, error: err } = await supabase.from('properties').update(patch).eq('id', property.id).select('*').single();
    setBusy(false);
    if (err) return setError(err.message);
    if (data) onSaved(data);
  }

  function toggleBlocked() {
    const list = property.reservation_closed_dates ?? [];
    void update({ reservation_closed_dates: blocked ? list.filter((d) => d !== date) : [...list, date].sort() });
  }

  const shift = (n: number) => {
    const [y, m] = month.split('-').map(Number);
    const d = new Date(y, m - 1 + n, 1);
    setMonth(`${d.getFullYear()}-${pad(d.getMonth() + 1)}`);
  };

  return (
    <section data-ev-id="ev_bc81609d97" className={`${cardCls} p-5`} aria-labelledby="admin-cal-title">
			<div data-ev-id="ev_7c8d29337c" className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
				<div data-ev-id="ev_11fe55bb6e">
					<h2 data-ev-id="ev_9437ebcbdb" id="admin-cal-title" className="flex items-center gap-2 font-heading text-lg font-semibold">
						<CalendarDays className="h-5 w-5 text-primary" aria-hidden="true" /> Online-Reservierungskalender
					</h2>
					<p data-ev-id="ev_b4513aed90" className="mt-0.5 text-sm text-muted-foreground">Freie Plätze zur Spitzenzeit je Tag. Klick auf einen Tag öffnet die Tagesansicht.</p>
				</div>
				<button data-ev-id="ev_dbc98119d5"
        type="button"
        disabled={busy}
        onClick={() => update({ reservation_enabled: !property.reservation_enabled })}
        className={`inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm font-semibold ring-1 ring-inset transition ${
        property.reservation_enabled ? 'bg-emerald-50 text-emerald-800 ring-emerald-300 hover:bg-emerald-100' : 'bg-red-50 text-red-700 ring-red-300 hover:bg-red-100'}`
        }
        aria-pressed={property.reservation_enabled}>
          
					<Globe className="h-4 w-4" aria-hidden="true" />
					{property.reservation_enabled ? 'Online-Reservierung aktiv' : 'Online-Reservierung pausiert'}
				</button>
			</div>

			<div data-ev-id="ev_2c91492425" className="mt-4 flex items-center justify-between">
				<button data-ev-id="ev_b49f396832" type="button" onClick={() => shift(-1)} aria-label="Vorheriger Monat" className="flex h-10 w-10 items-center justify-center rounded-md border border-border hover:bg-muted">
					<ChevronLeft className="h-5 w-5" aria-hidden="true" />
				</button>
				<p data-ev-id="ev_6e77094328" className="font-heading font-semibold capitalize" aria-live="polite">{grid.label}</p>
				<button data-ev-id="ev_f41a3a915d" type="button" onClick={() => shift(1)} aria-label="Nächster Monat" className="flex h-10 w-10 items-center justify-center rounded-md border border-border hover:bg-muted">
					<ChevronRight className="h-5 w-5" aria-hidden="true" />
				</button>
			</div>

			<div data-ev-id="ev_bc5416117c" className="mt-3 grid grid-cols-7 gap-1.5">
				{['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map((w) =>
        <span data-ev-id="ev_905ae821e5" key={w} className="pb-1 text-center text-xs font-semibold text-muted-foreground uppercase">{w}</span>
        )}
				{grid.cells.map((iso, i) => {
          if (!iso) return <span data-ev-id="ev_5ef5fe660e" key={`e${i}`} />;
          const list = byDay.get(iso) ?? [];
          const closed = isClosedDay(property, iso);
          const free = Math.max(0, seats - peakSeats(list, dur));
          const level: SeatLevel | 'closed' = closed ? 'closed' : seatLevel(free, seats);
          const guests = list.reduce((s, r) => s + r.party_size, 0);
          const selected = iso === date;
          return (
            <button data-ev-id="ev_f4dafed50c"
            key={iso}
            type="button"
            onClick={() => onPick(iso)}
            aria-pressed={selected}
            aria-label={`${new Date(`${iso}T12:00:00`).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })}: ${closed ? 'geschlossen' : `${free} von ${seats} Plätzen frei`}, ${list.length} Reservierungen`}
            className={`flex min-h-16 flex-col items-start gap-0.5 rounded-md p-1.5 text-left transition sm:min-h-20 sm:p-2 ${CELL[level]} ${iso < today ? 'opacity-60' : ''} ${
            selected ? 'ring-2 ring-primary ring-offset-2 ring-offset-background' : ''}`
            }>
              
							<span data-ev-id="ev_5ed3e3573a" className="flex w-full items-center justify-between">
								<span data-ev-id="ev_64b2a63abd" className={`text-sm font-bold tabular-nums ${iso === today ? 'underline underline-offset-4' : ''}`}>{Number(iso.slice(8))}</span>
								<span data-ev-id="ev_bf16227294" className={`h-2.5 w-2.5 rounded-full ${DOT[level]}`} aria-hidden="true" />
							</span>
							{closed ?
              <span data-ev-id="ev_f8838f741f" className="text-[11px] leading-tight">zu</span> :

              <span data-ev-id="ev_22221371f9" className="text-[11px] leading-tight font-medium tabular-nums">{free}/{seats} frei</span>
              }
							{list.length > 0 &&
              <span data-ev-id="ev_f2455fe682" className="hidden text-[11px] leading-tight text-ink/70 sm:block">
									{list.length} Res. · {guests} P.
								</span>
              }
						</button>);

        })}
			</div>

			<ul data-ev-id="ev_f55ad27e1b" className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted-foreground">
				{LEGEND.map(([l, label]) =>
        <li data-ev-id="ev_072f6ef5d2" key={l} className="flex items-center gap-1.5">
						<span data-ev-id="ev_fc7dcb0dcb" className={`h-2.5 w-2.5 rounded-full ${DOT[l]}`} aria-hidden="true" /> {label}
					</li>
        )}
			</ul>

			<div data-ev-id="ev_6580701e34" className="mt-4 flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
				<p data-ev-id="ev_9567a3cee0" className="text-sm">
					<span data-ev-id="ev_9b936f9b40" className="font-semibold">{new Date(`${date}T12:00:00`).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })}:</span>{' '}
					{noHours ? 'laut Öffnungszeiten geschlossen' : blocked ? 'für Online-Reservierungen gesperrt' : 'online reservierbar'}
				</p>
				{!noHours &&
        <button data-ev-id="ev_a376783c0a" type="button" disabled={busy} onClick={toggleBlocked} className={btnSecondary}>
						{blocked ? <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> : <Ban className="h-4 w-4" aria-hidden="true" />}
						{blocked ? 'Tag wieder freigeben' : 'Tag online sperren'}
					</button>
        }
			</div>
			<ErrorNote message={error} />
		</section>);

}