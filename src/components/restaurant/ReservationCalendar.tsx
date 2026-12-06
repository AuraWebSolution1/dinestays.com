import { useEffect, useMemo, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/helpers';
import { cardCls, inputCls } from '@/lib/ui';
import { addDays, callReservations, isoDate, type DayInfo } from '@/lib/restaurant';
import { useHotelI18n } from '@/contexts/HotelI18nContext';

const pad = (n: number) => String(n).padStart(2, '0');

type Level = 'low' | 'mid' | 'full' | 'closed';
const LEVEL: Record<Level, {cell: string;dot: string;label: string;}> = {
  low: { cell: 'bg-emerald-50 text-emerald-900 hover:bg-emerald-100', dot: 'bg-emerald-500', label: 'Viele Tische frei' },
  mid: { cell: 'bg-amber-50 text-amber-900 hover:bg-amber-100', dot: 'bg-amber-400', label: 'Nur noch wenige Tische frei' },
  full: { cell: 'bg-red-50 text-red-800/70 line-through', dot: 'bg-red-500', label: 'Ausgebucht' },
  closed: { cell: 'bg-muted text-muted-foreground/60', dot: 'bg-muted-foreground/30', label: 'Geschlossen' }
};

function levelOf(d: DayInfo | undefined): Level | null {
  if (!d) return null;
  if (d.closed) return 'closed';
  if (d.free === 0) return 'full';
  return d.total > 0 && d.free / d.total > 0.5 ? 'low' : 'mid';
}

/** Online booking calendar of a Gasthaus: free tables per day, click selects the date in the reservation form. */
export function ReservationCalendar({ property, date, onDateChange, party, onPartyChange }: {property: Tables<'properties'>;date: string;onDateChange: (d: string) => void;party: number;onPartyChange: (n: number) => void;}) {
  const { t, locale } = useHotelI18n();
  const today = isoDate();
  const last = addDays(today, property.reservation_days_ahead);
  const maxParty = property.reservation_max_party || 20;
  const [offset, setOffset] = useState(() => {
    const [y, m] = today.split('-').map(Number);
    const [dy, dm] = date.split('-').map(Number);
    return Math.max(0, (dy - y) * 12 + (dm - m));
  });
  const [days, setDays] = useState<Map<string, DayInfo>>(new Map());
  const [loading, setLoading] = useState(true);

  const month = useMemo(() => {
    const [y, m] = today.split('-').map(Number);
    const first = new Date(y, m - 1 + offset, 1);
    const year = first.getFullYear();
    const mon = first.getMonth();
    const count = new Date(year, mon + 1, 0).getDate();
    const lead = (first.getDay() + 6) % 7;
    const cells: (string | null)[] = Array.from({ length: lead }, () => null);
    for (let d = 1; d <= count; d++) cells.push(`${year}-${pad(mon + 1)}-${pad(d)}`);
    return { cells, label: first.toLocaleDateString(locale, { month: 'long', year: 'numeric' }), start: `${year}-${pad(mon + 1)}-01`, end: `${year}-${pad(mon + 1)}-${pad(count)}` };
  }, [today, offset, locale]);

  const weekdays = useMemo(
    () => Array.from({ length: 7 }, (_, i) => new Date(2024, 0, 1 + i).toLocaleDateString(locale, { weekday: 'short' }).replace('.', '').slice(0, 2)),
    [locale]
  );

  useEffect(() => {
    const from = month.start < today ? today : month.start;
    const to = month.end > last ? last : month.end;
    if (to < from) {
      setDays(new Map());
      setLoading(false);
      return;
    }
    const count = Math.round((Date.parse(`${to}T12:00:00`) - Date.parse(`${from}T12:00:00`)) / 86_400_000) + 1;
    let active = true;
    setLoading(true);
    callReservations<{days: DayInfo[];}>({ action: 'days', propertyId: property.id, from, count, party }).then(({ data }) => {
      if (!active) return;
      setDays(new Map((data?.days ?? []).map((d) => [d.date, d])));
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [property.id, month.start, month.end, today, last, party]);

  const maxOffset = (() => {
    const [y, m] = today.split('-').map(Number);
    const [ly, lm] = last.split('-').map(Number);
    return (ly - y) * 12 + (lm - m);
  })();

  function pick(iso: string) {
    onDateChange(iso);
    if (window.innerWidth < 1024) document.getElementById('reservieren')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  return (
    <section data-ev-id="ev_d2a8dcdaab" id="kalender" className={`${cardCls} scroll-mt-6 p-6`} aria-labelledby="kalender-title">
      <div data-ev-id="ev_003977bdd2" className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div data-ev-id="ev_9ec66c4a5c">
          <h2 data-ev-id="ev_1b01fe59a4" id="kalender-title" className="flex items-center gap-2 font-heading text-xl font-semibold">
            <CalendarDays className="h-5 w-5 text-primary" aria-hidden="true" /> {t('Online-Reservierungskalender')}
          </h2>
          <p data-ev-id="ev_0820e46810" className="mt-1 text-sm text-muted-foreground text-pretty">{t('Wählen Sie einen Tag – freie Uhrzeiten sehen Sie direkt im Reservierungsformular.')}</p>
        </div>
        <label data-ev-id="ev_5ccb7e6cc8" className="flex shrink-0 items-center gap-2 text-sm font-medium">
          {t('Personen')}
          <select data-ev-id="ev_9f45228010" value={party} onChange={(e) => onPartyChange(Number(e.target.value))} className={`${inputCls} mt-0 w-20`}>
            {Array.from({ length: maxParty }, (_, i) => i + 1).map((n) => <option data-ev-id="ev_ba185348fd" key={n} value={n}>{n}</option>)}
          </select>
        </label>
      </div>

      <div data-ev-id="ev_86523cc789" className="mt-5 flex items-center justify-between">
        <button data-ev-id="ev_c6b6b54d71" type="button" onClick={() => setOffset((o) => Math.max(0, o - 1))} disabled={offset === 0} aria-label={t('Vorheriger Monat')} className="flex h-11 w-11 items-center justify-center rounded-md border border-border transition hover:bg-muted disabled:opacity-40">
          <ChevronLeft className="h-5 w-5" aria-hidden="true" />
        </button>
        <p data-ev-id="ev_500f38fbc3" className="font-heading font-semibold capitalize" aria-live="polite">{month.label}</p>
        <button data-ev-id="ev_5cdee4dedb" type="button" onClick={() => setOffset((o) => Math.min(maxOffset, o + 1))} disabled={offset >= maxOffset} aria-label={t('Nächster Monat')} className="flex h-11 w-11 items-center justify-center rounded-md border border-border transition hover:bg-muted disabled:opacity-40">
          <ChevronRight className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <div data-ev-id="ev_f632e8dc36" className={`mt-4 grid grid-cols-7 gap-1.5 text-center transition-opacity ${loading ? 'opacity-50' : ''}`} aria-busy={loading}>
        {weekdays.map((w) => <span data-ev-id="ev_7fd977ba2f" key={w} className="pb-1 text-xs font-semibold text-muted-foreground uppercase">{w}</span>)}
        {month.cells.map((iso, i) => {
          if (!iso) return <span data-ev-id="ev_41de8f7741" key={`e${i}`} />;
          const outside = iso < today || iso > last;
          const level = outside ? 'closed' : levelOf(days.get(iso));
          const selectable = !outside && (level === 'low' || level === 'mid');
          const selected = iso === date;
          const info = days.get(iso);
          return (
            <button data-ev-id="ev_69fe7b54f7"
            key={iso}
            type="button"
            disabled={!selectable}
            onClick={() => pick(iso)}
            aria-pressed={selected}
            aria-label={`${new Date(`${iso}T12:00:00`).toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' })} – ${level ? t(LEVEL[level].label) : ''}`}
            title={info && !info.closed ? info.seats ? t('Noch bis zu {n} von {total} Plätzen frei', { n: info.seatsFree ?? 0, total: info.seats }) : t('{n} von {total} Uhrzeiten verfügbar', { n: info.free, total: info.total }) : undefined}
            className={`flex aspect-square min-h-10 flex-col items-center justify-center rounded-md text-sm font-semibold tabular-nums transition disabled:cursor-not-allowed ${
            level ? LEVEL[level].cell : 'bg-muted/50 text-muted-foreground'} ${
            selected ? 'ring-2 ring-primary ring-offset-2 ring-offset-background' : ''} ${iso === today ? 'underline underline-offset-4' : ''}`}>
              {Number(iso.slice(8))}
            </button>);

        })}
      </div>

      <ul data-ev-id="ev_8b8c180106" className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted-foreground">
        {(['low', 'mid', 'full', 'closed'] as Level[]).map((l) =>
        <li data-ev-id="ev_68ac06f6c1" key={l} className="flex items-center gap-1.5">
            <span data-ev-id="ev_c04ed4cb41" className={`h-2.5 w-2.5 rounded-full ${LEVEL[l].dot}`} aria-hidden="true" /> {t(LEVEL[l].label)}
          </li>
        )}
      </ul>
    </section>);

}