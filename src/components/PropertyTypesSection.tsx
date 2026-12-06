import { Link } from 'react-router';
import { ArrowRight, BedDouble, Check, Coffee, Home, UtensilsCrossed } from 'lucide-react';
import { SectionHeading } from '@/components/SectionHeading';
import hotelImg from '@/assets/generated/hero-fallback-1.webp';
import apartmentImg from '@/assets/generated/apartment-living.webp';
import restaurantImg from '@/assets/generated/restaurant-hero.webp';
import cafeImg from '@/assets/generated/cafe-hero.webp';

const types = [
{
  icon: BedDouble,
  title: 'Hotels & Pensionen',
  image: hotelImg,
  alt: 'Alpenhotel mit Holzbalkonen im Abendlicht',
  points: ['Zimmer & Kategorien mit Live-Verfügbarkeit', 'Online-Zahlung mit Rechnung als PDF', 'Wellness, Angebote & Gästebewertungen'],
  cta: 'Hotels ansehen',
  href: '/hotels',
  signup: '/registrieren?typ=hotel'
},
{
  icon: Home,
  title: 'Ferienwohnungen',
  image: apartmentImg,
  alt: 'Helle Ferienwohnung mit offener Küche und Bergblick',
  points: ['Wohnungen & Apartments direkt buchbar', 'Belegungskalender & Online-Zahlung', 'Eigene Startseite mit Buchungsaufruf'],
  cta: 'Ferienwohnungen ansehen',
  href: '/ferienwohnungen',
  signup: '/registrieren?typ=ferienwohnung'
},
{
  icon: UtensilsCrossed,
  title: 'Gasthäuser & Wirtschaften',
  image: restaurantImg,
  alt: 'Gemütliche Gaststube mit gedeckten Tischen',
  points: ['Tischreservierung, sofort bestätigt', 'Öffnungszeiten & Speisekarte', 'No-Show-Schutz & Tagesübersicht'],
  cta: 'Gasthäuser ansehen',
  href: '/gasthaeuser',
  signup: '/registrieren?typ=gasthaus'
},
{
  icon: Coffee,
  title: 'Cafés',
  image: cafeImg,
  alt: 'Gemütliches Café mit Holztischen, Cappuccino und Kuchen',
  points: ['Tischreservierung, sofort bestätigt', 'Öffnungszeiten & Karte als PDF', 'No-Show-Schutz & Tagesübersicht'],
  cta: 'Cafés ansehen',
  href: '/cafes',
  signup: '/registrieren?typ=cafe'
}];


/** Start page: one booking system for hotels, holiday apartments and inns. */
export function PropertyTypesSection() {
  return (
    <section data-ev-id="ev_3d6339a75b" id="buchungsportal" className="scroll-mt-16 py-24 lg:py-32">
			<div data-ev-id="ev_cb2a85bfb6" className="mx-auto max-w-7xl px-5 lg:px-8">
				<SectionHeading
          eyebrow="Buchungssystem"
          title="Ein Buchungssystem für Hotels, Ferienwohnungen, Gasthäuser und Cafés"
          highlight="Hotels, Ferienwohnungen, Gasthäuser und Cafés"
          intro="Ob Übernachtung oder Tischreservierung: Gäste buchen direkt beim Gastgeber – ohne Portalgebühren. Jeder Betrieb erhält eine eigene Seite im eigenen Design." />
        

				<ul data-ev-id="ev_bf2225e4b5" className="mt-14 grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
					{types.map((t) =>
          <li data-ev-id="ev_cc30cce32a" key={t.title} className="group flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-sm">
							<Link data-ev-id="ev_201ee5c887" to={t.href} className="relative block aspect-[16/10] overflow-hidden" tabIndex={-1} aria-hidden="true">
								<img data-ev-id="ev_eab9b0d863" src={t.image} alt={t.alt} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]" />
								<span data-ev-id="ev_97590fa30e" className="absolute left-4 top-4 grid h-11 w-11 place-items-center rounded-md bg-white/90 text-primary shadow">
									<t.icon className="h-5 w-5" aria-hidden="true" />
								</span>
							</Link>
							<div data-ev-id="ev_7afd3d2eaa" className="flex flex-1 flex-col gap-4 p-6">
								<h3 data-ev-id="ev_7abb11c204" className="font-heading text-xl font-semibold text-ink">{t.title}</h3>
								<ul data-ev-id="ev_16168ace60" className="flex flex-col gap-2">
									{t.points.map((p) =>
                <li data-ev-id="ev_cb9162c16a" key={p} className="flex gap-2 text-sm text-muted-foreground">
											<Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" /> {p}
										</li>
                )}
								</ul>
								<div data-ev-id="ev_ec342efacb" className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-2 pt-2">
									<Link data-ev-id="ev_b9805411ef" to={t.href} className="btn-aura inline-flex min-h-11 items-center gap-2 rounded-xl px-5 text-sm font-semibold">
										{t.cta} <ArrowRight className="h-4 w-4" aria-hidden="true" />
									</Link>
									<Link data-ev-id="ev_7728184d44" to={t.signup} className="text-sm font-semibold text-primary hover:underline">
										Betrieb registrieren
									</Link>
								</div>
							</div>
						</li>
          )}
				</ul>
			</div>
		</section>);

}