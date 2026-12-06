import type { Tables } from '@/integrations/supabase/helpers';
import { cardCls } from '@/lib/ui';
import { formatDate, formatEuro } from '@/lib/format';
import { partyLabel } from '@/lib/party';
import type { Quote } from '@/lib/booking';
import type { Stay } from '@/lib/occupancy';
import { useHotelI18n } from '@/contexts/HotelI18nContext';
import { nightsLabel } from '@/lib/hotel-i18n';

/** Sticky price & stay overview next to the checkout steps. */
export function CheckoutSummary({ property, quote, stay, image }: {property: Tables<'properties'>;quote: Quote;stay: Stay;image: string;}) {
  const { t } = useHotelI18n();
  const rows: [string, string][] = [
  [t('Anreise'), stay.checkIn ? t('{date} ab {time} Uhr', { date: formatDate(stay.checkIn), time: property.check_in_time ?? '15:00' }) : '–'],
  [t('Abreise'), stay.checkOut ? t('{date} bis {time} Uhr', { date: formatDate(stay.checkOut), time: property.check_out_time ?? '11:00' }) : '–'],
  [t('Gäste'), partyLabel(quote.adults, quote.children, t)]];

  if (quote.room) rows.push([t('Zimmer'), quote.room.name]);
  if (quote.plan) rows.push([t('Preisplan'), quote.plan.name]);
  if (quote.meal) rows.push([t('Verpflegung'), t(quote.meal.label)]);

  return (
    <aside data-ev-id="ev_f04e6ed05d" className={`${cardCls} overflow-hidden`} aria-label={t('Zusammenfassung')}>
			<img data-ev-id="ev_3727a014d9" src={image} alt="" className="aspect-[16/9] w-full object-cover" />
			<div data-ev-id="ev_a5426ddc40" className="flex flex-col gap-4 p-5">
				<div data-ev-id="ev_d59d702e8f">
					<h2 data-ev-id="ev_ef33dab45e" className="font-heading text-lg font-semibold">{property.name}</h2>
					{property.address && <p data-ev-id="ev_4b76c69e2b" className="text-sm text-muted-foreground">{property.address}</p>}
				</div>
				<dl data-ev-id="ev_2c1c1ea888" className="flex flex-col gap-2 text-sm">
					{rows.map(([k, v]) =>
          <div data-ev-id="ev_4d0c735128" key={k} className="flex justify-between gap-4">
							<dt data-ev-id="ev_ef07b25be1" className="text-muted-foreground">{k}</dt>
							<dd data-ev-id="ev_29b1f57a41" className="text-right font-medium">{v}</dd>
						</div>
          )}
				</dl>
				{quote.nights > 0 ?
        <dl data-ev-id="ev_f770b4d282" className="flex flex-col gap-1.5 border-t border-border pt-4 text-sm">
						<div data-ev-id="ev_e9e550a920" className="flex justify-between gap-4">
							<dt data-ev-id="ev_2461dcb091">
								{nightsLabel(quote.nights, t)} × {formatEuro(quote.nightly)}
							</dt>
							<dd data-ev-id="ev_401c24543f">{formatEuro(quote.roomTotal)}</dd>
						</div>
						{quote.meal && quote.mealSum > 0 &&
          <div data-ev-id="ev_75757c3ff6" className="flex justify-between gap-4 text-muted-foreground">
								<dt data-ev-id="ev_dc192a121e">+ {t(quote.meal.label)}</dt>
								<dd data-ev-id="ev_6e09579d80">{formatEuro(quote.mealSum)}</dd>
							</div>
          }
						{quote.extras.map((x) =>
          <div data-ev-id="ev_fce2a7a3a2" key={x.id} className="flex justify-between gap-4 text-muted-foreground">
								<dt data-ev-id="ev_37073e0b97">+ {x.name}</dt>
								<dd data-ev-id="ev_313db55915">{formatEuro(x.total)}</dd>
							</div>
          )}
						{quote.loyaltyDiscount > 0 &&
          <div data-ev-id="ev_32bd231c5b" className="flex justify-between gap-4 font-medium text-emerald-700">
								<dt data-ev-id="ev_a98d7c1b7a">{t('Stammgast-Rabatt ({n} %)', { n: quote.loyaltyPercent })}</dt>
								<dd data-ev-id="ev_09bc1808aa">−{formatEuro(quote.loyaltyDiscount)}</dd>
							</div>
          }
						<div data-ev-id="ev_573f016641" className="mt-2 flex items-baseline justify-between gap-4 border-t border-border pt-3">
							<dt data-ev-id="ev_576858ba54" className="font-semibold">{t('Gesamt')}</dt>
							<dd data-ev-id="ev_fa18b4667d" className="font-heading text-2xl font-bold">{formatEuro(quote.total)}</dd>
						</div>
						{quote.deposit > 0 &&
          <div data-ev-id="ev_6814e10418" className="flex justify-between gap-4 text-xs text-muted-foreground">
								<dt data-ev-id="ev_5559f85375">{t('Anzahlung ({n} %)', { n: property.deposit_percent })}</dt>
								<dd data-ev-id="ev_f37e593ef8">{formatEuro(quote.deposit)}</dd>
							</div>
          }
					</dl> :

        <p data-ev-id="ev_2c29a1c983" className="rounded-md bg-muted px-3 py-2.5 text-sm text-muted-foreground">{t('Wählen Sie einen Zeitraum, um den Preis zu sehen.')}</p>
        }
			</div>
		</aside>);

}