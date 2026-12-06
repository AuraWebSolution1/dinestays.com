import type { Tables } from '@/integrations/supabase/helpers';
import { formatEuro } from '@/lib/format';
import { mealOptions } from '@/lib/meals';
import { PRICE_UNITS } from '@/lib/hotel';
import type { CheckoutDraft, Quote } from '@/lib/booking';
import { useHotelI18n } from '@/contexts/HotelI18nContext';
import { nightsLabel } from '@/lib/hotel-i18n';

interface Props {
  property: Tables<'properties'>;
  offers: Tables<'offers'>[];
  draft: CheckoutDraft;
  onChange: (p: Partial<CheckoutDraft>) => void;
  quote: Quote;
}

export function StepExtras({ property, offers, draft, onChange, quote }: Props) {
  const { t } = useHotelI18n();
  const meals = mealOptions(property);
  const showOffers = property.booking_show_offers && offers.length > 0;
  const toggle = (id: string) =>
  onChange({ extraIds: draft.extraIds.includes(id) ? draft.extraIds.filter((x) => x !== id) : [...draft.extraIds, id] });

  return (
    <div data-ev-id="ev_ab8b7fa21a" className="flex flex-col gap-7">
			<div data-ev-id="ev_0458fd212b">
				<h2 data-ev-id="ev_2205b04730" className="font-heading text-xl font-semibold">{t('Verpflegung & Extras')}</h2>
				<p data-ev-id="ev_bddf908d4b" className="mt-1 text-sm text-muted-foreground">{t('Die Preise werden automatisch für Ihren Zeitraum und Ihre Reisegruppe berechnet.')}</p>
			</div>

			{meals.length > 0 &&
      <fieldset data-ev-id="ev_6d7bcfc28b" className="flex flex-col gap-2">
					<legend data-ev-id="ev_8e22c93f96" className="mb-1.5 font-heading text-base font-semibold text-ink">{t('Verpflegung')}</legend>
					{[{ id: '', label: 'Ohne Verpflegung', description: 'Nur Übernachtung', price: 0 }, ...meals].map((m) =>
        <label data-ev-id="ev_2a221b1f94"
        key={m.id || 'none'}
        className={`flex cursor-pointer items-start gap-3 rounded-md border p-3 text-sm transition ${
        draft.mealPlan === m.id ? 'border-accent bg-accent/5' : 'border-border hover:bg-muted'}`
        }>
          
							<input data-ev-id="ev_b07064d224" type="radio" name="meal" checked={draft.mealPlan === m.id} onChange={() => onChange({ mealPlan: m.id })} className="mt-0.5 accent-[var(--color-accent)]" />
							<span data-ev-id="ev_0668d4b89d" className="flex-1">
								<span data-ev-id="ev_1afdca4fd1" className="font-medium">{t(m.label)}</span>
								<span data-ev-id="ev_a0f1e4e814" className="block text-xs text-muted-foreground">{t(m.description)}</span>
							</span>
							{m.price > 0 &&
          <span data-ev-id="ev_eed82d641c" className="text-right text-xs text-muted-foreground">
									<strong data-ev-id="ev_73bcd007c5" className="text-sm text-ink">{formatEuro(m.price)}</strong>
									<span data-ev-id="ev_f95af70a2c" className="block">{t('p. P. / Nacht')}</span>
								</span>
          }
						</label>
        )}
					{quote.meal && quote.nights > 0 &&
        <p data-ev-id="ev_d255a547ad" className="rounded-md bg-muted px-3 py-2 text-xs text-muted-foreground" aria-live="polite">
							{t(quote.meal.label)}: {quote.adults} × {formatEuro(quote.meal.price)}
							{quote.children > 0 ?
          ` + ${t(quote.children === 1 ? '{n} Kind' : '{n} Kinder', { n: quote.children })} × ${formatEuro(quote.meal.price * property.meal_child_percent / 100)}` :
          ''}{' '}
							× {nightsLabel(quote.nights, t)} = <strong data-ev-id="ev_cb9c9a425c" className="text-ink">{formatEuro(quote.mealSum)}</strong>
						</p>
        }
				</fieldset>
      }

			{showOffers &&
      <fieldset data-ev-id="ev_fd5718d8e8" className="flex flex-col gap-2">
					<legend data-ev-id="ev_1101fbe362" className="mb-1.5 font-heading text-base font-semibold text-ink">{t('Extras hinzubuchen')}</legend>
					{offers.map((o) => {
          const picked = draft.extraIds.includes(o.id);
          const line = quote.extras.find((x) => x.id === o.id);
          return (
            <label data-ev-id="ev_78ee94263e"
            key={o.id}
            className={`flex cursor-pointer items-center gap-3 rounded-md border p-3 text-sm transition ${picked ? 'border-accent bg-accent/5' : 'border-border hover:bg-muted'}`}>
              
								<input data-ev-id="ev_1d1a3931ad" type="checkbox" checked={picked} onChange={() => toggle(o.id)} className="h-4 w-4 accent-[var(--color-accent)]" />
								<span data-ev-id="ev_f3ab0c0246" className="flex-1">
									<span data-ev-id="ev_d52f94ebb2" className="font-medium">{o.name}</span>
									{o.description && <span data-ev-id="ev_f68747bf68" className="block text-xs text-muted-foreground">{o.description}</span>}
								</span>
								<span data-ev-id="ev_251143dedc" className="text-right text-xs text-muted-foreground">
									<strong data-ev-id="ev_d1c53654a3" className="text-sm text-ink">{line ? formatEuro(line.total) : formatEuro(o.price)}</strong>
									<span data-ev-id="ev_b166d0afd0" className="block">{line ? t('für Ihren Aufenthalt') : t(PRICE_UNITS[o.price_unit] ?? '')}</span>
								</span>
							</label>);

        })}
				</fieldset>
      }
		</div>);

}