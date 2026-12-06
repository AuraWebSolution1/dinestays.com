import { useState, type FormEvent } from 'react';
import { BedDouble, Bot, Bus, Car, CarTaxiFront, CheckCircle2, Coffee, Home, UtensilsCrossed } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/helpers';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { ErrorNote, Toggle } from '@/components/ui-bits';
import { btnPrimary, cardCls, inputCls, labelCls } from '@/lib/ui';
import { seoSlug, slugify } from '@/lib/format';
import { propertyPrefix } from '@/lib/property-paths';
import { termsFor } from '@/lib/business-terms';
import { WeatherLocationFields } from '@/components/company/WeatherLocationFields';

type Property = Tables<'properties'>;

export function PropertySettings({ property, onSaved }: {property: Property | null;onSaved: (p: Property) => void;}) {
  const { user } = useAuth();
  const [form, setForm] = useState(() => ({
    name: property?.name ?? '',
    slug: property?.slug ?? '',
    description: property?.description ?? '',
    address: property?.address ?? '',
    phone: property?.phone ?? '',
    email: property?.email ?? user?.email ?? '',
    check_in_time: property?.check_in_time ?? '15:00',
    check_out_time: property?.check_out_time ?? '11:00',
    price_per_night: String(property?.price_per_night ?? 120),
    has_parking: property?.has_parking ?? false,
    parking_info: property?.parking_info ?? '',
    transfer_available: property?.transfer_available ?? false,
    transfer_info: property?.transfer_info ?? '',
    public_transport_available: property?.public_transport_available ?? false,
    public_transport_info: property?.public_transport_info ?? '',
    chatbot_enabled: property?.chatbot_enabled ?? true,
    weather_location: property?.weather_location ?? '',
    weather_latitude: property?.weather_latitude != null ? String(property.weather_latitude) : '',
    weather_longitude: property?.weather_longitude != null ? String(property.weather_longitude) : '',
    business_type: (property?.business_type ?? (['hotel', 'restaurant', 'apartment', 'cafe'].includes(user?.user_metadata?.business_type) ? user?.user_metadata?.business_type : 'hotel')) as 'hotel' | 'restaurant' | 'apartment' | 'cafe'
  }));
  const typeLabel = form.business_type === 'restaurant' ? 'Gasthaus / Wirtschaft' : form.business_type === 'cafe' ? 'Café' : form.business_type === 'apartment' ? 'Ferienwohnung' : 'Hotel / Pension';
  const isCafe = form.business_type === 'cafe';
  const isRestaurant = form.business_type === 'restaurant' || isCafe;
  const terms = termsFor(form.business_type);
  const [slugTouched, setSlugTouched] = useState(!!property);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  function set<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((f) => ({ ...f, [key]: value }));
    setSaved(false);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!supabase || !user) return;
    setError(null);
    const slug = slugify(form.slug);
    if (!slug) return setError('Bitte geben Sie eine gültige Seitenadresse an.');
    const price = Number(form.price_per_night.replace(',', '.'));
    if (!Number.isFinite(price) || price < 0) return setError('Bitte geben Sie einen gültigen Preis an.');
    const latRaw = form.weather_latitude.trim().replace(',', '.');
    const lngRaw = form.weather_longitude.trim().replace(',', '.');
    if (!latRaw !== !lngRaw) return setError('Bitte für das Live-Wetter Breiten- und Längengrad gemeinsam angeben oder beide leer lassen.');
    const wLat = latRaw ? Number(latRaw) : null;
    const wLng = lngRaw ? Number(lngRaw) : null;
    if (wLat != null && (!Number.isFinite(wLat) || wLat < -90 || wLat > 90)) return setError('Der Breitengrad für das Live-Wetter muss zwischen -90 und 90 liegen.');
    if (wLng != null && (!Number.isFinite(wLng) || wLng < -180 || wLng > 180)) return setError('Der Längengrad für das Live-Wetter muss zwischen -180 und 180 liegen.');

    const payload = {
      name: form.name.trim(),
      slug,
      description: form.description.trim() || null,
      address: form.address.trim() || null,
      phone: form.phone.trim() || null,
      email: form.email.trim() || null,
      check_in_time: form.check_in_time || null,
      check_out_time: form.check_out_time || null,
      price_per_night: price,
      has_parking: form.has_parking,
      parking_info: form.parking_info.trim() || null,
      transfer_available: form.transfer_available,
      transfer_info: form.transfer_info.trim().slice(0, 300) || null,
      public_transport_available: form.public_transport_available,
      public_transport_info: form.public_transport_info.trim().slice(0, 300) || null,
      chatbot_enabled: form.chatbot_enabled,
      weather_location: form.weather_location.trim().slice(0, 120) || null,
      weather_latitude: wLat,
      weather_longitude: wLng
    };

    setBusy(true);
    const { data, error: err } = property ?
    await supabase.from('properties').update(payload).eq('id', property.id).eq('owner_id', user.id).select().single() :
    await supabase.from('properties').insert({ ...payload, business_type: form.business_type, owner_id: user.id }).select().single();
    setBusy(false);

    if (err) {
      setError(err.code === '23505' ? 'Diese Seitenadresse ist bereits vergeben. Bitte wählen Sie eine andere.' : err.message);
      return;
    }
    if (data) {
      setForm((f) => ({ ...f, slug: data.slug }));
      onSaved(data);
      setSaved(true);
    }
  }

  return (
    <form data-ev-id="ev_b8b6ea3981" onSubmit={submit} className="flex flex-col gap-6">
			{!property ?
      <fieldset data-ev-id="ev_0f1a62098b" className={`${cardCls} flex flex-col gap-4 p-6`}>
					<legend data-ev-id="ev_2718593cd0" className="sr-only">Art des Betriebs</legend>
					<h2 data-ev-id="ev_1e0c1f53b6" className="font-heading text-lg font-semibold">Art des Betriebs</h2>
					<div data-ev-id="ev_e9277ae91f" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
						{([
          { id: 'hotel', label: 'Hotel / Pension', text: 'Zimmer, Übernachtungen, Online-Buchung und -Zahlung', icon: BedDouble },
          { id: 'restaurant', label: 'Gasthaus / Wirtschaft', text: 'Tischreservierungen mit automatischer Bestätigung', icon: UtensilsCrossed },
          { id: 'cafe', label: 'Café', text: 'Tischreservierungen für Frühstück, Kaffee & Kuchen', icon: Coffee },
          { id: 'apartment', label: 'Ferienwohnung', text: 'Wohnungen, Übernachtungen, Online-Buchung und -Zahlung', icon: Home }] as
          const).map((o) =>
          <label data-ev-id="ev_6ac37acb3a" key={o.id} className={`flex cursor-pointer items-start gap-3 rounded-lg border p-4 transition ${form.business_type === o.id ? 'border-primary bg-primary/5 ring-2 ring-primary/20' : 'border-border hover:bg-muted'}`}>
								<input data-ev-id="ev_d672f026a4" type="radio" name="business_type" value={o.id} checked={form.business_type === o.id} onChange={() => set('business_type', o.id)} className="sr-only" />
								<o.icon className="mt-0.5 h-6 w-6 shrink-0 text-primary" aria-hidden="true" />
								<span data-ev-id="ev_9c6dc28aa7">
									<span data-ev-id="ev_7e120133c0" className="block font-semibold text-ink">{o.label}</span>
									<span data-ev-id="ev_685dc2dab5" className="block text-sm text-muted-foreground">{o.text}</span>
								</span>
							</label>
          )}
					</div>
				</fieldset> :

      <p data-ev-id="ev_e5837fe410" className="flex items-center gap-2 text-sm text-muted-foreground">
					{isCafe ? <Coffee className="h-4 w-4" aria-hidden="true" /> : isRestaurant ? <UtensilsCrossed className="h-4 w-4" aria-hidden="true" /> : form.business_type === 'apartment' ? <Home className="h-4 w-4" aria-hidden="true" /> : <BedDouble className="h-4 w-4" aria-hidden="true" />}
					Art des Betriebs: <span data-ev-id="ev_c05b0a3f62" className="font-medium text-ink">{typeLabel}</span>
				</p>
      }
			<section data-ev-id="ev_1f96c19d97" className={`${cardCls} grid gap-5 p-6 sm:grid-cols-2`}>
				<h2 data-ev-id="ev_4a39697b51" className="font-heading text-lg font-semibold sm:col-span-2">{isRestaurant ? 'Betrieb' : terms.property}</h2>
				<label data-ev-id="ev_804fc31517" className={labelCls}>
					{isCafe ? 'Name des Cafés' : isRestaurant ? 'Name des Gasthauses' : form.business_type === 'apartment' ? 'Name der Ferienwohnung' : 'Name der Unterkunft'}
					<input data-ev-id="ev_6cc798fb25"
          required
          value={form.name}
          onChange={(e) => {
            set('name', e.target.value);
            if (!slugTouched) set('slug', seoSlug(e.target.value, form.address));
          }}
          className={inputCls} />
          
				</label>
				<label data-ev-id="ev_d807070aa2" className={labelCls}>
					Seitenadresse
					<span data-ev-id="ev_dc5d7b76d6" className="mt-1.5 flex items-center rounded-md border border-input bg-muted focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20">
						<span data-ev-id="ev_1d24a5ddec" className="pl-3.5 text-sm text-muted-foreground">{propertyPrefix(form.business_type)}/</span>
						<input data-ev-id="ev_5106714572"
            required
            value={form.slug}
            onChange={(e) => {
              setSlugTouched(true);
              set('slug', e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''));
            }}
            aria-describedby="slug-hint"
            className="w-full rounded-r-md bg-white px-2 py-2.5 text-ink focus:outline-none" />
            
					</span>
					<span data-ev-id="ev_slug_hint" id="slug-hint" className="mt-1.5 block text-xs font-normal text-muted-foreground text-pretty">
						Für Google am besten Name + Ort{seoSlug(form.name, form.address) ? <>, z. B. „{seoSlug(form.name, form.address)}“</> : ''}. Alte Adressen leiten automatisch weiter.
					</span>
				</label>
				<label data-ev-id="ev_ae744f00da" className={`${labelCls} sm:col-span-2`}>
					Beschreibung
					<textarea data-ev-id="ev_f6bbcd2922" rows={3} value={form.description} onChange={(e) => set('description', e.target.value)} className={`${inputCls} resize-y`} />
				</label>
				<label data-ev-id="ev_10636fac3f" className={`${labelCls} sm:col-span-2`}>
					Adresse
					<input data-ev-id="ev_5fb4f98edc" value={form.address} onChange={(e) => {
            set('address', e.target.value);
            if (!slugTouched) set('slug', seoSlug(form.name, e.target.value));
          }} placeholder="Straße, PLZ Ort" className={inputCls} />
				</label>
				<label data-ev-id="ev_f5badeff06" className={labelCls}>
					Telefon
					<input data-ev-id="ev_9d63d2794c" type="tel" value={form.phone} onChange={(e) => set('phone', e.target.value)} className={inputCls} />
				</label>
				<label data-ev-id="ev_67ea267197" className={labelCls}>
					Kontakt-E-Mail
					<input data-ev-id="ev_b4fa646b11" type="email" value={form.email} onChange={(e) => set('email', e.target.value)} className={inputCls} />
				</label>
				{!isRestaurant && <>
				<label data-ev-id="ev_9bcf8b33e8" className={labelCls}>
					Check-in ab
					<input data-ev-id="ev_d96331bb5f" type="time" value={form.check_in_time} onChange={(e) => set('check_in_time', e.target.value)} className={inputCls} />
				</label>
				<label data-ev-id="ev_798cd07873" className={labelCls}>
					Check-out bis
					<input data-ev-id="ev_2e250a73a8" type="time" value={form.check_out_time} onChange={(e) => set('check_out_time', e.target.value)} className={inputCls} />
				</label>
				<label data-ev-id="ev_fc98b78e0a" className={labelCls}>
					Preis pro Nacht (€)
					<input data-ev-id="ev_9214d7a0bf" inputMode="decimal" required value={form.price_per_night} onChange={(e) => set('price_per_night', e.target.value)} className={inputCls} />
				</label>
				</>}
			</section>

			<WeatherLocationFields
        value={{ weather_location: form.weather_location, weather_latitude: form.weather_latitude, weather_longitude: form.weather_longitude }}
        onChange={(v) => {
          setForm((f) => ({ ...f, ...v }));
          setSaved(false);
        }}
        mapPosition={property?.latitude != null && property?.longitude != null ? [property.latitude, property.longitude] : null} />

      <section data-ev-id="ev_0c044c4e37" className={`${cardCls} flex flex-col gap-4 p-6`}>
				<h2 data-ev-id="ev_40ab9afbbc" className="flex items-center gap-2 font-heading text-lg font-semibold">
					<Car className="h-5 w-5 text-primary" aria-hidden="true" /> Parkplätze
				</h2>
				<Toggle
          checked={form.has_parking}
          onChange={(v) => set('has_parking', v)}
          label="Parkplätze vor Ort vorhanden"
          description={`Wird auf Ihrer ${terms.page} und im Chatbot angezeigt.`} />
        
				<label data-ev-id="ev_70903c6491" className={labelCls}>
					{form.has_parking ? 'Details zum Parken (optional)' : 'Hinweis für Gäste (optional)'}
					<input data-ev-id="ev_140edddb87"
          value={form.parking_info}
          onChange={(e) => set('parking_info', e.target.value)}
          placeholder={form.has_parking ? 'z. B. 12 kostenlose Stellplätze, Tiefgarage 10 €/Tag' : 'z. B. Öffentliches Parkhaus 300 m entfernt'}
          className={inputCls} />
          
				</label>
			</section>

			<section data-ev-id="ev_e3807ed5d4" className={`${cardCls} flex flex-col gap-4 p-6`}>
				<h2 data-ev-id="ev_1aecf00d32" className="flex items-center gap-2 font-heading text-lg font-semibold">
					<Bus className="h-5 w-5 text-primary" aria-hidden="true" /> Anreise: Transfer & ÖPNV
				</h2>
				<Toggle
          checked={form.transfer_available}
          onChange={(v) => set('transfer_available', v)}
          label="Transfer wird angeboten"
          description={`z. B. Abholung vom Bahnhof oder Flughafen. Wird auf Ihrer ${terms.page} angezeigt.`} />
        
				<label data-ev-id="ev_d4fb2137ba" className={labelCls}>
					<span data-ev-id="ev_8d634fdecb" className="flex items-center gap-1.5"><CarTaxiFront className="h-4 w-4 text-muted-foreground" aria-hidden="true" /> Details zum Transfer (optional)</span>
					<input data-ev-id="ev_3bcf013599"
          value={form.transfer_info}
          maxLength={300}
          onChange={(e) => set('transfer_info', e.target.value)}
          placeholder={form.transfer_available ? 'z. B. Abholung vom Hbf, 15 € pro Fahrt, bitte vorher anmelden' : 'z. B. Taxi-Stand am Bahnhof, ca. 10 Min.'}
          className={inputCls} />
          
				</label>
				<Toggle
          checked={form.public_transport_available}
          onChange={(v) => set('public_transport_available', v)}
          label="ÖPNV vor Ort erreichbar"
          description={`Bus, Bahn oder Tram in der Nähe. Wird auf Ihrer ${terms.page} angezeigt.`} />
        
				<label data-ev-id="ev_de13343035" className={labelCls}>
					Details zum ÖPNV (optional)
					<input data-ev-id="ev_cc9d50e03c"
          value={form.public_transport_info}
          maxLength={300}
          onChange={(e) => set('public_transport_info', e.target.value)}
          placeholder="z. B. Bushaltestelle „Marktplatz“ 200 m, Linie 5 zum Bahnhof"
          className={inputCls} />
          
				</label>
			</section>

			<section data-ev-id="ev_985afb8807" className={`${cardCls} flex flex-col gap-4 p-6`}>
				<h2 data-ev-id="ev_aad8c2131c" className="flex items-center gap-2 font-heading text-lg font-semibold">
					<Bot className="h-5 w-5 text-primary" aria-hidden="true" /> Chatbot
				</h2>
				<Toggle
          checked={form.chatbot_enabled}
          onChange={(v) => set('chatbot_enabled', v)}
          label={`FAQ-Chatbot auf der ${terms.page} anzeigen`}
          description={isRestaurant ? 'Beantwortet häufige Fragen automatisch mit Ihren Angaben (Öffnungszeiten, Tischreservierung, Speisekarte, Parken, Kontakt).' : 'Beantwortet häufige Fragen automatisch mit Ihren Angaben (Parken, Check-in, Preise, Kontakt).'} />
        
			</section>

			<ErrorNote message={error} />
			<div data-ev-id="ev_86a58390a1" className="flex items-center justify-end gap-4">
				{saved &&
        <span data-ev-id="ev_e833759c80" className="flex items-center gap-1.5 text-sm font-medium text-emerald-700" role="status">
						<CheckCircle2 className="h-4 w-4" aria-hidden="true" /> Gespeichert
					</span>
        }
				<button data-ev-id="ev_98f03eb197" type="submit" disabled={busy} className={btnPrimary}>
					{busy ? 'Wird gespeichert …' : property ? 'Änderungen speichern' : isCafe ? 'Café anlegen' : isRestaurant ? 'Gasthaus anlegen' : `${terms.property} anlegen`}
				</button>
			</div>
		</form>);

}