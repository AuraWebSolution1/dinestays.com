import { useMemo, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { cardCls } from '@/lib/ui';
import { todayISO } from '@/lib/format';
import { LEVELS, levelFor, ratioAt, type Level, type Occupancy, type Stay } from '@/lib/occupancy';
import { useHotelI18n } from '@/contexts/HotelI18nContext';

// 2024-01-01 is a Monday
const weekdays = (locale: string) =>
Array.from({ length: 7 }, (_, i) => new Date(Date.UTC(2024, 0, 1 + i)).toLocaleDateString(locale, { weekday: 'short', timeZone: 'UTC' }).replace('.', '').slice(0, 2));
const LEGEND: Level[] = ['low', 'mid', 'high', 'full'];
const pad = (n: number) => String(n).padStart(2, '0');

function monthDays(year: number, month: number) {
  const first = new Date(Date.UTC(year, month, 1));
  const lead = (first.getUTCDay() + 6) % 7;
  const count = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const cells: (string | null)[] = Array.from({ length: lead }, () => null);
  for (let d = 1; d <= count; d++) cells.push(`${year}-${pad(month + 1)}-${pad(d)}`);
  return cells;
}

/** Month calendar coloured by occupancy. Clicking days selects the stay. */
export function OccupancyCalendar({ occupancy, stay, onStayChange, roomName }: {occupancy: Occupancy | null;stay: Stay;onStayChange: (s: Stay) => void;roomName?: string | null;}) {
  const { t, locale } = useHotelI18n();
  const WEEKDAYS = useMemo(() => weekdays(locale), [locale]);
  const [offset, setOffset] = useState(0);
  const today = todayISO();
  const base = useMemo(() => {
    const [y, m] = today.split('-').map(Number);
    return { y, m: m - 1 };
  }, [today]);

  const months = [offset, offset + 1].map((o) => {
    const d = new Date(Date.UTC(base.y, base.m + o, 1));
    return { key: o, year: d.getUTCFullYear(), month: d.getUTCMonth(), label: d.toLocaleDateString(locale, { month: 'long', year: 'numeric', timeZone: 'UTC' }) };
  });

  function pick(iso: string) {
    if (!stay.checkIn || stay.checkOut || iso <= stay.checkIn) onStayChange({ ...stay, checkIn: iso, checkOut: '' });else
    onStayChange({ ...stay, checkOut: iso });
  }

  return (
    <section data-ev-id="ev_e721b95d82" id="belegung" className={`${cardCls} scroll-mt-6 p-6`} aria-labelledby="belegung-title">
			<div data-ev-id="ev_2c0596ae11" className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
				<div data-ev-id="ev_3b1196bbe2">
					<h2 data-ev-id="ev_707097bbb8" id="belegung-title" className="flex items-center gap-2 font-heading text-xl font-semibold">
						<CalendarDays className="h-5 w-5 text-primary" aria-hidden="true" /> {t('Belegung & Verfügbarkeit')}
					</h2>
					<p data-ev-id="ev_347d823791" className="mt-1 text-sm text-muted-foreground">
						{roomName ? t('Auslastung für „{room}“.', { room: roomName }) : t('Auslastung des gesamten Hauses.')} {t('Tippen Sie auf An- und Abreisetag, um Ihren Zeitraum zu wählen.')}
					</p>
				</div>
				<div data-ev-id="ev_14182af4fb" className="flex gap-1">
					<button data-ev-id="ev_3c059c9b5f" type="button" onClick={() => setOffset((o) => Math.max(0, o - 1))} disabled={offset === 0} aria-label={t('Vorheriger Monat')} className="grid h-10 w-10 place-items-center rounded-md border border-border transition hover:bg-muted disabled:opacity-40">
						<ChevronLeft className="h-5 w-5" aria-hidden="true" />
					</button>
					<button data-ev-id="ev_77c4d26021" type="button" onClick={() => setOffset((o) => Math.min(10, o + 1))} disabled={offset >= 10} aria-label={t('Nächster Monat')} className="grid h-10 w-10 place-items-center rounded-md border border-border transition hover:bg-muted disabled:opacity-40">
						<ChevronRight className="h-5 w-5" aria-hidden="true" />
					</button>
				</div>
			</div>

			<div data-ev-id="ev_91a161b4b5" className="mt-6 grid gap-8 md:grid-cols-2">
				{months.map((m, mi) =>
        <div data-ev-id="ev_fef39fc06d" key={m.key} className={mi === 1 ? 'hidden md:block' : ''}>
						<p data-ev-id="ev_a0ee04689f" className="mb-3 text-center font-semibold capitalize">{m.label}</p>
						<div data-ev-id="ev_ab107bce5f" className="grid grid-cols-7 gap-1 text-center text-xs">
							{WEEKDAYS.map((w) =>
            <span data-ev-id="ev_25b2cd078b" key={w} className="pb-1 font-medium text-muted-foreground">{w}</span>
            )}
							{monthDays(m.year, m.month).map((iso, i) => {
              if (!iso) return <span data-ev-id="ev_0125d40881" key={`e${i}`} />;
              const past = iso < today;
              const r = past ? null : ratioAt(occupancy, iso);
              const level = r === null ? null : levelFor(r);
              const selected = iso === stay.checkIn || iso === stay.checkOut;
              const inRange = stay.checkIn && stay.checkOut && iso > stay.checkIn && iso < stay.checkOut;
              return (
                <button data-ev-id="ev_d0b6a96c5d"
                key={iso}
                type="button"
                disabled={past}
                onClick={() => pick(iso)}
                aria-pressed={selected}
                aria-label={`${new Date(`${iso}T00:00:00Z`).toLocaleDateString(locale, { day: 'numeric', month: 'long', timeZone: 'UTC' })}${level ? `, ${t(LEVELS[level].label)}` : ''}`}
                className={`aspect-square rounded-md text-sm font-medium transition ${
                past ? 'cursor-default text-muted-foreground/40' : level ? LEVELS[level].cell : 'bg-muted text-ink'} ${
                selected ? '!bg-primary !text-primary-foreground !no-underline ring-2 ring-primary ring-offset-1' : inRange ? 'ring-2 ring-inset ring-primary/60' : ''}`
                }>
									
									{Number(iso.slice(8))}
								</button>);
            })}
						</div>
					</div>
        )}
			</div>

			<ul data-ev-id="ev_3d4d1418aa" className="mt-6 flex flex-wrap gap-x-5 gap-y-2 border-t border-border pt-4 text-sm">
				{LEGEND.map((l) =>
        <li data-ev-id="ev_55c5ce28fa" key={l} className="flex items-center gap-2">
						<span data-ev-id="ev_0f1e69f747" className={`h-3 w-3 rounded-full ${LEVELS[l].dot}`} aria-hidden="true" /> {t(LEVELS[l].label)}
					</li>
        )}
			</ul>
			{!occupancy && <p data-ev-id="ev_050acb2eee" className="mt-3 text-xs text-muted-foreground">{t('Die Belegungsdaten werden geladen …')}</p>}
		</section>);
}