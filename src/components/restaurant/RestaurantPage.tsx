import { useMemo, useState, type CSSProperties } from 'react';
import { useSearchParams } from 'react-router';
import { ReservationCalendar } from '@/components/restaurant/ReservationCalendar';
import { Bus, CalendarClock, Car, Clock, ExternalLink, FileText, Mail, MapPin, Phone, UtensilsCrossed, Wine } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/helpers';
import { PublicHeader } from '@/components/PublicHeader';
import { HeroSlider, type Slide } from '@/components/hotel/HeroSlider';
import { HotelTexts } from '@/components/hotel/HotelTexts';
import { HotelExcursions } from '@/components/hotel/HotelExcursions';
import { HotelLocation } from '@/components/hotel/HotelLocation';
import { HotelContactForm } from '@/components/hotel/HotelContactForm';
import { HotelFooter } from '@/components/hotel/HotelFooter';
import { OpeningHoursCard } from '@/components/restaurant/OpeningHoursCard';
import { ReservationForm } from '@/components/restaurant/ReservationForm';
import { WeatherWidget } from '@/components/hotel/WeatherWidget';
import { FaqChatbot } from '@/components/FaqChatbot';
import { RestaurantFoodInfo } from '@/components/restaurant/RestaurantFoodInfo';
import { PropertyGallery } from '@/components/hotel/PropertyGallery';
import { HotelI18nProvider, type HotelI18n } from '@/contexts/HotelI18nContext';
import { cardCls } from '@/lib/ui';
import { mediaUrl } from '@/lib/media';
import { hotelPaths } from '@/lib/booking';
import { isoDate, parseHours } from '@/lib/restaurant';
import heroFallback from '@/assets/generated/restaurant-hero.webp';

const HEX = /^#[0-9a-fA-F]{6}$/;

interface Props {
  property: Tables<'properties'>;
  slides: Tables<'property_images'>[];
  places: Tables<'property_places'>[];
  excursions: Tables<'property_excursions'>[];
  onDomain: boolean;
  i18n: HotelI18n;
}

