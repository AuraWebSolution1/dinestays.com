import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router';
import { hotelPaths, propertyPath, stayFromQuery, stayToQuery } from '@/lib/booking';
import { ArrowRight, Bus, Car, CarTaxiFront, Clock, FileText, Mail, MapPin, Phone, Sparkles, UtensilsCrossed, Wifi, WifiOff } from 'lucide-react';
import { mealOptions } from '@/lib/meals';
import type { Tables } from '@/integrations/supabase/helpers';
import { supabase } from '@/integrations/supabase/client';
import { PublicHeader } from '@/components/PublicHeader';
import { FullPageSpinner } from '@/components/ui-bits';
import { FaqChatbot } from '@/components/FaqChatbot';
import { HotelBookingForm } from '@/components/hotel/HotelBookingForm';
import { HotelContactForm } from '@/components/hotel/HotelContactForm';
import { HeroSlider, type Slide } from '@/components/hotel/HeroSlider';
import { HotelRooms } from '@/components/hotel/HotelRooms';
import { HotelOffers } from '@/components/hotel/HotelOffers';
import { HotelFooter } from '@/components/hotel/HotelFooter';
import { HotelLocation } from '@/components/hotel/HotelLocation';
import { HeroBookingBar } from '@/components/hotel/HeroBookingBar';
import { OccupancyCalendar } from '@/components/hotel/OccupancyCalendar';
import { HotelTexts } from '@/components/hotel/HotelTexts';
import { HotelExcursions } from '@/components/hotel/HotelExcursions';
import { AcceptedPayments } from '@/components/hotel/AcceptedPayments';
import { HotelWellnessTeaser } from '@/components/hotel/HotelWellnessTeaser';
import { HotelReviews, PUBLIC_REVIEW_COLUMNS, type PublicReview } from '@/components/hotel/HotelReviews';
import { useOccupancy, type Stay } from '@/lib/occupancy';
import { cardCls } from '@/lib/ui';
import { formatEuro } from '@/lib/format';
import { mediaUrl } from '@/lib/media';
import { usePageMeta } from '@/hooks/use-page-meta';
import { loadPropertyBySlug } from '@/lib/property-lookup';
import { cityFromAddress } from '@/lib/format';
import { canonicalFor } from '@/lib/domains';
import houseImg from '@/assets/generated/guesthouse.webp';
import fallback1 from '@/assets/generated/hero-fallback-1.webp';
import fallback2 from '@/assets/generated/hero-fallback-2.webp';
import fallback3 from '@/assets/generated/hero-fallback-3.webp';
import apartmentLiving from '@/assets/generated/apartment-living.webp';
import apartmentBalcony from '@/assets/generated/apartment-balcony.webp';
import { ApartmentIntro } from '@/components/hotel/ApartmentIntro';
import { WeatherWidget } from '@/components/hotel/WeatherWidget';
import { HotelI18nProvider, useHotelI18nState } from '@/contexts/HotelI18nContext';
import { localizeHotel } from '@/lib/hotel-i18n';
import { RestaurantPage } from '@/components/restaurant/RestaurantPage';
import { PropertyGallery } from '@/components/hotel/PropertyGallery';

const HEX = /^#[0-9a-fA-F]{6}$/;

interface HotelData {
  property: Tables<'properties'>;
  rooms: Tables<'rooms'>[];
  plans: Tables<'rate_plans'>[];
  offers: Tables<'offers'>[];
  slides: Tables<'property_images'>[];
  places: Tables<'property_places'>[];
  excursions: Tables<'property_excursions'>[];
  wellnessCount: number;
  reviews: PublicReview[];
}

