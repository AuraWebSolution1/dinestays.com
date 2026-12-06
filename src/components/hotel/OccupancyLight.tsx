import { LEVELS, levelFor, rangeRatio, isoAdd, type Occupancy, type Level } from '@/lib/occupancy';
import { todayISO } from '@/lib/format';
import { useHotelI18n } from '@/contexts/HotelI18nContext';

const ORDER: Level[] = ['full', 'mid', 'low'];

/** Traffic light showing how booked the chosen period (or the next 30 days) is. */
export function OccupancyLight({ occupancy, checkIn, checkOut, tone = 'light' }: {occupancy: Occupancy | null;checkIn: string;checkOut: string;tone?: 'light' | 'dark';}) {
  const { t } = useHotelI18n();
  const hasRange = !!checkIn && !!checkOut && checkOut > checkIn;
  const from = hasRange ? checkIn : todayISO();
  const to = hasRange ? checkOut : isoAdd(todayISO(), 30);
  const r = rangeRatio(occupancy, from, to);
  const dark = tone === 'dark';

  if (!r) {
    return (
      <div data-ev-id="ev_09060007f9" className={`flex items-center gap-3 text-sm ${dark ? 'text-white/70' : 'text-muted-foreground'}`}>
				<Lamp active={null} />
				{t('Belegung wird geladen …')}
			</div>);
  }

  // For the chosen stay the fullest night decides; for the overview the average does.
  const level = levelFor(hasRange ? r.max : r.avg);
  const lightLevel: Level = level === 'high' ? 'full' : level;
  const percent = Math.round(r.avg * 100);

  return (
    <div data-ev-id="ev_4943b409fd" className="flex items-center gap-3" role="status" aria-live="polite">
			<Lamp active={lightLevel} />
			<div data-ev-id="ev_9a5fa48d5b" className="text-sm leading-tight">
				<p data-ev-id="ev_eb5505e4fc" className={`font-semibold ${dark ? 'text-white' : LEVELS[level].text}`}>
					{hasRange && level === 'full' ? t('Im Zeitraum teilweise ausgebucht') : t(LEVELS[level].label)}
				</p>
				<p data-ev-id="ev_82425dc9c1" className={dark ? 'text-white/70' : 'text-muted-foreground'}>
					{t(hasRange ? '{p} % belegt in Ihrem Zeitraum' : '{p} % belegt in den nächsten 30 Tagen', { p: percent })}
				</p>
			</div>
		</div>);
}

function Lamp({ active }: {active: Level | null;}) {
  return (
    <span data-ev-id="ev_87a46b7067" className="flex shrink-0 gap-1 rounded-full bg-ink px-1.5 py-1" aria-hidden="true">
			{ORDER.map((l) =>
      <span data-ev-id="ev_47543d8506"
      key={l}
      className={`h-3 w-3 rounded-full transition ${active === l ? `${LEVELS[l].dot} shadow-[0_0_8px_currentColor]` : 'bg-white/15'}`} />

      )}
		</span>);
}