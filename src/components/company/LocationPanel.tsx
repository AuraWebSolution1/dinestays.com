import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Loader2, MapPin, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/helpers';
import { supabase } from '@/integrations/supabase/client';
import { ErrorNote, Spinner, Toggle } from '@/components/ui-bits';
import { LeafletMap, type MapMarker } from '@/components/LeafletMap';
import { btnGhost, btnPrimary, btnSecondary, cardCls, inputCls, labelCls } from '@/lib/ui';
import { PLACE_CATEGORIES, categoryOf, distanceKm, formatDistance, geocode, searchNearby, type GeoResult, type NearbyResult } from '@/lib/places';

type Property = Tables<'properties'>;
type Place = Tables<'property_places'>;

const DEFAULT_CENTER: [number, number] = [51.1657, 10.4515];
const round = (n: number) => Math.round(n * 1e6) / 1e6;

function AddressSearch({ initial, onPick, placeholder }: {initial?: string;onPick: (r: GeoResult) => void;placeholder: string;}) {
  const [q, setQ] = useState(initial ?? '');
  const [results, setResults] = useState<GeoResult[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    if (!q.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const r = await geocode(q.trim());
      setResults(r);
      if (!r.length) setError('Keine Treffer. Versuchen Sie es mit Straße, PLZ und Ort – oder klicken Sie auf die Karte.');
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(false);
  }

  return (
    <div data-ev-id="ev_6ade3f2049" className="flex flex-col gap-2">
			<div data-ev-id="ev_f5ae66dd72" className="flex gap-2">
				<input data-ev-id="ev_4c9955f5a0"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            run();
          }
        }}
        placeholder={placeholder}
        aria-label="Adresse suchen"
        className={`${inputCls} mt-0`} />
        
				<button data-ev-id="ev_976cf09325" type="button" onClick={run} disabled={busy} className={btnSecondary}>
					{busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Search className="h-4 w-4" aria-hidden="true" />} Suchen
				</button>
			</div>
			<ErrorNote message={error} />
			{results && results.length > 0 &&
      <ul data-ev-id="ev_992dcd59e5" className="flex flex-col rounded-md border border-border bg-white">
					{results.map((r) =>
        <li data-ev-id="ev_96a730433a" key={`${r.lat},${r.lng}`}>
							<button data-ev-id="ev_e81ac3c150"
          type="button"
          onClick={() => {
            onPick(r);
            setResults(null);
          }}
          className="flex w-full items-start gap-2 px-3 py-2 text-left text-sm hover:bg-muted">
            
								<MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" /> {r.label}
							</button>
						</li>
        )}
				</ul>
      }
		</div>);

}

interface PlaceDraft {
  id?: string;
  name: string;
  category: string;
  description: string;
  address: string;
  latitude: number | null;
  longitude: number | null;
  active: boolean;
}

const emptyDraft = (): PlaceDraft => ({ name: '', category: 'supermarket', description: '', address: '', latitude: null, longitude: null, active: true });