export default function HotelPage({ slugOverride }: {slugOverride?: string;}) {
  const params = useParams();
  const slug = slugOverride ?? params.slug;
  const [rawData, setData] = useState<HotelData | null>(null);
  const [loading, setLoading] = useState(true);
  const [search] = useSearchParams();
  const navigate = useNavigate();
  const [initialQuery] = useState(() => stayFromQuery(search));
  const [roomId, setRoomId] = useState(initialQuery?.roomId ?? '');
  const i18n = useHotelI18nState(rawData?.property ?? null);
  const { t } = i18n;
  const data = useMemo(() => rawData ? localizeHotel(rawData, i18n.tc) : null, [rawData, i18n.tc]);
  const property = data?.property ?? null;
  const location = useLocation();
  // Speaking paths per type (/hotel, /ferienwohnung, /gasthaus) – old paths and old addresses are forwarded
  const rightPath = property && !slugOverride ? propertyPath(property.slug, property.business_type) : null;
  useEffect(() => {
    if (rightPath && location.pathname !== rightPath && location.pathname.replace(/\/$/, '') !== rightPath) {
      navigate(`${rightPath}${location.search}${location.hash}`, { replace: true });
    }
  }, [rightPath, location.pathname, location.search, location.hash, navigate]);
  const [stay, setStay] = useState<Stay>(initialQuery?.stay ?? { checkIn: '', checkOut: '', guests: '2', children: '0' });
  const occupancy = useOccupancy(property?.id ?? '', roomId);
  const seoDescription = property ? property.seo_description || property.tagline || property.description?.slice(0, 160) || null : null;
  const canonical = property ? canonicalFor(property) : undefined;
  usePageMeta({
    title: property ? property.seo_title || (property.business_type === 'restaurant' || property.business_type === 'cafe' ? t('{name} – Tisch reservieren', { name: property.name }) : t('{name} – Direkt buchen', { name: property.name })) : 'Unterkunft',
    description: seoDescription,
    canonical,
    image: property ? mediaUrl(property.og_image_path) ?? mediaUrl(property.cover_path) : null,
    keywords: property?.seo_keywords,
    noindex: property?.seo_noindex ?? false,
    jsonLd: property ?
    {
      '@context': 'https://schema.org',
      '@type': property.business_type === 'restaurant' ? 'Restaurant' : property.business_type === 'cafe' ? 'CafeOrCoffeeShop' : property.business_type === 'apartment' ? 'LodgingBusiness' : 'Hotel',
      name: property.name,
      url: canonical,
      ...(seoDescription ? { description: seoDescription } : {}),
      ...(property.address ? { address: { '@type': 'PostalAddress', streetAddress: property.address, ...(cityFromAddress(property.address) ? { addressLocality: cityFromAddress(property.address) } : {}), addressCountry: 'DE' } } : {}),
      ...(property.latitude != null && property.longitude != null ? { geo: { '@type': 'GeoCoordinates', latitude: property.latitude, longitude: property.longitude } } : {}),
      ...(data && data.reviews.length ? { aggregateRating: { '@type': 'AggregateRating', ratingValue: Math.round(data.reviews.reduce((s, r) => s + Number(r.rating), 0) / data.reviews.length * 10) / 10, reviewCount: data.reviews.length, bestRating: 5, worstRating: 1 } } : {}),
      ...(property.phone ? { telephone: property.phone } : {}),
      ...(property.email ? { email: property.email } : {}),
      ...(mediaUrl(property.cover_path) ? { image: mediaUrl(property.cover_path) } : {}),
      checkinTime: property.check_in_time ?? undefined,
      checkoutTime: property.check_out_time ?? undefined
    } :
    null
  });

  useEffect(() => {
    if (!supabase || !slug) {
      setLoading(false);
      return;
    }
    const db = supabase;
    (async () => {
      const { data: p } = await loadPropertyBySlug(slug);
      if (!p) {
        setLoading(false);
        return;
      }
      const [rooms, plans, offers, slides, places, excursions, wellness, reviews] = await Promise.all([
      db.from('rooms').select('*').eq('property_id', p.id).eq('active', true).order('sort_order'),
      db.from('rate_plans').select('*').eq('property_id', p.id).eq('active', true).order('price_adjustment'),
      db.from('offers').select('*').eq('property_id', p.id).eq('active', true).order('sort_order'),
      db.from('property_images').select('*').eq('property_id', p.id).eq('kind', 'hero').order('sort_order'),
      db.from('property_places').select('*').eq('property_id', p.id).eq('active', true).order('sort_order'),
      db.from('property_excursions').select('*').eq('property_id', p.id).eq('active', true).order('sort_order').limit(10),
      db.from('wellness_offers').select('id', { count: 'exact', head: true }).eq('property_id', p.id).eq('active', true),
      db.from('property_reviews').select(PUBLIC_REVIEW_COLUMNS).eq('property_id', p.id).eq('status', 'approved').order('created_at', { ascending: false }).limit(100)]
      );
      setData({ property: p, rooms: rooms.data ?? [], plans: plans.data ?? [], offers: offers.data ?? [], slides: slides.data ?? [], places: places.data ?? [], excursions: excursions.data ?? [], wellnessCount: wellness.count ?? 0, reviews: (reviews.data ?? []) as PublicReview[] });
      setLoading(false);
    })();
  }, [slug]);

  const slides: Slide[] = useMemo(() => {
    if (!data) return [];
    const list = data.slides.map((s) => ({ id: s.id, src: mediaUrl(s.path) ?? houseImg, title: s.title, subtitle: s.subtitle }));
    if (list.length > 1) return list;
    // Weniger als 2 eigene Slider-Bilder: mit Titelbild und Beispielbildern auffüllen, damit der Slider durchläuft.
    const cover = mediaUrl(data.property.cover_path);
    const examples: Slide[] = data.property.business_type === 'apartment' ?
    [{ id: 'fallback-a1', src: apartmentLiving }, { id: 'fallback-a2', src: apartmentBalcony }, { id: 'fallback-3', src: fallback3 }] :
    [{ id: 'fallback-1', src: fallback1 }, { id: 'fallback-2', src: fallback2 }, { id: 'fallback-3', src: fallback3 }];
    const extra: Slide[] = [...(cover ? [{ id: 'cover', src: cover }] : []), ...examples];
    return [...list, ...extra];
  }, [data]);

  if (loading) return <FullPageSpinner />;

  if (!data || !property) {
    return (
      <div data-ev-id="ev_6af1ff20cd" className="min-h-screen bg-muted">
				<PublicHeader />
				<main data-ev-id="ev_57e11a0282" className="mx-auto max-w-xl px-5 py-20 text-center">
					<h1 data-ev-id="ev_9b508a5761" className="font-heading text-2xl font-bold">Unterkunft nicht gefunden</h1>
					<Link data-ev-id="ev_158f8dea68" to="/hotels" className="mt-4 inline-block font-semibold text-primary hover:underline">
						Alle Unterkünfte ansehen
					</Link>
				</main>
			</div>);

  }

  if (property.business_type === 'restaurant' || property.business_type === 'cafe') {
    return <RestaurantPage property={property} slides={data.slides} places={data.places} excursions={data.excursions} onDomain={!!slugOverride} i18n={i18n} />;
  }

  const brandStyle = {
    ...(HEX.test(property.brand_color) ? { '--color-primary': property.brand_color } : {}),
    ...(HEX.test(property.accent_color) ? { '--color-accent': property.accent_color, '--color-ring': property.accent_color } : {})
  } as CSSProperties;

  const checkoutPath = hotelPaths(property.slug, !!slugOverride, property.business_type).checkout;
  const openCheckout = () => navigate(`${checkoutPath}?${stayToQuery(stay, roomId)}`);
  const minPrice = data.rooms.length ? Math.min(...data.rooms.map((r) => Number(r.base_price))) : Number(property.price_per_night);
  const parking = `${property.has_parking ? t('Parkplätze vor Ort') : t('Keine Parkplätze vor Ort')}${property.parking_info ? ` – ${property.parking_info}` : ''}`;
  const facts = [
  { icon: Clock, label: t('Check-in / Check-out'), value: t('ab {from} · bis {to} Uhr', { from: property.check_in_time ?? '15:00', to: property.check_out_time ?? '11:00' }) },
  { icon: Car, label: t('Parken'), value: parking },
  {
    icon: CarTaxiFront,
    label: t('Transfer'),
    value: property.transfer_available ?
    `${t('Transfer wird angeboten')}${property.transfer_info ? ` – ${property.transfer_info}` : ''}` :
    `${t('Kein Transfer angeboten')}${property.transfer_info ? ` – ${property.transfer_info}` : ''}`
  },
  {
    icon: Bus,
    label: t('ÖPNV'),
    value: property.public_transport_available ?
    `${t('ÖPNV vor Ort erreichbar')}${property.public_transport_info ? ` – ${property.public_transport_info}` : ''}` :
    `${t('Kein ÖPNV in der Nähe')}${property.public_transport_info ? ` – ${property.public_transport_info}` : ''}`
  },
  property.wifi_available ?
  { icon: Wifi, label: t('WLAN'), value: property.wifi_info || t('WLAN verfügbar') } :
  { icon: WifiOff, label: t('WLAN'), value: t('Kein WLAN verfügbar') },
  {
    icon: UtensilsCrossed,
    label: t('Verpflegung'),
    value: mealOptions(property).length ?
    mealOptions(property).map((m) => `${t(m.label)} ${formatEuro(m.price)}`).join(' · ') + ` ${t('(p. P./Nacht)')}` :
    t('Keine Verpflegung angeboten')
  },
  ...(property.address ? [{ icon: MapPin, label: t('Adresse'), value: property.address }] : []),
  ...(property.phone ? [{ icon: Phone, label: t('Telefon'), value: property.phone }] : []),
  ...(property.email ? [{ icon: Mail, label: t('E-Mail'), value: property.email }] : [])];


  return (
    <HotelI18nProvider value={i18n}>
    <div data-ev-id="ev_b6adceec3e" className="min-h-screen bg-muted font-sans text-ink antialiased" style={brandStyle}>
			<PublicHeader brand={{ logo: mediaUrl(property.logo_path), name: property.name, href: hotelPaths(property.slug, !!slugOverride, property.business_type).hotel, links: property.wellness_enabled ? [{ label: t('Wellness'), href: hotelPaths(property.slug, !!slugOverride, property.business_type).wellness }] : undefined }} />
			{property.verification_status !== 'approved' &&
        <p data-ev-id="ev_21ada3a711" role="status" className="bg-amber-50 px-5 py-3 text-center text-sm font-medium text-amber-900">
					{t('Vorschau: Diese Seite ist noch nicht freigegeben und für Gäste nicht sichtbar.')}
				</p>
        }
			<HeroSlider
          slides={slides}
          name={property.name}
          tagline={property.tagline}
          logo={mediaUrl(property.logo_path)}
          priceLine={t('ab {price} pro Nacht', { price: formatEuro(minPrice) })}>
        {property.wellness_enabled &&
          <Link data-ev-id="ev_1704b334e8" to={hotelPaths(property.slug, !!slugOverride, property.business_type).wellness} className="inline-flex min-h-11 items-center gap-2 self-start rounded-md bg-white/15 px-4 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/30">
            <Sparkles className="h-4 w-4" aria-hidden="true" /> {t('Wellnessangebote ansehen')} <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          }
        <HeroBookingBar rooms={data.rooms} roomId={roomId} onRoomChange={setRoomId} stay={stay} onStayChange={setStay} occupancy={occupancy} ctaLabel={property.booking_cta_label} childrenAllowed={property.children_allowed} childMaxAge={property.children_max_age} onBook={openCheckout} />
      </HeroSlider>
      

			{property.business_type === 'apartment' &&
        <div data-ev-id="ev_c8be13f7a5" className="mx-auto max-w-7xl px-5 pt-10 lg:px-8">
					<ApartmentIntro
            name={property.name}
            image={mediaUrl(property.cover_path)}
            priceLine={t('ab {price} pro Nacht', { price: formatEuro(minPrice) })}
            onBook={openCheckout} />
				</div>
        }
			<main data-ev-id="ev_5237e23a07" className="mx-auto grid max-w-7xl gap-8 px-5 py-10 lg:grid-cols-[1fr_26rem] lg:px-8">
				<div data-ev-id="ev_384a665c69" className="flex min-w-0 flex-col gap-10">
					<section data-ev-id="ev_85fde896a1" className={`${cardCls} flex flex-col gap-6 p-6 sm:p-8`}>
						<div data-ev-id="ev_742252627c" className="max-w-3xl">
							<h2 data-ev-id="ev_03bc05c52c" className="font-heading text-2xl font-semibold text-balance">{t('Willkommen')}</h2>
							<p data-ev-id="ev_064f059bdd" className="mt-3 leading-relaxed whitespace-pre-line text-ink/85 text-pretty">
								{property.description || t('Schön, dass Sie da sind. Buchen Sie Ihren Aufenthalt im {name} direkt und ohne Umwege.', { name: property.name })}
							</p>
						</div>
						<dl data-ev-id="ev_cc830418be" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
							{facts.map((f) =>
                  <div data-ev-id="ev_ecafdc22bb" key={f.label} className="flex gap-3 rounded-lg border border-border bg-muted/50 p-4">
									<span data-ev-id="ev_fact_icon01" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
										<f.icon className="h-[18px] w-[18px]" aria-hidden="true" />
									</span>
									<div data-ev-id="ev_2a53d30aeb" className="min-w-0">
										<dt data-ev-id="ev_262e401e66" className="text-xs font-medium text-muted-foreground">{f.label}</dt>
										<dd data-ev-id="ev_bdc2050e9f" className="mt-0.5 text-sm leading-snug font-medium break-words text-pretty">{f.value}</dd>
									</div>
								</div>
                  )}
						</dl>
						<div data-ev-id="ev_7007069c01" className="grid gap-4 md:grid-cols-[1fr_auto] md:items-end">
						<WeatherWidget property={property} />
						{mediaUrl(property.menu_path) &&
                <a data-ev-id="ev_3199fb49dd" href={mediaUrl(property.menu_path) ?? '#'} target="_blank" rel="noopener" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-border px-5 text-sm font-semibold text-primary hover:bg-muted">
								<FileText className="h-4 w-4" aria-hidden="true" /> {t('Speisekarte ansehen')}
							</a>
                }
						</div>
					</section>
					<PropertyGallery property={property} />
					<HotelTexts property={property} />
          <OccupancyCalendar occupancy={occupancy} stay={stay} onStayChange={setStay} roomName={data.rooms.find((r) => r.id === roomId)?.name ?? null} />
					<HotelRooms rooms={data.rooms} plans={data.plans} selectedId={roomId} onSelect={setRoomId} />
					<HotelOffers offers={data.offers} />
					<HotelWellnessTeaser property={property} href={hotelPaths(property.slug, !!slugOverride, property.business_type).wellness} count={data.wellnessCount} />
					<HotelExcursions excursions={data.excursions} name={property.name} />
					<HotelReviews reviews={data.reviews} name={property.name} />
					<HotelLocation property={property} places={data.places} />
					<HotelContactForm property={property} />
				</div>
				<aside data-ev-id="ev_47ca7a6d14" className="flex flex-col gap-4 lg:sticky lg:top-6 lg:self-start">
					<Link data-ev-id="ev_b860340973" to={`${checkoutPath}?${stayToQuery(stay, roomId)}`} className="flex min-h-12 items-center justify-between gap-3 rounded-xl bg-primary px-5 py-3 text-primary-foreground shadow-sm transition hover:bg-primary/90">
						<span data-ev-id="ev_917926dbdc">
							<span data-ev-id="ev_70a6bdd0d3" className="block font-semibold">{t('Schritt für Schritt buchen')}</span>
							<span data-ev-id="ev_00bb844a7a" className="block text-xs opacity-80">{t('Zeitraum, Zimmer, Verpflegung, Daten, Übersicht')}</span>
						</span>
						<ArrowRight className="h-5 w-5 shrink-0" aria-hidden="true" />
					</Link>
					<HotelBookingForm property={property} rooms={data.rooms} plans={data.plans} offers={data.offers} roomId={roomId} onRoomChange={setRoomId} stay={stay} onStayChange={setStay} occupancy={occupancy} originals={rawData ?? undefined} />
					<AcceptedPayments property={property} tone="card" />
				</aside>
			</main>

			<HotelFooter property={property} />

			{property.chatbot_enabled && <FaqChatbot property={property} />}
		</div>
    </HotelI18nProvider>);

}