/** Public page of a Gasthaus/Wirtschaft – same building blocks as the hotel page, with table reservation instead of room booking. */
export function RestaurantPage({ property, slides: images, places, excursions, onDomain, i18n }: Props) {
  const { t } = i18n;
  // Date and party size are shared by the booking calendar and the reservation form (prefilled from the portal search)
  const [params] = useSearchParams();
  const [resDate, setResDate] = useState(() => {
    const q = params.get('datum') ?? '';
    return /^\d{4}-\d{2}-\d{2}$/.test(q) && q >= isoDate() ? q : isoDate();
  });
  const [resParty, setResParty] = useState(() => {
    const n = Number(params.get('personen'));
    return Number.isInteger(n) && n >= 1 && n <= (property.reservation_max_party || 20) ? n : 2;
  });
  const slides: Slide[] = useMemo(() => {
    const list = images.map((s) => ({ id: s.id, src: mediaUrl(s.path) ?? heroFallback, title: s.title, subtitle: s.subtitle }));
    return list.length ? list : [{ id: 'cover', src: mediaUrl(property.cover_path) ?? heroFallback }];
  }, [images, property.cover_path]);

  const brandStyle = {
    ...(HEX.test(property.brand_color) ? { '--color-primary': property.brand_color } : {}),
    ...(HEX.test(property.accent_color) ? { '--color-accent': property.accent_color, '--color-ring': property.accent_color } : {})
  } as CSSProperties;

  const todayHours = parseHours(property.opening_hours)[String(new Date().getDay())] ?? [];
  const todayLine = todayHours.length ? t('Heute geöffnet: {hours}', { hours: todayHours.map(([o, c]) => `${o} – ${c}`).join(' · ') }) : t('Heute Ruhetag');
  const menu = mediaUrl(property.menu_path);
  const drinks = mediaUrl(property.drinks_menu_path);
  const cards = [
  ...(menu ? [{ href: menu, icon: UtensilsCrossed, label: t('Speisekarte'), cta: t('Speisekarte ansehen') }] : []),
  ...(drinks ? [{ href: drinks, icon: Wine, label: t('Getränkekarte'), cta: t('Getränkekarte ansehen') }] : [])];

  const facts = [
  ...(property.address ? [{ icon: MapPin, label: t('Adresse'), value: property.address }] : []),
  ...(property.phone ? [{ icon: Phone, label: t('Telefon'), value: property.phone }] : []),
  ...(property.email ? [{ icon: Mail, label: t('E-Mail'), value: property.email }] : []),
  { icon: Car, label: t('Parken'), value: `${property.has_parking ? t('Parkplätze vor Ort') : t('Keine Parkplätze vor Ort')}${property.parking_info ? ` – ${property.parking_info}` : ''}` },
  ...(property.public_transport_available || property.public_transport_info ?
  [{ icon: Bus, label: t('ÖPNV'), value: `${property.public_transport_available ? t('ÖPNV vor Ort erreichbar') : t('Kein ÖPNV in der Nähe')}${property.public_transport_info ? ` – ${property.public_transport_info}` : ''}` }] :
  [])];


  return (
    <HotelI18nProvider value={i18n}>
			<div data-ev-id="ev_b75b3fdd8c" className="min-h-screen bg-muted font-sans text-ink antialiased" style={brandStyle}>
				<PublicHeader brand={{ logo: mediaUrl(property.logo_path), name: property.name, href: hotelPaths(property.slug, onDomain, property.business_type).hotel, links: [...(cards.length ? [{ label: t('Speisekarte'), href: '#karte' }] : []), { label: t('Allergene'), href: '#allergene' }, { label: t('Tisch reservieren'), href: '#reservieren' }] }} />
				{property.verification_status !== 'approved' &&
        <p data-ev-id="ev_7cc7d6e239" role="status" className="bg-amber-50 px-5 py-3 text-center text-sm font-medium text-amber-900">
						{t('Vorschau: Diese Seite ist noch nicht freigegeben und für Gäste nicht sichtbar.')}
					</p>
        }
				<HeroSlider slides={slides} name={property.name} tagline={property.tagline} logo={mediaUrl(property.logo_path)} priceLine={todayLine}>
					<div data-ev-id="ev_c48e9e96d0" className="flex flex-col gap-3 rounded-xl bg-white/95 p-4 text-ink shadow-lg sm:flex-row sm:items-center sm:justify-between">
						<p data-ev-id="ev_4a58b107cf" className="flex items-center gap-2 text-sm font-medium">
							<Clock className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" /> {todayLine}
						</p>
						<a data-ev-id="ev_f8044b2b05" href="#reservieren" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-accent px-5 text-sm font-semibold text-accent-foreground transition hover:brightness-105">
							<CalendarClock className="h-4 w-4" aria-hidden="true" /> {property.booking_cta_label || t('Tisch reservieren')}
						</a>
					</div>
				</HeroSlider>

				<main data-ev-id="ev_59029cf83d" className="mx-auto grid max-w-7xl gap-8 px-5 py-10 lg:grid-cols-[1fr_26rem] lg:px-8">
					<div data-ev-id="ev_977c82587b" className="flex min-w-0 flex-col gap-10">
						<section data-ev-id="ev_bff83039d6" className={`${cardCls} grid gap-6 p-6 md:grid-cols-[1.3fr_1fr]`}>
							<div data-ev-id="ev_5d7f38719a">
								<h2 data-ev-id="ev_19de739c19" className="font-heading text-xl font-semibold">{t('Willkommen')}</h2>
								<p data-ev-id="ev_1414ec7a31" className="mt-3 leading-relaxed whitespace-pre-line text-ink/85 text-pretty">
									{property.description || t('Schön, dass Sie da sind. Reservieren Sie Ihren Tisch im {name} direkt online.', { name: property.name })}
								</p>
							</div>
							<div data-ev-id="ev_ac524548f7" className="flex flex-col gap-4">
								<dl data-ev-id="ev_939e8d7c3d" className="flex flex-col gap-4">
									{facts.map((f) =>
                  <div data-ev-id="ev_a8a42a22b8" key={f.label} className="flex gap-3">
											<f.icon className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
											<div data-ev-id="ev_1cd6c735b1">
												<dt data-ev-id="ev_910333674f" className="text-sm text-muted-foreground">{f.label}</dt>
												<dd data-ev-id="ev_b92f9e6a33" className="font-medium break-words">{f.value}</dd>
											</div>
										</div>
                  )}
								</dl>
								<WeatherWidget property={property} />
							</div>
						</section>
						<PropertyGallery property={property} />
						{cards.length > 0 &&
            <section data-ev-id="ev_220dd16d41" id="karte" className={`${cardCls} scroll-mt-6 p-6`} aria-labelledby="menu-title">
								<h2 data-ev-id="ev_1d0c827fb9" id="menu-title" className="font-heading text-xl font-semibold">{t('Speise- & Getränkekarte')}</h2>
								<div data-ev-id="ev_e97e4447b6" className={`mt-4 grid gap-3 ${cards.length > 1 ? 'sm:grid-cols-2' : ''}`}>
									{cards.map((c) =>
                <a data-ev-id="ev_1eac7544ee" key={c.label} href={c.href} target="_blank" rel="noopener" className="group flex items-center gap-4 rounded-lg border border-border bg-background p-4 transition-colors hover:border-primary hover:bg-muted">
											<span data-ev-id="ev_c9e8852222" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
												<c.icon className="h-6 w-6" aria-hidden="true" />
											</span>
											<span data-ev-id="ev_3230cb34af" className="min-w-0 flex-1">
												<span data-ev-id="ev_e25934151b" className="block font-heading font-semibold">{c.label}</span>
												<span data-ev-id="ev_2e1c53c95a" className="flex items-center gap-1 text-sm text-primary"><FileText className="h-3.5 w-3.5" aria-hidden="true" /> {c.cta} (PDF)</span>
											</span>
											<ExternalLink className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
										</a>
                )}
								</div>
							</section>
            }
						<RestaurantFoodInfo property={property} />
						{property.reservation_enabled && <ReservationCalendar property={property} date={resDate} onDateChange={setResDate} party={resParty} onPartyChange={setResParty} />}
						<OpeningHoursCard property={property} />
						<HotelTexts property={property} />
						<HotelExcursions excursions={excursions} name={property.name} />
						<HotelLocation property={property} places={places} />
						<HotelContactForm property={property} />
					</div>
					<aside data-ev-id="ev_71c2f1120b" className="flex flex-col gap-4 lg:sticky lg:top-6 lg:self-start">
						<ReservationForm property={property} onDomain={onDomain} date={resDate} onDateChange={setResDate} party={resParty} onPartyChange={setResParty} />
					</aside>
				</main>

				<HotelFooter property={property} />

				{property.chatbot_enabled && <FaqChatbot property={property} />}
			</div>
		</HotelI18nProvider>);

}