import { useState } from 'react';
import { CloudSun, Loader2, MapPin, Search } from 'lucide-react';
import { btnSecondary, cardCls, inputCls, labelCls } from '@/lib/ui';

export interface WeatherLocationValue {
  weather_location: string;
  weather_latitude: string;
  weather_longitude: string;
}

interface Hit {
  id: number;
  name: string;
  admin1?: string;
  country?: string;
  latitude: number;
  longitude: number;
}

const round = (n: number) => String(Math.round(n * 1e5) / 1e5);

/** Company profile: place name or exact coordinates for the live weather on the business page. */
export function WeatherLocationFields({
  value,
  onChange,
  mapPosition
}: {value: WeatherLocationValue;onChange: (v: Partial<WeatherLocationValue>) => void;mapPosition: [number, number] | null;}) {
  const [hits, setHits] = useState<Hit[]>([]);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  async function search() {
    const q = value.weather_location.trim();
    if (q.length < 2) return setNote('Bitte zuerst einen Ortsnamen eingeben.');
    setBusy(true);
    setNote(null);
    setHits([]);
    try {
      const r = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=5&language=de&format=json`);
      const j = await r.json();
      const list = (j?.results ?? []) as Hit[];
      setHits(list);
      if (!list.length) setNote('Kein passender Ort gefunden. Versuchen Sie den nächstgrößeren Ort oder tragen Sie die Koordinaten direkt ein.');
    } catch {
      setNote('Die Ortssuche ist gerade nicht erreichbar. Sie können die Koordinaten auch direkt eintragen.');
    }
    setBusy(false);
  }

  function pick(h: Hit) {
    onChange({ weather_location: h.name, weather_latitude: round(h.latitude), weather_longitude: round(h.longitude) });
    setHits([]);
    setNote(`Übernommen: ${[h.name, h.admin1, h.country].filter(Boolean).join(', ')}`);
  }

  const hasCoords = value.weather_latitude.trim() !== '' && value.weather_longitude.trim() !== '';
  const status = hasCoords ?
  `Das Wetter wird für ${value.weather_latitude}, ${value.weather_longitude}${value.weather_location.trim() ? ` (${value.weather_location.trim()})` : ''} angezeigt.` :
  value.weather_location.trim() ?
  `Das Wetter wird für „${value.weather_location.trim()}“ gesucht. Für zuverlässige Anzeige bitte einen Treffer aus der Suche wählen.` :
  mapPosition ?
  'Kein eigener Wetterort gesetzt – es wird der Standort aus der Lagekarte verwendet.' :
  'Kein Wetterort gesetzt – es wird versucht, den Ort aus Ihrer Adresse zu ermitteln.';

  return (
    <section data-ev-id="ev_w7l0c4f1e1" className={`${cardCls} flex flex-col gap-4 p-6`}>
			<div data-ev-id="ev_w7l0c4f1e2">
				<h2 data-ev-id="ev_w7l0c4f1e3" className="flex items-center gap-2 font-heading text-lg font-semibold">
					<CloudSun className="h-5 w-5 text-primary" aria-hidden="true" /> Live-Wetter
				</h2>
				<p data-ev-id="ev_w7l0c4f1e4" className="mt-1 text-sm text-muted-foreground text-pretty">
					Legen Sie fest, für welchen Ort das Wetter auf Ihrer Seite angezeigt wird. Koordinaten haben Vorrang vor dem Ortsnamen. Gäste sehen das Wetter erst, nachdem sie externen Inhalten im Cookie-Banner zugestimmt haben.
				</p>
			</div>

			<div data-ev-id="ev_w7l0c4f1e5" className="flex flex-col gap-2">
				<label data-ev-id="ev_w7l0c4f1e6" className={labelCls} htmlFor="weather-location">Ort für das Wetter</label>
				<div data-ev-id="ev_w7l0c4f1e7" className="flex flex-col gap-2 sm:flex-row">
					<input data-ev-id="ev_w7l0c4f1e8"
            id="weather-location"
            value={value.weather_location}
            maxLength={120}
            onChange={(e) => onChange({ weather_location: e.target.value })}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                search();
              }
            }}
            placeholder="z. B. Garmisch-Partenkirchen"
            className={`${inputCls} mt-0 flex-1`} />
          
					<button data-ev-id="ev_w7l0c4f1e9" type="button" onClick={search} disabled={busy} className={btnSecondary}>
						{busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Search className="h-4 w-4" aria-hidden="true" />} Ort suchen
					</button>
				</div>
				{hits.length > 0 &&
        <ul data-ev-id="ev_w7l0c4f1ea" className="flex flex-col divide-y divide-border overflow-hidden rounded-md border border-border">
						{hits.map((h) =>
          <li data-ev-id="ev_w7l0c4f1eb" key={h.id}>
								<button data-ev-id="ev_w7l0c4f1ec" type="button" onClick={() => pick(h)} className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm hover:bg-muted">
									<MapPin className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
									<span data-ev-id="ev_w7l0c4f1ed" className="font-medium text-ink">{h.name}</span>
									<span data-ev-id="ev_w7l0c4f1ee" className="truncate text-muted-foreground">{[h.admin1, h.country].filter(Boolean).join(', ')}</span>
								</button>
							</li>
          )}
					</ul>
        }
				{note && <p data-ev-id="ev_w7l0c4f1ef" className="text-sm text-muted-foreground" role="status">{note}</p>}
			</div>

			<div data-ev-id="ev_w7l0c4f1f0" className="grid gap-4 sm:grid-cols-2">
				<label data-ev-id="ev_w7l0c4f1f1" className={labelCls}>
					Breitengrad (optional)
					<input data-ev-id="ev_w7l0c4f1f2" inputMode="decimal" value={value.weather_latitude} onChange={(e) => onChange({ weather_latitude: e.target.value })} placeholder="z. B. 47.49171" className={inputCls} />
				</label>
				<label data-ev-id="ev_w7l0c4f1f3" className={labelCls}>
					Längengrad (optional)
					<input data-ev-id="ev_w7l0c4f1f4" inputMode="decimal" value={value.weather_longitude} onChange={(e) => onChange({ weather_longitude: e.target.value })} placeholder="z. B. 11.09547" className={inputCls} />
				</label>
			</div>

			<div data-ev-id="ev_w7l0c4f1f5" className="flex flex-wrap items-center gap-2">
				{mapPosition &&
        <button data-ev-id="ev_w7l0c4f1f6" type="button" onClick={() => onChange({ weather_latitude: round(mapPosition[0]), weather_longitude: round(mapPosition[1]) })} className={btnSecondary}>
						<MapPin className="h-4 w-4" aria-hidden="true" /> Standort aus Lagekarte übernehmen
					</button>
        }
				{(hasCoords || value.weather_location) &&
        <button data-ev-id="ev_w7l0c4f1f7" type="button" onClick={() => onChange({ weather_location: '', weather_latitude: '', weather_longitude: '' })} className="text-sm font-medium text-muted-foreground underline-offset-2 hover:underline">
						Zurücksetzen
					</button>
        }
			</div>
			<p data-ev-id="ev_w7l0c4f1f8" className={`text-sm ${hasCoords ? 'text-emerald-700' : 'text-muted-foreground'}`}>{status}</p>
		</section>);

}
