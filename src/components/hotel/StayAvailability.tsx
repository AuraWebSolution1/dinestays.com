import { CalendarCheck, CalendarX, Moon, Users } from 'lucide-react';
import { LEVELS, isoAdd, levelFor, ratioAt, type Level, type Occupancy, type Stay } from '@/lib/occupancy';
import { todayISO } from '@/lib/format';
import { OccupancyLight } from '@/components/hotel/OccupancyLight';

const fmtIn = (locale: string) => (iso: string) =>
new Date(`${iso}T00:00:00Z`).toLocaleDateString(locale, { weekday: 'short', day: '2-digit', month: '2-digit', timeZone: 'UTC' });

const VERDICT: Record<Level, {title: string;box: string;icon: typeof CalendarCheck;}> = {
  low: { title: 'Ihr Wunschzeitraum ist frei', box: 'border-emerald-200 bg-emerald-50 text-emerald-900', icon: CalendarCheck },
  mid: { title: 'Noch frei – der Zeitraum ist gefragt', box: 'border-amber-200 bg-amber-50 text-amber-900', icon: CalendarCheck },
  high: { title: 'Nur noch wenig frei – schnell anfragen', box: 'border-orange-200 bg-orange-50 text-orange-900', icon: CalendarCheck },
  full: { title: 'In diesem Zeitraum leider ausgebucht', box: 'border-red-200 bg-red-50 text-red-900', icon: CalendarX }
};

/** Finds the next start date (within the loaded range) where every night of the same length is bookable. */
function nextFreeStart(occ: Occupancy, checkIn: string, nights: number): string | null {
  for (let s = isoAdd(checkIn, 1), i = 0; i < 180; i++, s = isoAdd(s, 1)) {
    let ok = true;
    for (let n = 0; n < nights; n++) {
      const r = ratioAt(occ, isoAdd(s, n));
      if (r === null) return null;
      if (r >= 1) {
        ok = false;
        break;
      }
    }
    if (ok) return s;
  }
  return null;
}

import { partyLabel, toCount } from '@/lib/party';
import { useHotelI18n } from '@/contexts/HotelI18nContext';
import { nightsLabel } from '@/lib/hotel-i18n';

/** Shows the chosen stay and whether it is still available, night by night. */
export function StayAvailability({ occupancy, stay, onStayChange }: {occupancy: Occupancy | null;stay: Stay;onStayChange: (s: Stay) => void;}) {
  const { t, locale } = useHotelI18n();
  const fmt = fmtIn(locale);
  const { checkIn, checkOut } = stay;
  const guests = toCount(stay.guests, 1);
  const kids = toCount(stay.children ?? '0');

  if (!checkIn || !checkOut || checkOut <= checkIn) {
    return (
      <div data-ev-id="ev_98724938bd" className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
				<p data-ev-id="ev_cf97c8ba1b" className="text-sm text-muted-foreground">
					{checkIn ? t('Anreise {date} – bitte noch die Abreise wählen.', { date: fmt(checkIn) }) : t('Wählen Sie An- und Abreise, um sofort zu sehen, ob Ihr Zeitraum frei ist.')}
				</p>
				<OccupancyLight occupancy={occupancy} checkIn="" checkOut="" />
			</div>);
  }

  const nights: string[] = [];
  for (let d = checkIn; d < checkOut && nights.length < 60; d = isoAdd(d, 1)) nights.push(d);
  const ratios = nights.map((d) => ratioAt(occupancy, d));
  const known = ratios.filter((r): r is number => r !== null);
  const loading = !occupancy;
  const fullNights = known.filter((r) => r >= 1).length;
  const level = known.length ? levelFor(Math.max(...known)) : 'low';
  const verdict = VERDICT[level];
  const alt = level === 'full' && occupancy ? nextFreeStart(occupancy, checkIn, nights.length) : null;

  return (
    <div data-ev-id="ev_8ff6f03017" className="flex flex-col gap-3">
			<div data-ev-id="ev_0a5ad7d3c6" className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
				<span data-ev-id="ev_78eedb14a4" className="font-heading text-base font-bold text-ink">
					{fmt(checkIn)} – {fmt(checkOut)}
				</span>
				<span data-ev-id="ev_d43b5d2c42" className="flex items-center gap-1.5 text-muted-foreground">
					<Moon className="h-4 w-4" aria-hidden="true" /> {nightsLabel(nights.length, t)}
				</span>
				<span data-ev-id="ev_a0e5a125bb" className="flex items-center gap-1.5 text-muted-foreground">
					<Users className="h-4 w-4" aria-hidden="true" /> {partyLabel(guests, kids, t)}
				</span>
			</div>

			<div data-ev-id="ev_0eb4544330" className={`flex flex-col gap-3 rounded-lg border p-3 sm:flex-row sm:items-center sm:justify-between ${loading ? 'border-border bg-muted text-muted-foreground' : verdict.box}`} role="status" aria-live="polite">
				<div data-ev-id="ev_77173a335c" className="flex items-start gap-2.5">
					<verdict.icon className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
					<div data-ev-id="ev_368d5cbe09" className="text-sm">
						<p data-ev-id="ev_e94c9e5c6d" className="font-semibold">{loading ? t('Verfügbarkeit wird geprüft …') : t(verdict.title)}</p>
						{!loading && fullNights > 0 &&
            <p data-ev-id="ev_988fa29c92">
								{t(nights.length === 1 ? '{full} von {total} Nacht ist bereits belegt.' : '{full} von {total} Nächten sind bereits belegt.', { full: fullNights, total: nights.length })}
								{alt &&
              <>
										{' '}
										<button data-ev-id="ev_5a98afb6de"
                type="button"
                onClick={() => onStayChange({ ...stay, checkIn: alt, checkOut: isoAdd(alt, nights.length) })}
                className="font-semibold underline underline-offset-2">
											{t('Nächster freier Termin: {from} – {to}', { from: fmt(alt), to: fmt(isoAdd(alt, nights.length)) })}
										</button>
									</>
              }
							</p>
            }
					</div>
				</div>
				{!loading &&
        <ol data-ev-id="ev_7e22824ac8" className="flex max-w-full flex-wrap gap-1" aria-label={t('Verfügbarkeit pro Nacht')}>
						{nights.slice(0, 21).map((d, i) => {
            const r = ratios[i];
            const l = r === null ? null : levelFor(r);
            return (
              <li data-ev-id="ev_fb1340393f"
              key={d}
              title={`${fmt(d)}: ${l ? t(LEVELS[l].label) : t('keine Daten')}`}
              className={`flex h-9 w-8 flex-col items-center justify-center rounded border border-white/60 text-[10px] font-semibold leading-tight ${l ? LEVELS[l].cell : 'bg-white text-muted-foreground'}`}>
									
									<span data-ev-id="ev_ea573f3089" className="sr-only">{fmt(d)}: {l ? t(LEVELS[l].label) : t('keine Daten')}</span>
									<span data-ev-id="ev_4a48976d90" aria-hidden="true">{Number(d.slice(8))}.</span>
									<span data-ev-id="ev_3ca528e367" aria-hidden="true" className={`mt-0.5 h-1.5 w-1.5 rounded-full ${l ? LEVELS[l].dot : 'bg-border'}`} />
								</li>);
          })}
						{nights.length > 21 && <li data-ev-id="ev_4c89c077d5" className="self-center px-1 text-xs">+{nights.length - 21}</li>}
					</ol>
        }
			</div>
			{checkIn < todayISO() && <p data-ev-id="ev_ad33cfb39b" className="text-xs text-red-700">{t('Die Anreise liegt in der Vergangenheit.')}</p>}
		</div>);
}