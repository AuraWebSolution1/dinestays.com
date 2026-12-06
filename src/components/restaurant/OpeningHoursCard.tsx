import { Clock } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/helpers';
import { cardCls } from '@/lib/ui';
import { WEEKDAYS, isoDate, parseHours } from '@/lib/restaurant';
import { useHotelI18n } from '@/contexts/HotelI18nContext';

export function OpeningHoursCard({ property }: {property: Tables<'properties'>;}) {
  const { t, locale } = useHotelI18n();
  const hours = parseHours(property.opening_hours);
  const today = new Date().getDay();
  const todayIso = isoDate();
  const closures = (property.reservation_closed_dates ?? []).filter((d) => d >= todayIso).sort().slice(0, 6);

  return (
    <section data-ev-id="ev_fe025711f8" className={`${cardCls} p-6`} aria-labelledby="hours-title">
			<h2 data-ev-id="ev_1e048814f7" id="hours-title" className="flex items-center gap-2 font-heading text-xl font-semibold">
				<Clock className="h-5 w-5 text-primary" aria-hidden="true" /> {t('Öffnungszeiten')}
			</h2>
			<dl data-ev-id="ev_c47ae00d9b" className="mt-4 divide-y divide-border">
				{WEEKDAYS.map((d) => {
          const list = hours[String(d.dow)] ?? [];
          const isToday = d.dow === today;
          return (
            <div data-ev-id="ev_42cddce5ad" key={d.dow} className={`flex items-baseline justify-between gap-4 py-2.5 ${isToday ? 'font-semibold text-ink' : 'text-ink/85'}`}>
							<dt data-ev-id="ev_a4708bfa50" className="flex items-center gap-2">
								{t(d.label)}
								{isToday && <span data-ev-id="ev_aca9b0978f" className="rounded bg-primary/10 px-1.5 py-0.5 text-xs font-semibold text-primary">{t('Heute')}</span>}
							</dt>
							<dd data-ev-id="ev_b2cb221dc0" className="text-right tabular-nums">
								{list.length ? list.map(([o, c]) => `${o} – ${c}`).join(' · ') : <span data-ev-id="ev_c33e5654b8" className="text-muted-foreground">{t('Ruhetag')}</span>}
							</dd>
						</div>);

        })}
			</dl>
			{closures.length > 0 &&
      <p data-ev-id="ev_61ac6083ed" className="mt-4 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900">
					{t('Geschlossen am')}: {closures.map((d) => new Date(`${d}T12:00:00`).toLocaleDateString(locale, { day: '2-digit', month: '2-digit' })).join(', ')}
				</p>
      }
		</section>);

}