import { useMemo, useState } from 'react';
import { MapPin, Navigation } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/helpers';
import { LeafletMap, type MapMarker } from '@/components/LeafletMap';
import { btnPrimary, cardCls } from '@/lib/ui';
import { PLACE_CATEGORIES, categoryOf, distanceKm, formatDistance, routeUrl, travelHint } from '@/lib/places';
import { useHotelI18n } from '@/contexts/HotelI18nContext';
import { TransitLinks } from '@/components/hotel/TransitLinks';

type Property = Tables<'properties'>;
type Place = Tables<'property_places'>;

export function HotelLocation({ property, places }: {property: Property;places: Place[];}) {
  const { t, locale } = useHotelI18n();
  const [active, setActive] = useState<string | null>(null);
  const lat = property.latitude;
  const lng = property.longitude;

  const withDistance = useMemo(
    () =>
    lat == null || lng == null ?
    [] :
    places.map((p) => ({ ...p, km: distanceKm(lat, lng, p.latitude, p.longitude) })).sort((a, b) => a.km - b.km),
    [places, lat, lng]
  );

  if (lat == null || lng == null) return null;

  const brand = /^#[0-9a-fA-F]{6}$/.test(property.brand_color) ? property.brand_color : '#0e3b43';
  const markers: MapMarker[] = [
  { id: 'hotel', lat, lng, color: brand, label: property.name, main: true },
  ...withDistance.map((p) => ({ id: p.id, lat: p.latitude, lng: p.longitude, color: categoryOf(p.category).color, label: `${p.name} · ${formatDistance(p.km, locale)}` }))];

  const groups = PLACE_CATEGORIES.map((c) => ({ cat: c, items: withDistance.filter((p) => p.category === c.id) })).filter((g) => g.items.length);

  return (
    <section data-ev-id="ev_0bb9c3a9b8" className={`${cardCls} flex flex-col gap-5 p-6`} aria-labelledby="location-title">
			<div data-ev-id="ev_fa6016e7b6" className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
				<div data-ev-id="ev_b2d00dfe9f">
					<h2 data-ev-id="ev_18a017ee83" id="location-title" className="font-heading text-xl font-semibold">
						{t('Lage & Umgebung')}
					</h2>
					{property.address &&
          <p data-ev-id="ev_1d1f648ed6" className="mt-1 flex items-start gap-1.5 text-sm text-muted-foreground">
							<MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" /> {property.address}
						</p>
          }
				</div>
				<a data-ev-id="ev_1fc6c65c48" href={routeUrl(lat, lng)} target="_blank" rel="noopener" className={`${btnPrimary} self-start`}>
					<Navigation className="h-4 w-4" aria-hidden="true" /> {t('Route planen')}
				</a>
			</div>

			<LeafletMap center={[lat, lng]} markers={markers} activeId={active} onMarkerClick={setActive} label={t('Karte: Lage von {name} und Orte in der Umgebung', { name: property.name })} className="h-72 sm:h-96" />

			{property.directions_info &&
      <div data-ev-id="ev_a2e550bb74" className="rounded-lg bg-muted p-4">
					<h3 data-ev-id="ev_3f91a7503d" className="font-semibold">{t('Anfahrt')}</h3>
					<p data-ev-id="ev_89f69481cc" className="mt-1 text-sm leading-relaxed whitespace-pre-line text-pretty text-ink/85">{property.directions_info}</p>
				</div>
      }

			<TransitLinks property={property} />

			{groups.length > 0 &&
      <div data-ev-id="ev_deefc876b9" className="grid gap-6 sm:grid-cols-2">
					{groups.map(({ cat, items }) =>
        <div data-ev-id="ev_9e26c1e2b6" key={cat.id}>
							<h3 data-ev-id="ev_91022720f8" className="flex items-center gap-2 font-semibold">
								<span data-ev-id="ev_8269a1bf6c" className="flex h-7 w-7 items-center justify-center rounded-md text-white" style={{ background: cat.color }}>
									<cat.icon className="h-4 w-4" aria-hidden="true" />
								</span>
								{t(cat.label)}
							</h3>
							<ul data-ev-id="ev_b97342bd3e" className="mt-2 flex flex-col">
								{items.map((p) =>
            <li data-ev-id="ev_1189bd5172" key={p.id}>
										<button data-ev-id="ev_e6b471c880"
              type="button"
              onClick={() => setActive(p.id)}
              aria-pressed={active === p.id}
              className={`flex w-full items-baseline justify-between gap-3 rounded-md px-2 py-2 text-left text-sm transition hover:bg-muted ${active === p.id ? 'bg-muted' : ''}`}>
                
											<span data-ev-id="ev_7f2ae90cbb" className="min-w-0">
												<span data-ev-id="ev_62191775d1" className="block font-medium text-ink">{p.name}</span>
												{p.description && <span data-ev-id="ev_67b5898b93" className="block text-xs text-muted-foreground">{p.description}</span>}
											</span>
											<span data-ev-id="ev_1fe25a68e7" className="shrink-0 text-right">
												<span data-ev-id="ev_03112479f4" className="block font-semibold text-ink">{formatDistance(p.km, locale)}</span>
												<span data-ev-id="ev_65f0747140" className="block text-xs text-muted-foreground">{travelHint(p.km, t)}</span>
											</span>
										</button>
									</li>
            )}
							</ul>
						</div>
        )}
				</div>
      }
			<p data-ev-id="ev_ff73e6e53e" className="text-xs text-muted-foreground">{t('Entfernungen in Luftlinie, Zeitangaben geschätzt.')}</p>
		</section>);

}