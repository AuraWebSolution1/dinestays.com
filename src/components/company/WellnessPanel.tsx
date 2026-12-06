import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ArrowDown, ArrowUp, ExternalLink, Eye, EyeOff, Pencil, Plus, Sparkles, Trash2 } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/helpers';
import { supabase } from '@/integrations/supabase/client';
import { propertyPath } from '@/lib/property-paths';
import { ImageUpload } from '@/components/company/ImageUpload';
import { ErrorNote, Spinner } from '@/components/ui-bits';
import { btnGhost, btnPrimary, btnSecondary, cardCls, inputCls, labelCls } from '@/lib/ui';
import { mediaUrl } from '@/lib/media';
import { formatEuro } from '@/lib/format';
import { WELLNESS_CATEGORIES, wellnessCategory } from '@/lib/wellness';

type Property = Tables<'properties'>;
type Offer = Tables<'wellness_offers'>;

interface FormState {
  id: string | null;
  name: string;
  description: string;
  category: string;
  duration: string;
  price: string;
  image_path: string | null;
}
const empty = (): FormState => ({ id: null, name: '', description: '', category: 'massage', duration: '', price: '', image_path: null });

/** Settings and offers of the separate wellness page. */
export function WellnessPanel({ property, onSaved }: {property: Property;onSaved: (p: Property) => void;}) {
  const [settings, setSettings] = useState({
    wellness_enabled: property.wellness_enabled,
    wellness_title: property.wellness_title ?? '',
    wellness_intro: property.wellness_intro ?? '',
    wellness_hours: property.wellness_hours ?? '',
    wellness_cover_path: property.wellness_cover_path
  });
  const [savingSettings, setSavingSettings] = useState(false);
  const [savedNote, setSavedNote] = useState(false);
  const [items, setItems] = useState<Offer[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState<FormState | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!supabase) return;
    const { data, error: err } = await supabase.from('wellness_offers').select('*').eq('property_id', property.id).order('sort_order');
    if (err) setError(err.message);
    setItems(data ?? []);
    setLoading(false);
  }, [property.id]);

  useEffect(() => {
    load();
  }, [load]);

  async function saveSettings(e: FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    setSavingSettings(true);
    setError(null);
    const { data, error: err } = await supabase.
    from('properties').
    update({
      wellness_enabled: settings.wellness_enabled,
      wellness_title: settings.wellness_title.trim() || null,
      wellness_intro: settings.wellness_intro.trim() || null,
      wellness_hours: settings.wellness_hours.trim() || null,
      wellness_cover_path: settings.wellness_cover_path
    }).
    eq('id', property.id).
    select().
    single();
    setSavingSettings(false);
    if (err) return setError(err.message);
    onSaved(data);
    setSavedNote(true);
    setTimeout(() => setSavedNote(false), 2500);
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!supabase || !form) return;
    const duration = form.duration.trim() ? Number(form.duration) : null;
    const price = form.price.trim() ? Number(form.price.replace(',', '.')) : null;
    if (duration !== null && (!Number.isInteger(duration) || duration < 5)) return setError('Bitte geben Sie die Dauer in ganzen Minuten an (mind. 5).');
    if (price !== null && (Number.isNaN(price) || price < 0)) return setError('Bitte geben Sie einen gültigen Preis an.');
    setBusy(true);
    setError(null);
    const row = { name: form.name.trim(), description: form.description.trim() || null, category: form.category, duration_minutes: duration, price, image_path: form.image_path };
    const res = form.id ?
    await supabase.from('wellness_offers').update(row).eq('id', form.id) :
    await supabase.from('wellness_offers').insert({ ...row, property_id: property.id, sort_order: items.length ? Math.max(...items.map((i) => i.sort_order)) + 1 : 0 });
    setBusy(false);
    if (res.error) return setError(res.error.message);
    setForm(null);
    load();
  }

  async function remove(x: Offer) {
    if (!supabase || !window.confirm(`„${x.name}“ löschen?`)) return;
    const { error: err } = await supabase.from('wellness_offers').delete().eq('id', x.id);
    if (err) return setError(err.message);
    load();
  }

  async function toggle(x: Offer) {
    if (!supabase) return;
    const { error: err } = await supabase.from('wellness_offers').update({ active: !x.active }).eq('id', x.id);
    if (err) return setError(err.message);
    load();
  }

  async function move(i: number, d: -1 | 1) {
    if (!supabase) return;
    const a = items[i];
    const b = items[i + d];
    if (!a || !b) return;
    const db = supabase;
    await Promise.all([db.from('wellness_offers').update({ sort_order: i + d }).eq('id', a.id), db.from('wellness_offers').update({ sort_order: i }).eq('id', b.id)]);
    load();
  }

  const set = (p: Partial<FormState>) => setForm((f) => f ? { ...f, ...p } : f);
  const pageUrl = `${propertyPath(property.slug, property.business_type)}/wellness`;

  return (
    <div data-ev-id="ev_83e8251321" className="flex flex-col gap-6">
			<form data-ev-id="ev_dba0caa422" onSubmit={saveSettings} className={`${cardCls} grid gap-5 p-6 md:grid-cols-[1fr_18rem]`}>
				<div data-ev-id="ev_2246164d5d" className="flex flex-col gap-4">
					<div data-ev-id="ev_48e68505c2" className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
						<div data-ev-id="ev_4ade9eaf1e">
							<h2 data-ev-id="ev_89233cd597" className="flex items-center gap-2 font-heading text-lg font-semibold">
								<Sparkles className="h-5 w-5 text-primary" aria-hidden="true" /> Wellness-Seite
							</h2>
							<p data-ev-id="ev_590b0b729a" className="mt-1 text-sm text-muted-foreground">Eigene Unterseite, verlinkt im Kopfbereich und auf Ihrer Hotelseite.</p>
						</div>
						<a data-ev-id="ev_de071223c1" href={pageUrl} target="_blank" rel="noopener" className={`${btnGhost} shrink-0`}>
							<ExternalLink className="h-4 w-4" aria-hidden="true" /> Seite ansehen
						</a>
					</div>
					<label data-ev-id="ev_b954bbaf8f" className="flex items-center gap-3 text-sm font-medium">
						<input data-ev-id="ev_ad1a66c557" type="checkbox" checked={settings.wellness_enabled} onChange={(e) => setSettings((s) => ({ ...s, wellness_enabled: e.target.checked }))} className="h-5 w-5 accent-primary" />
						Wellness-Seite auf der Hotelseite anzeigen
					</label>
					<label data-ev-id="ev_4d3a14a365" className={labelCls}>
						Überschrift
						<input data-ev-id="ev_d24cc7d2fa" maxLength={120} value={settings.wellness_title} onChange={(e) => setSettings((s) => ({ ...s, wellness_title: e.target.value }))} className={inputCls} placeholder="Wellness & Spa" />
					</label>
					<label data-ev-id="ev_aecb839769" className={labelCls}>
						Einleitungstext
						<textarea data-ev-id="ev_76ed5d7050" rows={5} maxLength={3000} value={settings.wellness_intro} onChange={(e) => setSettings((s) => ({ ...s, wellness_intro: e.target.value }))} className={`${inputCls} resize-y`} />
					</label>
					<label data-ev-id="ev_3eaefcd56c" className={labelCls}>
						Öffnungszeiten
						<input data-ev-id="ev_8c8670e10a" maxLength={500} value={settings.wellness_hours} onChange={(e) => setSettings((s) => ({ ...s, wellness_hours: e.target.value }))} className={inputCls} placeholder="z. B. täglich 10:00 – 20:00 Uhr" />
					</label>
					<div data-ev-id="ev_7e5975ddaa" className="flex items-center gap-3">
						<button data-ev-id="ev_fc49e4ea54" type="submit" disabled={savingSettings} className={btnPrimary}>
							{savingSettings ? 'Wird gespeichert …' : 'Einstellungen speichern'}
						</button>
						{savedNote && <span data-ev-id="ev_89cb5baca7" className="text-sm text-green-700">Gespeichert</span>}
					</div>
				</div>
				<ImageUpload propertyId={property.id} path={settings.wellness_cover_path} onChange={(p) => setSettings((s) => ({ ...s, wellness_cover_path: p }))} label="Titelbild" hint="Querformat, JPG/PNG/WebP, max. 5 MB" aspect="aspect-[16/10]" />
			</form>

			<section data-ev-id="ev_404d6d3120" className={`${cardCls} flex flex-col gap-5 p-6`}>
				<div data-ev-id="ev_8f147e946d" className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
					<div data-ev-id="ev_9a85277e03">
						<h2 data-ev-id="ev_156415bc27" className="font-heading text-lg font-semibold">Anwendungen & Angebote</h2>
						<p data-ev-id="ev_e33747fe7a" className="mt-1 text-sm text-muted-foreground">Massagen, Sauna, Beauty, Pakete – gruppiert nach Kategorie auf der Wellness-Seite.</p>
					</div>
					<button data-ev-id="ev_1a9792365e" type="button" onClick={() => setForm(empty())} disabled={!!form} className={`${btnPrimary} shrink-0`}>
						<Plus className="h-4 w-4" aria-hidden="true" /> Angebot hinzufügen
					</button>
				</div>
				<ErrorNote message={error} />

				{form &&
        <form data-ev-id="ev_321ae95772" onSubmit={save} className="grid gap-5 rounded-lg border border-border bg-muted/40 p-5 md:grid-cols-[1fr_18rem]">
						<div data-ev-id="ev_5bfa4a5d21" className="flex flex-col gap-4">
							<div data-ev-id="ev_54af1f1fef" className="grid gap-4 sm:grid-cols-2">
								<label data-ev-id="ev_00a74bc07f" className={labelCls}>
									Name
									<input data-ev-id="ev_698c6c71fc" required maxLength={150} value={form.name} onChange={(e) => set({ name: e.target.value })} className={inputCls} placeholder="z. B. Hot-Stone-Massage" />
								</label>
								<label data-ev-id="ev_140f70b2a9" className={labelCls}>
									Kategorie
									<select data-ev-id="ev_4f4e69b834" value={form.category} onChange={(e) => set({ category: e.target.value })} className={inputCls}>
										{WELLNESS_CATEGORIES.map((c) =>
                  <option data-ev-id="ev_12b5d49f94" key={c.id} value={c.id}>
												{c.label}
											</option>
                  )}
									</select>
								</label>
							</div>
							<label data-ev-id="ev_6ff0bdcdee" className={labelCls}>
								Beschreibung
								<textarea data-ev-id="ev_42969fe584" rows={4} maxLength={2000} value={form.description} onChange={(e) => set({ description: e.target.value })} className={`${inputCls} resize-y`} />
							</label>
							<div data-ev-id="ev_d2939d5f2e" className="grid gap-4 sm:grid-cols-2">
								<label data-ev-id="ev_f6300cd8d4" className={labelCls}>
									Dauer in Minuten <span data-ev-id="ev_a8e0a840c0" className="font-normal text-muted-foreground">(optional)</span>
									<input data-ev-id="ev_04c8598c95" inputMode="numeric" value={form.duration} onChange={(e) => set({ duration: e.target.value })} className={inputCls} placeholder="60" />
								</label>
								<label data-ev-id="ev_5c7a8456d2" className={labelCls}>
									Preis in € <span data-ev-id="ev_d6c136d875" className="font-normal text-muted-foreground">(optional)</span>
									<input data-ev-id="ev_ebe55b28df" inputMode="decimal" value={form.price} onChange={(e) => set({ price: e.target.value })} className={inputCls} placeholder="89,00" />
								</label>
							</div>
							<div data-ev-id="ev_82f8f5ceba" className="flex flex-wrap gap-3">
								<button data-ev-id="ev_3a33f02800" type="submit" disabled={busy} className={btnPrimary}>
									{busy ? 'Wird gespeichert …' : 'Speichern'}
								</button>
								<button data-ev-id="ev_6059cf65f6" type="button" onClick={() => setForm(null)} className={btnSecondary}>
									Abbrechen
								</button>
							</div>
						</div>
						<ImageUpload propertyId={property.id} path={form.image_path} onChange={(p) => set({ image_path: p })} label="Bild" hint="Querformat, JPG/PNG/WebP, max. 5 MB" aspect="aspect-[16/10]" />
					</form>
        }

				{loading ?
        <Spinner /> :
        items.length === 0 && !form ?
        <p data-ev-id="ev_1ba58bfef9" className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">Noch keine Wellnessangebote angelegt.</p> :

        <ul data-ev-id="ev_27d4278ffa" className="flex flex-col gap-3">
						{items.map((x, i) =>
          <li data-ev-id="ev_18fc214c5d" key={x.id} className={`flex flex-col gap-3 rounded-lg border border-border p-3 sm:flex-row sm:items-center ${x.active ? '' : 'opacity-60'}`}>
								<div data-ev-id="ev_11ed749de9" className="h-14 w-20 shrink-0 overflow-hidden rounded-md bg-muted">
									{mediaUrl(x.image_path) && <img data-ev-id="ev_de0f14f94b" src={mediaUrl(x.image_path) ?? ''} alt="" className="h-full w-full object-cover" />}
								</div>
								<div data-ev-id="ev_f05720d81a" className="min-w-0 flex-1">
									<p data-ev-id="ev_53a4039431" className="font-medium">{x.name}</p>
									<p data-ev-id="ev_ffe8a06a60" className="text-sm text-muted-foreground">
										{wellnessCategory(x.category).label}
										{x.duration_minutes ? ` · ${x.duration_minutes} Min.` : ''}
										{x.price !== null ? ` · ${formatEuro(x.price)}` : ''}
									</p>
								</div>
								<div data-ev-id="ev_153f5fc56f" className="flex flex-wrap gap-1">
									<button data-ev-id="ev_d11e970042" type="button" onClick={() => move(i, -1)} disabled={i === 0} className={btnGhost} aria-label="Nach oben">
										<ArrowUp className="h-4 w-4" aria-hidden="true" />
									</button>
									<button data-ev-id="ev_486036ca3f" type="button" onClick={() => move(i, 1)} disabled={i === items.length - 1} className={btnGhost} aria-label="Nach unten">
										<ArrowDown className="h-4 w-4" aria-hidden="true" />
									</button>
									<button data-ev-id="ev_159cdeaf82" type="button" onClick={() => toggle(x)} className={btnGhost} aria-label={x.active ? 'Ausblenden' : 'Einblenden'}>
										{x.active ? <Eye className="h-4 w-4" aria-hidden="true" /> : <EyeOff className="h-4 w-4" aria-hidden="true" />}
									</button>
									<button data-ev-id="ev_b7499c517b"
              type="button"
              onClick={() =>
              setForm({
                id: x.id,
                name: x.name,
                description: x.description ?? '',
                category: x.category,
                duration: x.duration_minutes?.toString() ?? '',
                price: x.price !== null ? String(x.price).replace('.', ',') : '',
                image_path: x.image_path
              })
              }
              className={btnGhost}
              aria-label="Bearbeiten">
                
										<Pencil className="h-4 w-4" aria-hidden="true" />
									</button>
									<button data-ev-id="ev_dde83c7920" type="button" onClick={() => remove(x)} className={`${btnGhost} text-red-700`} aria-label="Löschen">
										<Trash2 className="h-4 w-4" aria-hidden="true" />
									</button>
								</div>
							</li>
          )}
					</ul>
        }
			</section>
		</div>);

}