export function LocationPanel({ property, onSaved }: {property: Property;onSaved: (p: Property) => void;}) {
  const [loc, setLoc] = useState({ latitude: property.latitude, longitude: property.longitude, directions_info: property.directions_info ?? '' });
  const [locBusy, setLocBusy] = useState(false);
  const [locSaved, setLocSaved] = useState(false);
  const [places, setPlaces] = useState<Place[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState<PlaceDraft | null>(null);
  const [draftBusy, setDraftBusy] = useState(false);
  const [nearCat, setNearCat] = useState('supermarket');
  const [nearBusy, setNearBusy] = useState(false);
  const [nearby, setNearby] = useState<NearbyResult[] | null>(null);
  const [nearError, setNearError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!supabase) return;
    const { data, error: err } = await supabase.from('property_places').select('*').eq('property_id', property.id).order('sort_order').order('created_at');
    if (err) setError(err.message);
    setPlaces(data ?? []);
    setLoading(false);
  }, [property.id]);

  useEffect(() => {
    load();
  }, [load]);

  const hasLoc = loc.latitude != null && loc.longitude != null;

  async function saveLocation(e: FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    setLocBusy(true);
    setError(null);
    const { data, error: err } = await supabase.
    from('properties').
    update({ latitude: loc.latitude, longitude: loc.longitude, directions_info: loc.directions_info.trim() || null }).
    eq('id', property.id).
    select().
    single();
    setLocBusy(false);
    if (err) return setError(err.message);
    if (data) onSaved(data);
    setLocSaved(true);
  }

  async function insertPlace(p: Omit<PlaceDraft, 'id'> & {latitude: number;longitude: number;}) {
    if (!supabase) return null;
    const { data, error: err } = await supabase.
    from('property_places').
    insert({
      property_id: property.id,
      name: p.name.trim(),
      category: p.category,
      description: p.description.trim() || null,
      address: p.address.trim() || null,
      latitude: p.latitude,
      longitude: p.longitude,
      active: p.active,
      sort_order: places.length
    }).
    select().
    single();
    if (err) {
      setError(err.message);
      return null;
    }
    return data;
  }

  async function saveDraft(e: FormEvent) {
    e.preventDefault();
    if (!supabase || !draft) return;
    if (draft.latitude == null || draft.longitude == null) return setError('Bitte Position per Adresssuche oder Klick auf die Karte festlegen.');
    setDraftBusy(true);
    setError(null);
    const payload = { ...draft, latitude: draft.latitude, longitude: draft.longitude };
    if (draft.id) {
      const { data, error: err } = await supabase.
      from('property_places').
      update({
        name: payload.name.trim(),
        category: payload.category,
        description: payload.description.trim() || null,
        address: payload.address.trim() || null,
        latitude: payload.latitude,
        longitude: payload.longitude,
        active: payload.active
      }).
      eq('id', draft.id).
      eq('property_id', property.id).
      select().
      single();
      setDraftBusy(false);
      if (err) return setError(err.message);
      if (data) setPlaces((l) => l.map((x) => x.id === data.id ? data : x));
    } else {
      const data = await insertPlace(payload);
      setDraftBusy(false);
      if (!data) return;
      setPlaces((l) => [...l, data]);
    }
    setDraft(null);
  }

  async function remove(p: Place) {
    if (!supabase || !window.confirm(`„${p.name}“ entfernen?`)) return;
    const { error: err } = await supabase.from('property_places').delete().eq('id', p.id).eq('property_id', property.id);
    if (err) return setError(err.message);
    setPlaces((l) => l.filter((x) => x.id !== p.id));
  }

  async function findNearby() {
    if (!hasLoc) return;
    setNearBusy(true);
    setNearError(null);
    try {
      const r = await searchNearby(categoryOf(nearCat), loc.latitude!, loc.longitude!);
      setNearby(r);
      if (!r.length) setNearError('Im Umkreis von 3 km nichts gefunden. Sie können Orte auch manuell hinzufügen.');
    } catch (e) {
      setNearError((e as Error).message);
    }
    setNearBusy(false);
  }

  async function addNearby(r: NearbyResult) {
    const [name, ...rest] = r.label.split(', ');
    const data = await insertPlace({ name, category: nearCat, description: '', address: rest.join(', '), latitude: r.lat, longitude: r.lng, active: true });
    if (data) {
      setPlaces((l) => [...l, data]);
      setNearby((l) => l?.filter((x) => x.id !== r.id) ?? null);
    }
  }

  function pick(lat: number, lng: number) {
    if (draft) setDraft((d) => d ? { ...d, latitude: round(lat), longitude: round(lng) } : d);else
    {
      setLoc((l) => ({ ...l, latitude: round(lat), longitude: round(lng) }));
      setLocSaved(false);
    }
  }

  const brand = /^#[0-9a-fA-F]{6}$/.test(property.brand_color) ? property.brand_color : '#0e3b43';
  const markers: MapMarker[] = [
  ...(hasLoc ? [{ id: 'hotel', lat: loc.latitude!, lng: loc.longitude!, color: brand, label: property.name, main: true }] : []),
  ...places.filter((p) => p.id !== draft?.id).map((p) => ({ id: p.id, lat: p.latitude, lng: p.longitude, color: categoryOf(p.category).color, label: p.name })),
  ...(draft && draft.latitude != null && draft.longitude != null ? [{ id: 'draft', lat: draft.latitude, lng: draft.longitude, color: '#e86a4f', label: draft.name || 'Neuer Ort' }] : [])];

  const center: [number, number] = hasLoc ? [loc.latitude!, loc.longitude!] : DEFAULT_CENTER;
  const km = (p: {latitude: number;longitude: number;}) => hasLoc ? formatDistance(distanceKm(loc.latitude!, loc.longitude!, p.latitude, p.longitude)) : '';

  if (loading) {
    return (
      <div data-ev-id="ev_2e5ecfffd0" className="flex justify-center p-10">
				<Spinner />
			</div>);

  }

  return (
    <div data-ev-id="ev_e4a85df7cc" className="flex flex-col gap-6">
			<div data-ev-id="ev_0bfcc25647">
				<h2 data-ev-id="ev_cbba230fb3" className="font-heading text-xl font-semibold">Lage & Anfahrtskarte</h2>
				<p data-ev-id="ev_e23c754ffc" className="text-sm text-muted-foreground">
					Legen Sie den Standort Ihrer Unterkunft fest und zeigen Sie Gästen Supermärkte, Sehenswürdigkeiten und mehr – mit Entfernung, wie bei großen Buchungsportalen.
				</p>
			</div>
			<ErrorNote message={error} />

			<div data-ev-id="ev_eee1cb82fe" className="grid gap-6 xl:grid-cols-[1fr_24rem]">
				<div data-ev-id="ev_b3b0c8d6c3" className="flex flex-col gap-2 xl:sticky xl:top-6 xl:self-start">
					<LeafletMap center={center} markers={markers} onPick={pick} label="Karte zum Festlegen von Positionen" className="h-80 sm:h-[28rem]" />
					<p data-ev-id="ev_374062e8b6" className="text-sm text-muted-foreground" aria-live="polite">
						{draft ? 'Klick auf die Karte setzt die Position des Ortes, den Sie gerade bearbeiten.' : 'Klick auf die Karte setzt den Standort Ihrer Unterkunft.'}
					</p>
				</div>

				<div data-ev-id="ev_27ee36fe4a" className="flex flex-col gap-6">
					<form data-ev-id="ev_08322801d7" onSubmit={saveLocation} className={`${cardCls} flex flex-col gap-4 p-5`}>
						<h3 data-ev-id="ev_a9cbc25795" className="font-heading text-lg font-semibold">1. Standort der Unterkunft</h3>
						<AddressSearch
              initial={property.address ?? ''}
              placeholder="Straße, PLZ Ort"
              onPick={(r) => {
                setLoc((l) => ({ ...l, latitude: round(r.lat), longitude: round(r.lng) }));
                setLocSaved(false);
              }} />
            
						<p data-ev-id="ev_91b4e6b8e4" className={`text-sm ${hasLoc ? 'text-ink' : 'text-accent'}`}>
							{hasLoc ? `Position: ${loc.latitude}, ${loc.longitude}` : 'Noch kein Standort festgelegt – die Karte erscheint erst danach auf Ihrer Hotelseite.'}
						</p>
						<label data-ev-id="ev_ecce8c6f10" className={labelCls}>
							Anfahrtsbeschreibung (optional)
							<textarea data-ev-id="ev_d3e6745552"
              rows={4}
              maxLength={1500}
              value={loc.directions_info}
              onChange={(e) => {
                setLoc((l) => ({ ...l, directions_info: e.target.value }));
                setLocSaved(false);
              }}
              placeholder="z. B. Mit dem Auto: A8 Ausfahrt … / Mit der Bahn: 10 Min. Fußweg vom Hauptbahnhof"
              className={`${inputCls} resize-y`} />
              
						</label>
						<div data-ev-id="ev_4483b091f4" className="flex items-center gap-3">
							<button data-ev-id="ev_754403aed8" type="submit" disabled={locBusy} className={btnPrimary}>
								{locBusy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />} Standort speichern
							</button>
							{locSaved && <span data-ev-id="ev_ae33c882ba" role="status" className="text-sm font-medium text-primary">Gespeichert</span>}
						</div>
					</form>

					<section data-ev-id="ev_f2f712e8fe" className={`${cardCls} flex flex-col gap-4 p-5`}>
						<h3 data-ev-id="ev_6c60151f4c" className="font-heading text-lg font-semibold">2. Orte in der Umgebung finden</h3>
						{!hasLoc ?
            <p data-ev-id="ev_94377bc19c" className="text-sm text-muted-foreground">Legen Sie zuerst den Standort fest.</p> :

            <>
								<div data-ev-id="ev_36be5c6c80" className="flex gap-2">
									<select data-ev-id="ev_4b2b79d618" value={nearCat} onChange={(e) => {setNearCat(e.target.value);setNearby(null);}} aria-label="Kategorie" className={`${inputCls} mt-0`}>
										{PLACE_CATEGORIES.filter((c) => c.osm.length).map((c) =>
                  <option data-ev-id="ev_3c97431cb0" key={c.id} value={c.id}>
												{c.label}
											</option>
                  )}
									</select>
									<button data-ev-id="ev_b4abdc6eee" type="button" onClick={findNearby} disabled={nearBusy} className={btnSecondary}>
										{nearBusy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Search className="h-4 w-4" aria-hidden="true" />} Suchen
									</button>
								</div>
								<ErrorNote message={nearError} />
								{nearby && nearby.length > 0 &&
              <ul data-ev-id="ev_421614970d" className="flex max-h-72 flex-col overflow-y-auto rounded-md border border-border">
										{nearby.map((r) =>
                <li data-ev-id="ev_017a3967dd" key={r.id} className="flex items-center justify-between gap-3 border-b border-border px-3 py-2 text-sm last:border-0">
												<span data-ev-id="ev_14a1a3e2af" className="min-w-0">
													<span data-ev-id="ev_d16f449e1c" className="block font-medium">{r.label}</span>
													<span data-ev-id="ev_7d355807b4" className="text-xs text-muted-foreground">{formatDistance(r.km)}</span>
												</span>
												<button data-ev-id="ev_a57800fbf1" type="button" onClick={() => addNearby(r)} className={btnGhost} aria-label={`${r.label} hinzufügen`}>
													<Plus className="h-4 w-4" aria-hidden="true" /> Hinzufügen
												</button>
											</li>
                )}
									</ul>
              }
							</>
            }
					</section>
				</div>
			</div>

			<section data-ev-id="ev_bb5bb782db" className="flex flex-col gap-4">
				<div data-ev-id="ev_d7662cb4cb" className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
					<h3 data-ev-id="ev_e7537b475f" className="font-heading text-lg font-semibold">3. Ihre Orte ({places.length})</h3>
					{!draft &&
          <button data-ev-id="ev_cfc76ac58b" type="button" onClick={() => setDraft(emptyDraft())} className={btnPrimary}>
							<Plus className="h-4 w-4" aria-hidden="true" /> Ort manuell hinzufügen
						</button>
          }
				</div>

				{draft &&
        <form data-ev-id="ev_4671ca8804" onSubmit={saveDraft} className={`${cardCls} grid gap-4 p-5 sm:grid-cols-2`}>
						<h4 data-ev-id="ev_f1ae8db3fc" className="font-heading text-lg font-semibold sm:col-span-2">{draft.id ? 'Ort bearbeiten' : 'Neuer Ort'}</h4>
						<label data-ev-id="ev_4ee50c8f51" className={labelCls}>
							Name
							<input data-ev-id="ev_5b3a8076e9" required maxLength={150} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="z. B. EDEKA Markt" className={inputCls} />
						</label>
						<label data-ev-id="ev_5a5bf5de9b" className={labelCls}>
							Kategorie
							<select data-ev-id="ev_85882880e6" value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })} className={inputCls}>
								{PLACE_CATEGORIES.map((c) =>
              <option data-ev-id="ev_9a2d8fba5c" key={c.id} value={c.id}>
										{c.label}
									</option>
              )}
							</select>
						</label>
						<label data-ev-id="ev_3ea36da4fe" className={`${labelCls} sm:col-span-2`}>
							Kurzbeschreibung (optional)
							<input data-ev-id="ev_330129666b" maxLength={600} value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} placeholder="z. B. Mo–Sa 7–22 Uhr" className={inputCls} />
						</label>
						<div data-ev-id="ev_33defa0ab2" className="flex flex-col gap-1.5 sm:col-span-2">
							<span data-ev-id="ev_2cbd2d1e54" className={labelCls}>Position</span>
							<AddressSearch
              initial={draft.address}
              placeholder="Adresse oder Name des Ortes"
              onPick={(r) => setDraft((d) => d ? { ...d, latitude: round(r.lat), longitude: round(r.lng), address: d.address || r.label } : d)} />
            
							<p data-ev-id="ev_b16db5688f" className="text-sm text-muted-foreground">
								{draft.latitude != null && draft.longitude != null ?
              `Gesetzt${hasLoc ? ` – ${km({ latitude: draft.latitude, longitude: draft.longitude })} entfernt` : ''}. Feinjustieren per Klick auf die Karte.` :
              'Noch nicht gesetzt – suchen Sie die Adresse oder klicken Sie auf die Karte.'}
							</p>
						</div>
						<div data-ev-id="ev_a61f2fc9db" className="sm:col-span-2">
							<Toggle checked={draft.active} onChange={(v) => setDraft({ ...draft, active: v })} label="Auf der Hotelseite anzeigen" />
						</div>
						<div data-ev-id="ev_e2db2d9218" className="flex justify-end gap-2 sm:col-span-2">
							<button data-ev-id="ev_85d5d4daab" type="button" onClick={() => setDraft(null)} className={btnSecondary}>
								<X className="h-4 w-4" aria-hidden="true" /> Abbrechen
							</button>
							<button data-ev-id="ev_0827fd0e50" type="submit" disabled={draftBusy} className={btnPrimary}>
								{draftBusy ? 'Wird gespeichert …' : 'Ort speichern'}
							</button>
						</div>
					</form>
        }

				{places.length === 0 && !draft ?
        <p data-ev-id="ev_7d4cf36445" className={`${cardCls} p-8 text-center text-muted-foreground`}>Noch keine Orte hinterlegt.</p> :

        <ul data-ev-id="ev_5384be1953" className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
						{places.map((p) => {
            const cat = categoryOf(p.category);
            return (
              <li data-ev-id="ev_2d412d6cc3" key={p.id} className={`${cardCls} flex items-start gap-3 p-4 ${p.active ? '' : 'opacity-60'}`}>
									<span data-ev-id="ev_a47ed3969d" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-white" style={{ background: cat.color }}>
										<cat.icon className="h-4 w-4" aria-hidden="true" />
									</span>
									<div data-ev-id="ev_3d59cd951b" className="min-w-0 flex-1">
										<p data-ev-id="ev_5410264efd" className="font-semibold break-words">{p.name}</p>
										<p data-ev-id="ev_f355a4f7d1" className="text-xs text-muted-foreground">
											{cat.label}
											{hasLoc ? ` · ${km(p)}` : ''}
											{p.active ? '' : ' · ausgeblendet'}
										</p>
									</div>
									<div data-ev-id="ev_74335f37f5" className="flex shrink-0">
										<button data-ev-id="ev_da670f51fe"
                  type="button"
                  onClick={() => setDraft({ id: p.id, name: p.name, category: p.category, description: p.description ?? '', address: p.address ?? '', latitude: p.latitude, longitude: p.longitude, active: p.active })}
                  className={btnGhost}
                  aria-label={`${p.name} bearbeiten`}>
                    
											<Pencil className="h-4 w-4" aria-hidden="true" />
										</button>
										<button data-ev-id="ev_d3f48a3f72" type="button" onClick={() => remove(p)} className={`${btnGhost} text-red-700`} aria-label={`${p.name} entfernen`}>
											<Trash2 className="h-4 w-4" aria-hidden="true" />
										</button>
									</div>
								</li>);

          })}
					</ul>
        }
			</section>
		</div>);

}