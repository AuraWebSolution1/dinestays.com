import type { Tables } from '@/integrations/supabase/helpers';
import { cardCls } from '@/lib/ui';
import { formatEuro } from '@/lib/format';
import { mediaUrl } from '@/lib/media';
import { OFFER_CATEGORIES, PRICE_UNITS } from '@/lib/hotel';
import { useHotelI18n } from '@/contexts/HotelI18nContext';

export function HotelOffers({ offers }: {offers: Tables<'offers'>[];}) {
  const { t } = useHotelI18n();
  if (offers.length === 0) return null;
  return (
    <section data-ev-id="ev_c01c5f055d" aria-labelledby="offers-title" className="flex flex-col gap-4">
			<h2 data-ev-id="ev_88531d1651" id="offers-title" className="font-heading text-2xl font-bold tracking-tight">
				{t('Angebote & Extras')}
			</h2>
			<ul data-ev-id="ev_e65529a312" className="grid gap-4 sm:grid-cols-2">
				{offers.map((o) => {
          const cat = OFFER_CATEGORIES.find((c) => c.id === o.category) ?? OFFER_CATEGORIES[4];
          const img = mediaUrl(o.image_path);
          return (
            <li data-ev-id="ev_88f2c40dc2" key={o.id} className={`${cardCls} flex overflow-hidden`}>
							{img ?
              <img data-ev-id="ev_2abb8e8757" src={img} alt={o.name} className="w-28 shrink-0 object-cover sm:w-32" loading="lazy" /> :

              <span data-ev-id="ev_14ab9dfe51" className="grid w-20 shrink-0 place-items-center bg-secondary text-primary">
									<cat.icon className="h-7 w-7" aria-hidden="true" />
								</span>
              }
							<div data-ev-id="ev_ac1b29230e" className="flex flex-col gap-1 p-4">
								<p data-ev-id="ev_93c570d398" className="text-xs font-semibold text-accent">{t(cat.label)}</p>
								<h3 data-ev-id="ev_e9813f49b1" className="font-heading font-semibold">{o.name}</h3>
								{o.description && <p data-ev-id="ev_6ecf30912e" className="line-clamp-2 text-sm text-ink/75">{o.description}</p>}
								<p data-ev-id="ev_54403ecf2e" className="mt-auto pt-1 text-sm">
									<strong data-ev-id="ev_dbc0ef142d">{formatEuro(o.price)}</strong> <span data-ev-id="ev_611fa96e1a" className="text-muted-foreground">{t(PRICE_UNITS[o.price_unit] ?? '')}</span>
								</p>
							</div>
						</li>);

        })}
			</ul>
		</section>);

}