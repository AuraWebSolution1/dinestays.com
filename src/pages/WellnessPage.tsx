import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { Link, useParams } from 'react-router';
import { ArrowLeft, CalendarCheck, Clock, Mail, Phone, Timer } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/helpers';
import { supabase } from '@/integrations/supabase/client';
import { loadPropertyBySlug } from '@/lib/property-lookup';
import { PublicHeader } from '@/components/PublicHeader';
import { HotelFooter } from '@/components/hotel/HotelFooter';
import { FullPageSpinner } from '@/components/ui-bits';
import { HotelI18nProvider, useHotelI18nState } from '@/contexts/HotelI18nContext';
import { localizeProperty } from '@/lib/hotel-i18n';
import { hotelPaths } from '@/lib/booking';
import { mediaUrl } from '@/lib/media';
import { formatEuro } from '@/lib/format';
import { cardCls } from '@/lib/ui';
import { canonicalFor } from '@/lib/domains';
import { usePageMeta } from '@/hooks/use-page-meta';
import { WELLNESS_CATEGORIES, wellnessCategory } from '@/lib/wellness';
import wellnessHero from '@/assets/generated/wellness-hero.webp';

const HEX = /^#[0-9a-fA-F]{6}$/;
type Offer = Tables<'wellness_offers'>;

/** Separate wellness page linked from the hotel page. */
export default function WellnessPage({ slugOverride }: {slugOverride?: string;}) {
  const params = useParams();
  const slug = slugOverride ?? params.slug;
  const [rawProperty, setProperty] = useState<Tables<'properties'> | null>(null);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [loading, setLoading] = useState(true);
  const i18n = useHotelI18nState(rawProperty);
  const { t, tc } = i18n;
  const property = useMemo(() => rawProperty ? localizeProperty(rawProperty, tc) : null, [rawProperty, tc]);

  const title = property ? property.wellness_title || t('Wellness & Spa') : 'Wellness';
  const canonical = property ? `${canonicalFor(property).replace(/\/$/, '')}/wellness` : undefined;
  usePageMeta({
    title: property ? `${title} – ${property.name}`.slice(0, 60) : 'Wellness',
    description: property?.wellness_intro?.slice(0, 155) ?? null,
    canonical,
    image: property ? mediaUrl(property.wellness_cover_path) : null
  });

  useEffect(() => {
    if (!supabase || !slug) {
      setLoading(false);
      return;
    }
    const db = supabase;
    (async () => {
      const { data: p } = await loadPropertyBySlug(slug);
      if (p) {
        const { data } = await db.from('wellness_offers').select('*').eq('property_id', p.id).eq('active', true).order('sort_order');
        setOffers(data ?? []);
      }
      setProperty(p ?? null);
      setLoading(false);
    })();
  }, [slug]);

  const groups = useMemo(
    () => WELLNESS_CATEGORIES.map((c) => ({ ...c, items: offers.filter((o) => wellnessCategory(o.category).id === c.id) })).filter((g) => g.items.length),
    [offers]
  );

  if (loading) return <FullPageSpinner />;

  if (!property || !property.wellness_enabled) {
    return (
      <div data-ev-id="ev_c7415b9890" className="min-h-screen bg-muted">
				<PublicHeader />
				<main data-ev-id="ev_b1f611e839" className="mx-auto max-w-xl px-5 py-20 text-center">
					<h1 data-ev-id="ev_1899914bbb" className="font-heading text-2xl font-bold">Wellnessbereich nicht verfügbar</h1>
					<Link data-ev-id="ev_31b49a0517" to={property ? hotelPaths(property.slug, !!slugOverride, property.business_type).hotel : '/hotels'} className="mt-4 inline-block font-semibold text-primary hover:underline">
						Zurück zur Unterkunft
					</Link>
				</main>
			</div>);

  }

  const paths = hotelPaths(property.slug, !!slugOverride, property.business_type);
  const brandStyle = {
    ...(HEX.test(property.brand_color) ? { '--color-primary': property.brand_color } : {}),
    ...(HEX.test(property.accent_color) ? { '--color-accent': property.accent_color, '--color-ring': property.accent_color } : {})
  } as CSSProperties;
  const cover = mediaUrl(property.wellness_cover_path) ?? wellnessHero;

  return (
    <HotelI18nProvider value={i18n}>
			<div data-ev-id="ev_6373b97950" className="min-h-screen bg-muted font-sans text-ink antialiased" style={brandStyle}>
				<PublicHeader
          brand={{
            logo: mediaUrl(property.logo_path),
            name: property.name,
            href: paths.hotel,
            links: [
            { label: t('Hotel'), href: paths.hotel },
            { label: t('Wellness'), href: paths.wellness }]

          }} />
        

				<section data-ev-id="ev_d8c428dcb5" className="relative isolate overflow-hidden">
					<img data-ev-id="ev_f2e40d586d" src={cover} alt={title} className="absolute inset-0 -z-10 h-full w-full object-cover" />
					<div data-ev-id="ev_9e145cc7b4" className="absolute inset-0 -z-10 bg-gradient-to-t from-black/75 via-black/35 to-black/10" aria-hidden="true" />
					<div data-ev-id="ev_55206419ff" className="mx-auto flex min-h-[22rem] max-w-7xl flex-col justify-end gap-4 px-5 py-12 text-white md:min-h-[28rem] lg:px-8">
						<Link data-ev-id="ev_0165412681" to={paths.hotel} className="inline-flex items-center gap-1.5 self-start text-sm font-medium text-white/85 hover:text-white">
							<ArrowLeft className="h-4 w-4" aria-hidden="true" /> {property.name}
						</Link>
						<h1 data-ev-id="ev_d8fda37e01" className="max-w-3xl font-heading text-4xl font-bold tracking-tight text-balance md:text-5xl">{title}</h1>
						{property.wellness_hours &&
            <p data-ev-id="ev_72416ddfb1" className="flex items-center gap-2 text-white/90">
								<Clock className="h-4 w-4 shrink-0" aria-hidden="true" /> {property.wellness_hours}
							</p>
            }
					</div>
				</section>

				<main data-ev-id="ev_8a6280a187" className="mx-auto grid max-w-7xl gap-8 px-5 py-10 lg:grid-cols-[1fr_22rem] lg:px-8">
					<div data-ev-id="ev_e3ad272f44" className="flex min-w-0 flex-col gap-10">
						{property.wellness_intro &&
            <section data-ev-id="ev_904857e7a7" className={`${cardCls} p-6`}>
								<p data-ev-id="ev_b568b68d09" className="leading-relaxed whitespace-pre-line text-ink/85 text-pretty">{property.wellness_intro}</p>
							</section>
            }

						{groups.length === 0 ?
            <p data-ev-id="ev_4c19e4198c" className={`${cardCls} p-6 text-center text-muted-foreground`}>{t('Das Wellnessangebot wird gerade zusammengestellt.')}</p> :

            groups.map((g) =>
            <section data-ev-id="ev_65c5d70510" key={g.id} aria-labelledby={`w-${g.id}`} className="flex flex-col gap-4">
									<h2 data-ev-id="ev_b38ac00f6c" id={`w-${g.id}`} className="flex items-center gap-2 font-heading text-2xl font-bold tracking-tight">
										<g.icon className="h-5 w-5 text-primary" aria-hidden="true" /> {t(g.label)}
									</h2>
									<ul data-ev-id="ev_bf0b9cba96" className="grid gap-5 sm:grid-cols-2">
										{g.items.map((o) =>
                <WellnessCard key={o.id} offer={o} />
                )}
									</ul>
								</section>
            )
            }
					</div>

					<aside data-ev-id="ev_5a86a70ea3" className="flex flex-col gap-4 lg:sticky lg:top-6 lg:self-start">
						<div data-ev-id="ev_be74d8e9ce" className={`${cardCls} flex flex-col gap-4 p-5`}>
							<h2 data-ev-id="ev_26f8ebde12" className="font-heading text-lg font-semibold">{t('Anwendung reservieren')}</h2>
							<p data-ev-id="ev_9ce8ff76f1" className="text-sm text-ink/75 text-pretty">{t('Buchen Sie Ihren Aufenthalt und reservieren Sie Ihre Wunschanwendung direkt bei uns.')}</p>
							<Link data-ev-id="ev_65be240253" to={paths.checkout} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90">
								<CalendarCheck className="h-4 w-4" aria-hidden="true" /> {t('Aufenthalt buchen')}
							</Link>
							{property.phone &&
              <a data-ev-id="ev_6747aafe31" href={`tel:${property.phone.replace(/\s/g, '')}`} className="flex items-center gap-2 text-sm font-medium hover:text-primary">
									<Phone className="h-4 w-4 text-primary" aria-hidden="true" /> {property.phone}
								</a>
              }
							{property.email &&
              <a data-ev-id="ev_52aa01159c" href={`mailto:${property.email}`} className="flex items-center gap-2 break-all text-sm font-medium hover:text-primary">
									<Mail className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" /> {property.email}
								</a>
              }
						</div>
					</aside>
				</main>

				<HotelFooter property={property} />
			</div>
		</HotelI18nProvider>);

}

