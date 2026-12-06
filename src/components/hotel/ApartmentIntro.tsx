import { ArrowRight, ChefHat, Handshake, Home, Maximize2 } from 'lucide-react';
import { useHotelI18n } from '@/contexts/HotelI18nContext';
import livingImg from '@/assets/generated/apartment-living.webp';
import balconyImg from '@/assets/generated/apartment-balcony.webp';

/** Start page welcome for holiday apartments: imagery, short text and a clear booking call to action. */
export function ApartmentIntro({ name, image, priceLine, onBook }: {name: string;image?: string | null;priceLine: string;onBook: () => void;}) {
  const { t } = useHotelI18n();
  const highlights = [
  { icon: ChefHat, title: t('Eigene Küche'), text: t('Kochen, wann und was Sie möchten.') },
  { icon: Maximize2, title: t('Viel Platz'), text: t('Wohnen statt nur übernachten.') },
  { icon: Handshake, title: t('Direkt beim Gastgeber'), text: t('Ohne Portalgebühren, persönlich betreut.') }];

  return (
    <section data-ev-id="ev_34d98de861" className="overflow-hidden rounded-xl border border-border bg-white shadow-sm" aria-labelledby="apartment-intro-title">
			<div data-ev-id="ev_98bbfc75ba" className="grid md:grid-cols-[1.1fr_1fr]">
				<div data-ev-id="ev_2d135a1453" className="relative min-h-[16rem] bg-muted md:min-h-[24rem]">
					<img data-ev-id="ev_90566b75a8" src={image || livingImg} alt={t('Ferienwohnung')} loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
					<img data-ev-id="ev_a510130318" src={balconyImg} alt="" loading="lazy" className="absolute bottom-4 right-4 hidden w-40 rounded-lg border-4 border-white object-cover shadow-lg aspect-[4/3] sm:block lg:w-48" />
				</div>
				<div data-ev-id="ev_8622d3ae3c" className="flex flex-col gap-5 p-6 sm:p-8">
					<p data-ev-id="ev_6ac5a485c8" className="flex items-center gap-2 text-sm font-semibold text-primary">
						<Home className="h-4 w-4" aria-hidden="true" /> {t('Ferienwohnung')}
					</p>
					<h2 data-ev-id="ev_52670e1af3" id="apartment-intro-title" className="font-heading text-2xl font-bold tracking-tight text-balance sm:text-3xl">{t('Ihr Zuhause auf Zeit')}</h2>
					<p data-ev-id="ev_1b1bf97c02" className="leading-relaxed text-ink/85 text-pretty">
						{t('Ankommen, Koffer abstellen, wohlfühlen: In {name} haben Sie Platz, Ruhe und alles, was Sie für entspannte Ferien brauchen.', { name })}
					</p>
					<ul data-ev-id="ev_4081e57dbe" className="grid gap-4 sm:grid-cols-3 md:grid-cols-1 xl:grid-cols-3">
						{highlights.map((h) =>
            <li data-ev-id="ev_39f2defd4c" key={h.title} className="flex gap-3 xl:flex-col xl:gap-2">
								<span data-ev-id="ev_cb1efa5f34" className="grid h-10 w-10 shrink-0 place-items-center rounded-md bg-primary/10 text-primary">
									<h.icon className="h-5 w-5" aria-hidden="true" />
								</span>
								<span data-ev-id="ev_3dccaea705">
									<span data-ev-id="ev_40342a2fea" className="block font-semibold text-ink">{h.title}</span>
									<span data-ev-id="ev_99c524183d" className="block text-sm text-muted-foreground">{h.text}</span>
								</span>
							</li>
            )}
					</ul>
					<div data-ev-id="ev_3e3b5ecc03" className="mt-auto flex flex-wrap items-center gap-x-5 gap-y-3 pt-2">
						<button data-ev-id="ev_2fe464db68" type="button" onClick={onBook} className="inline-flex min-h-12 items-center gap-2 rounded-md bg-primary px-6 text-base font-semibold text-primary-foreground shadow-sm transition hover:bg-primary/90">
							{t('Ferienwohnung jetzt buchen')} <ArrowRight className="h-4 w-4" aria-hidden="true" />
						</button>
						<span data-ev-id="ev_a6a6f3252b" className="text-sm font-medium text-muted-foreground">{priceLine}</span>
					</div>
				</div>
			</div>
		</section>);

}