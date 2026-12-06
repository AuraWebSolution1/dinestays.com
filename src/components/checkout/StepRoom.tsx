import { BedDouble, CheckCircle2, Home, Users } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/helpers';
import { formatEuro } from '@/lib/format';
import { partyLabel } from '@/lib/party';
import { mediaUrl } from '@/lib/media';
import { reasonText, type PropertyAvailability } from '@/lib/availability';
import type { CheckoutDraft, Quote } from '@/lib/booking';
import { useHotelI18n } from '@/contexts/HotelI18nContext';
import { nightsLabel } from '@/lib/hotel-i18n';

interface Props {
  property: Tables<'properties'>;
  rooms: Tables<'rooms'>[];
  plans: Tables<'rate_plans'>[];
  draft: CheckoutDraft;
  onChange: (p: Partial<CheckoutDraft>) => void;
  availability: PropertyAvailability | null;
  quote: Quote;
}

export function StepRoom({ property, rooms, plans, draft, onChange, availability, quote }: Props) {
  const { t } = useHotelI18n();
  const roomPlans = plans.filter((p) => !p.room_id || p.room_id === draft.roomId);
  const isApartment = property.business_type === 'apartment';

  // No individual rooms/apartments configured: the whole property is booked at its base price.
  if (rooms.length === 0) {
    const free = availability ? availability.available : true;
    const nightly = Number(property.price_per_night);
    return (
      <div data-ev-id="ev_sr_single01" className="flex flex-col gap-6">
				<div data-ev-id="ev_sr_single02">
					<h2 data-ev-id="ev_sr_single03" className="font-heading text-xl font-semibold">{isApartment ? t('Ihre Wohnung') : t('Ihr Zimmer')}</h2>
					<p data-ev-id="ev_sr_single04" className="mt-1 text-sm text-muted-foreground">
						{t('Für {party} · {nights}.', { party: partyLabel(quote.adults, quote.children, t), nights: nightsLabel(quote.nights, t) })}
					</p>
				</div>
				<div data-ev-id="ev_sr_single05" className={`flex flex-col gap-3 rounded-xl border bg-white p-4 ${free ? 'border-accent ring-2 ring-accent/30' : 'border-border opacity-70'}`}>
					<div data-ev-id="ev_sr_single06" className="flex flex-wrap items-start justify-between gap-2">
						<span data-ev-id="ev_sr_single07" className="flex items-center gap-2 font-heading text-lg font-semibold">
							{isApartment ? <Home className="h-5 w-5 text-primary" aria-hidden="true" /> : <BedDouble className="h-5 w-5 text-primary" aria-hidden="true" />}
							{property.name}
						</span>
						<span data-ev-id="ev_sr_single08" className={`rounded-md px-2 py-0.5 text-xs font-semibold ring-1 ${free ? 'bg-emerald-50 text-emerald-700 ring-emerald-200' : 'bg-red-50 text-red-700 ring-red-200'}`}>
							{free ? t('Verfügbar') : reasonText(availability?.reason ?? 'capacity', t)}
						</span>
					</div>
					{free &&
          <p data-ev-id="ev_sr_single09" className="flex items-center gap-1.5 text-sm text-emerald-700">
							<CheckCircle2 className="h-4 w-4" aria-hidden="true" /> {t('Ausgewählt')}
						</p>
          }
					<div data-ev-id="ev_sr_single10" className="flex items-end justify-between gap-2 border-t border-border pt-3">
						<span data-ev-id="ev_sr_single11" className="text-sm text-muted-foreground">{formatEuro(nightly)} / {t('Nacht')}</span>
						<span data-ev-id="ev_sr_single12" className="text-right">
							<span data-ev-id="ev_sr_single13" className="block text-xs text-muted-foreground">{nightsLabel(quote.nights, t)}</span>
							<span data-ev-id="ev_sr_single14" className="font-heading text-lg font-bold">{formatEuro(nightly * quote.nights)}</span>
						</span>
					</div>
				</div>
			</div>);

  }

  return (
    <div data-ev-id="ev_37f1ac7a39" className="flex flex-col gap-6">
			<div data-ev-id="ev_07bb278ae1">
				<h2 data-ev-id="ev_869de324cb" className="font-heading text-xl font-semibold">{isApartment ? t('Wohnung wählen') : t('Zimmer wählen')}</h2>
				<p data-ev-id="ev_826c112ab4" className="mt-1 text-sm text-muted-foreground">
					{isApartment ?
          t('Für {party} · {nights}. Belegte Wohnungen sind ausgegraut.', { party: partyLabel(quote.adults, quote.children, t), nights: nightsLabel(quote.nights, t) }) :
          t('Für {party} · {nights}. Belegte Zimmer sind ausgegraut.', { party: partyLabel(quote.adults, quote.children, t), nights: nightsLabel(quote.nights, t) })}
				</p>
			</div>
			<ul data-ev-id="ev_45a04b0847" className="flex flex-col gap-4">
				{rooms.map((r) => {
          const st = availability?.rooms.find((x) => x.id === r.id) ?? null;
          const free = st ? st.available : r.capacity >= quote.guestCount;
          const selected = r.id === draft.roomId;
          const img = mediaUrl(r.image_path);
          return (
            <li data-ev-id="ev_14772049bc" key={r.id}>
							<button data-ev-id="ev_7d63ff4618"
              type="button"
              disabled={!free}
              onClick={() => onChange({ roomId: r.id, planId: '' })}
              aria-pressed={selected}
              className={`grid w-full overflow-hidden rounded-xl border bg-white text-left transition sm:grid-cols-[12rem_1fr] disabled:cursor-not-allowed disabled:opacity-55 ${
              selected ? 'border-accent ring-2 ring-accent/30' : 'border-border hover:border-primary/40'}`
              }>
                
								{img ?
                <img data-ev-id="ev_5b902531b3" src={img} alt="" className="aspect-[16/9] h-full w-full object-cover sm:aspect-auto" loading="lazy" /> :

                <span data-ev-id="ev_4c80239382" className="hidden place-items-center bg-muted text-muted-foreground sm:grid">
										<BedDouble className="h-8 w-8" aria-hidden="true" />
									</span>
                }
								<span data-ev-id="ev_f2a177adb2" className="flex flex-col gap-2 p-4">
									<span data-ev-id="ev_a9ebe64da4" className="flex flex-wrap items-start justify-between gap-2">
										<span data-ev-id="ev_cb1ec5a3fa" className="font-heading text-lg font-semibold">{r.name}</span>
										<span data-ev-id="ev_e532c69761"
                    className={`rounded-md px-2 py-0.5 text-xs font-semibold ring-1 ${
                    free ? 'bg-emerald-50 text-emerald-700 ring-emerald-200' : 'bg-red-50 text-red-700 ring-red-200'}`
                    }>
                      
											{free ? t('Verfügbar') : reasonText(st?.reason ?? 'capacity', t)}
										</span>
									</span>
									{r.description && <span data-ev-id="ev_e782f08fde" className="line-clamp-2 text-sm text-muted-foreground">{r.description}</span>}
									<span data-ev-id="ev_6780a66a44" className="flex items-center gap-1.5 text-sm">
										<Users className="h-4 w-4 text-primary" aria-hidden="true" /> {t('bis {n} Personen', { n: r.capacity })}
									</span>
									<span data-ev-id="ev_5e6ae6fc6b" className="mt-auto flex items-end justify-between gap-2 border-t border-border pt-3">
										<span data-ev-id="ev_ffe346c035" className="text-sm text-muted-foreground">{formatEuro(r.base_price)} / {t('Nacht')}</span>
										<span data-ev-id="ev_936c511451" className="text-right">
											<span data-ev-id="ev_ca8383bbb7" className="block text-xs text-muted-foreground">{nightsLabel(quote.nights, t)}</span>
											<span data-ev-id="ev_3d1e071917" className="font-heading text-lg font-bold">{formatEuro(Number(r.base_price) * quote.nights)}</span>
										</span>
									</span>
								</span>
							</button>
						</li>);

        })}
			</ul>

			{draft.roomId && roomPlans.length > 0 &&
      <fieldset data-ev-id="ev_da931cc149" className="flex flex-col gap-2">
					<legend data-ev-id="ev_49234ead94" className="mb-1.5 font-heading text-base font-semibold text-ink">{t('Preisplan')}</legend>
					{[{ id: '', name: t('Standard'), price_adjustment: 0, description: t('Zimmerpreis ohne Zusatzleistungen') }, ...roomPlans].map((p) =>
        <label data-ev-id="ev_f0152c4cff"
        key={p.id || 'std'}
        className={`flex cursor-pointer items-start gap-3 rounded-md border p-3 text-sm transition ${
        draft.planId === p.id ? 'border-accent bg-accent/5' : 'border-border hover:bg-muted'}`
        }>
          
							<input data-ev-id="ev_376fff3f05" type="radio" name="plan" checked={draft.planId === p.id} onChange={() => onChange({ planId: p.id })} className="mt-0.5 accent-[var(--color-accent)]" />
							<span data-ev-id="ev_f6f654fc0d" className="flex-1">
								<span data-ev-id="ev_e2048ba4af" className="font-medium">{p.name}</span>
								{p.description && <span data-ev-id="ev_1679113432" className="block text-xs text-muted-foreground">{p.description}</span>}
							</span>
							{Number(p.price_adjustment) !== 0 &&
          <span data-ev-id="ev_6c97f845a2" className="font-semibold">
									{Number(p.price_adjustment) > 0 ? '+' : '−'}
									{formatEuro(Math.abs(Number(p.price_adjustment)))} / {t('Nacht')}
								</span>
          }
						</label>
        )}
				</fieldset>
      }
		</div>);

}