function WellnessCard({ offer }: {offer: Offer;}) {
  const img = mediaUrl(offer.image_path);
  const cat = wellnessCategory(offer.category);
  return (
    <li data-ev-id="ev_f7d5efefee" className={`${cardCls} group flex flex-col overflow-hidden`}>
			<div data-ev-id="ev_73d9e30bbc" className="aspect-[16/10] overflow-hidden bg-secondary">
				{img ?
        <img data-ev-id="ev_183707fe06" src={img} alt={offer.name} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]" /> :

        <div data-ev-id="ev_8d6893cb35" className="grid h-full w-full place-items-center text-primary">
						<cat.icon className="h-9 w-9" aria-hidden="true" />
					</div>
        }
			</div>
			<div data-ev-id="ev_eb5207b756" className="flex flex-1 flex-col gap-2 p-5">
				<h3 data-ev-id="ev_2ffbc92b28" className="font-heading text-lg font-semibold text-balance">{offer.name}</h3>
				{offer.description && <p data-ev-id="ev_2d09e0ec89" className="text-sm leading-relaxed whitespace-pre-line text-ink/80 text-pretty">{offer.description}</p>}
				<div data-ev-id="ev_9b7a1fe71b" className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-3 text-sm">
					{offer.duration_minutes ?
          <span data-ev-id="ev_bd3f517270" className="flex items-center gap-1.5 text-muted-foreground">
							<Timer className="h-4 w-4" aria-hidden="true" /> {offer.duration_minutes} Min.
						</span> :

          <span data-ev-id="ev_2d72b887ef" />
          }
					{offer.price !== null && <strong data-ev-id="ev_7777a4314e" className="font-heading text-base">{formatEuro(offer.price)}</strong>}
				</div>
			</div>
		</li>);

}