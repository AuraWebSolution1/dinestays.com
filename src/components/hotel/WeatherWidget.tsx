import { useEffect, useState } from 'react';
import { Cloud, CloudDrizzle, CloudFog, CloudLightning, CloudRain, CloudSnow, CloudSun, Droplets, Sun, Wind, type LucideIcon } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/helpers';
import { ConsentGate } from '@/components/ConsentGate';
import { useHotelI18n } from '@/contexts/HotelI18nContext';

type Property = Pick<Tables<'properties'>, 'latitude' | 'longitude' | 'address' | 'weather_location' | 'weather_latitude' | 'weather_longitude'>;

interface Weather {
  temp: number;
  code: number;
  wind: number;
  humidity: number;
  days: {date: string;max: number;min: number;code: number;}[];
}

/** WMO weather codes → icon + German label (translated via t()). */
function describe(code: number): {icon: LucideIcon;label: string;} {
  if (code === 0) return { icon: Sun, label: 'Sonnig' };
  if (code <= 2) return { icon: CloudSun, label: 'Leicht bewölkt' };
  if (code === 3) return { icon: Cloud, label: 'Bewölkt' };
  if (code <= 48) return { icon: CloudFog, label: 'Nebel' };
  if (code <= 57) return { icon: CloudDrizzle, label: 'Nieselregen' };
  if (code <= 67 || code >= 80 && code <= 82) return { icon: CloudRain, label: 'Regen' };
  if (code <= 77 || code === 85 || code === 86) return { icon: CloudSnow, label: 'Schnee' };
  return { icon: CloudLightning, label: 'Gewitter' };
}

async function geocodeName(q: string): Promise<[number, number] | null> {
  const r = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=1&language=de&format=json`);
  const j = await r.json();
  const hit = j?.results?.[0];
  return hit ? [hit.latitude, hit.longitude] : null;
}

/** Priority: weather coordinates from the profile → weather place name → map location → city from address. */
async function locate(p: Property): Promise<[number, number] | null> {
  if (p.weather_latitude != null && p.weather_longitude != null) return [p.weather_latitude, p.weather_longitude];
  const name = p.weather_location?.trim();
  if (name) {
    const hit = await geocodeName(name);
    if (hit) return hit;
  }
  if (p.latitude != null && p.longitude != null) return [p.latitude, p.longitude];
  const q = p.address?.split(',').pop()?.replace(/\d{4,5}/, '').trim();
  return q ? geocodeName(q) : null;
}

function WeatherInner({ property }: {property: Property;}) {
  const { t, lang } = useHotelI18n();
  const [data, setData] = useState<Weather | null>(null);
  const [failed, setFailed] = useState(false);
  const { latitude, longitude, address, weather_location, weather_latitude, weather_longitude } = property;

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const pos = await locate({ latitude, longitude, address, weather_location, weather_latitude, weather_longitude });
        if (!pos) throw new Error('no location');
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${pos[0]}&longitude=${pos[1]}&current=temperature_2m,weather_code,wind_speed_10m,relative_humidity_2m&daily=weather_code,temperature_2m_max,temperature_2m_min&forecast_days=4&timezone=auto`;
        const j = await (await fetch(url)).json();
        if (!active) return;
        setData({
          temp: j.current.temperature_2m,
          code: j.current.weather_code,
          wind: j.current.wind_speed_10m,
          humidity: j.current.relative_humidity_2m,
          days: (j.daily.time as string[]).slice(1).map((d, i) => ({ date: d, max: j.daily.temperature_2m_max[i + 1], min: j.daily.temperature_2m_min[i + 1], code: j.daily.weather_code[i + 1] }))
        });
      } catch {
        if (active) setFailed(true);
      }
    })();
    return () => {
      active = false;
    };
  }, [latitude, longitude, address, weather_location, weather_latitude, weather_longitude]);

  if (failed) return null;
  if (!data) return <div data-ev-id="ev_4a781d738a" className="h-36 animate-pulse rounded-lg bg-muted" aria-label={t('Wetter wird geladen')} />;

  const now = describe(data.code);
  const locales: Record<string, string> = { de: 'de-DE', en: 'en-GB', it: 'it-IT', nl: 'nl-NL' };
  const locale = locales[String(lang)] ?? 'de-DE';
  return (
    <div data-ev-id="ev_c69d130bf9" className="rounded-lg bg-gradient-to-br from-primary to-primary/80 p-4 text-primary-foreground">
			<div data-ev-id="ev_d1a77d9159" className="flex items-center justify-between gap-3">
				<div data-ev-id="ev_a968672518">
					<p data-ev-id="ev_3b6e3d2383" className="text-xs font-semibold uppercase tracking-wide opacity-80">{t('Live-Wetter vor Ort')}{weather_location?.trim() ? ` · ${weather_location.trim()}` : ''}</p>
					<p data-ev-id="ev_d2c0cb363d" className="mt-1 font-heading text-4xl font-bold">{Math.round(data.temp)}°</p>
					<p data-ev-id="ev_02a848dbfe" className="text-sm font-medium">{t(now.label)}</p>
				</div>
				<now.icon className="h-14 w-14 opacity-90" aria-hidden="true" />
			</div>
			<div data-ev-id="ev_81ff8c4dc7" className="mt-2 flex gap-4 text-xs opacity-90">
				<span data-ev-id="ev_9010d90a37" className="flex items-center gap-1"><Wind className="h-3.5 w-3.5" aria-hidden="true" /> {Math.round(data.wind)} km/h</span>
				<span data-ev-id="ev_22ec85a2f6" className="flex items-center gap-1"><Droplets className="h-3.5 w-3.5" aria-hidden="true" /> {data.humidity} %</span>
			</div>
			<ul data-ev-id="ev_e77ceea60b" className="mt-3 grid grid-cols-3 gap-2 border-t border-white/20 pt-3">
				{data.days.map((d) => {
          const w = describe(d.code);
          return (
            <li data-ev-id="ev_81e795161c" key={d.date} className="flex flex-col items-center gap-1 text-center">
							<span data-ev-id="ev_1926177fe9" className="text-xs font-semibold">{new Date(`${d.date}T12:00:00`).toLocaleDateString(locale, { weekday: 'short' })}</span>
							<w.icon className="h-5 w-5" aria-label={t(w.label)} />
							<span data-ev-id="ev_0935303ceb" className="text-xs">{Math.round(d.max)}° / <span data-ev-id="ev_7734197c7b" className="opacity-75">{Math.round(d.min)}°</span></span>
						</li>);

        })}
			</ul>
		</div>);

}

/** Live weather at the business location (Open-Meteo, loads only after consent). */
export function WeatherWidget({ property }: {property: Property;}) {
  const hasPlace = property.weather_latitude != null || !!property.weather_location?.trim() || property.latitude != null || !!property.address;
  if (!hasPlace) return null;
  return (
    <ConsentGate service="Open-Meteo" className="min-h-36">
			<WeatherInner property={property} />
		</ConsentGate>);

}