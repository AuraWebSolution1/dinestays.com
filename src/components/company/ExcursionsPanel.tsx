import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ArrowDown, ArrowUp, Eye, EyeOff, Mountain, Pencil, Plus, Trash2 } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/helpers';
import { supabase } from '@/integrations/supabase/client';
import { ImageUpload } from '@/components/company/ImageUpload';
import { ErrorNote, Spinner } from '@/components/ui-bits';
import { btnGhost, btnPrimary, btnSecondary, cardCls, inputCls, labelCls } from '@/lib/ui';
import { mediaUrl } from '@/lib/media';

type Excursion = Tables<'property_excursions'>;
const MAX = 10;

interface FormState {
  id: string | null;
  title: string;
  description: string;
  distance: string;
  link_url: string;
  image_path: string | null;
}
const empty = (): FormState => ({ id: null, title: '', description: '', distance: '', link_url: '', image_path: null });

/** Top 10 excursion destinations shown on the hotel page. */
export function ExcursionsPanel({ property }: {property: Tables<'properties'>;}) {
  const [items, setItems] = useState<Excursion[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState<FormState | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!supabase) return;
    const { data, error: err } = await supabase.from('property_excursions').select('*').eq('property_id', property.id).order('sort_order');
    if (err) setError(err.message);
    setItems(data ?? []);
    setLoading(false);
  }, [property.id]);

  useEffect(() => {
    load();
  }, [load]);

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!supabase || !form) return;
    const link = form.link_url.trim();
    if (link && !/^https?:\/\//.test(link)) return setError('Der Link muss mit https:// beginnen.');
    setBusy(true);
    setError(null);
    const row = {
      title: form.title.trim(),
      description: form.description.trim() || null,
      distance: form.distance.trim() || null,
      link_url: link || null,
      image_path: form.image_path
    };
    const res = form.id ?
    await supabase.from('property_excursions').update(row).eq('id', form.id) :
    await supabase.from('property_excursions').insert({ ...row, property_id: property.id, sort_order: items.length ? Math.max(...items.map((i) => i.sort_order)) + 1 : 0 });
    setBusy(false);
    if (res.error) return setError(res.error.message.includes('Maximal') ? 'Es sind maximal 10 Ausflugsziele möglich.' : res.error.message);
    setForm(null);
    load();
  }

  async function remove(x: Excursion) {
    if (!supabase || !window.confirm(`„${x.title}“ löschen?`)) return;
    const { error: err } = await supabase.from('property_excursions').delete().eq('id', x.id);
    if (err) return setError(err.message);
    load();
  }

  async function toggle(x: Excursion) {
    if (!supabase) return;
    const { error: err } = await supabase.from('property_excursions').update({ active: !x.active }).eq('id', x.id);
    if (err) return setError(err.message);
    load();
  }

  async function move(i: number, d: -1 | 1) {
    if (!supabase) return;
    const a = items[i];
    const b = items[i + d];
    if (!a || !b) return;
    const db = supabase;
    await Promise.all([
    db.from('property_excursions').update({ sort_order: i + d }).eq('id', a.id),
    db.from('property_excursions').update({ sort_order: i }).eq('id', b.id)]
    );
    load();
  }

  const set = (p: Partial<FormState>) => setForm((f) => f ? { ...f, ...p } : f);

  return (
    <div data-ev-id="ev_91c208d5a5" className="flex flex-col gap-6">
			<section data-ev-id="ev_3f6dbcc2ae" className={`${cardCls} flex flex-col gap-5 p-6`}>
				<div data-ev-id="ev_50cad7d74f" className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
					<div data-ev-id="ev_a34cfdc54d">
						<h2 data-ev-id="ev_4c42efe962" className="flex items-center gap-2 font-heading text-lg font-semibold">
							<Mountain className="h-5 w-5 text-primary" aria-hidden="true" /> Top 10 Ausflugsziele
						</h2>
						<p data-ev-id="ev_506739731f" className="mt-1 text-sm text-muted-foreground">
							{items.length} von {MAX} Zielen. Die Reihenfolge entspricht der Platzierung auf Ihrer Hotelseite. Texte werden unter „Sprachen & Übersetzung“ mitübersetzt.
						</p>
					</div>
					<button data-ev-id="ev_393aa2f826" type="button" onClick={() => setForm(empty())} disabled={items.length >= MAX || !!form} className={`${btnPrimary} shrink-0`}>
						<Plus className="h-4 w-4" aria-hidden="true" /> Ausflugsziel hinzufügen
					</button>
				</div>
				<ErrorNote message={error} />

				{form &&
        <form data-ev-id="ev_3dd9b872a3" onSubmit={save} className="grid gap-5 rounded-lg border border-border bg-muted/40 p-5 md:grid-cols-[1fr_18rem]">
						<div data-ev-id="ev_5bf987ac5c" className="flex flex-col gap-4">
							<label data-ev-id="ev_1a6a58b555" className={labelCls}>
								Name des Ausflugsziels
								<input data-ev-id="ev_c786b1c03a" required maxLength={150} value={form.title} onChange={(e) => set({ title: e.target.value })} className={inputCls} placeholder="z. B. Pragser Wildsee" />
							</label>
							<label data-ev-id="ev_8c80bec70a" className={labelCls}>
								Beschreibung
								<textarea data-ev-id="ev_4081e42ef2" rows={5} maxLength={1500} value={form.description} onChange={(e) => set({ description: e.target.value })} className={`${inputCls} resize-y`} />
							</label>
							<div data-ev-id="ev_748731b345" className="grid gap-4 sm:grid-cols-2">
								<label data-ev-id="ev_9d9a5fbbf9" className={labelCls}>
									Entfernung <span data-ev-id="ev_89aae30f2a" className="font-normal text-muted-foreground">(optional)</span>
									<input data-ev-id="ev_71a9c66d61" maxLength={60} value={form.distance} onChange={(e) => set({ distance: e.target.value })} className={inputCls} placeholder="z. B. 15 km · 20 Min. mit dem Auto" />
								</label>
								<label data-ev-id="ev_5c20677de1" className={labelCls}>
									Link <span data-ev-id="ev_dbc9dec1de" className="font-normal text-muted-foreground">(optional)</span>
									<input data-ev-id="ev_caef7be44d" type="url" maxLength={500} value={form.link_url} onChange={(e) => set({ link_url: e.target.value })} className={inputCls} placeholder="https://…" />
								</label>
							</div>
							<div data-ev-id="ev_0b8270c868" className="flex flex-wrap gap-3">
								<button data-ev-id="ev_a462520442" type="submit" disabled={busy} className={btnPrimary}>
									{busy ? 'Wird gespeichert …' : 'Speichern'}
								</button>
								<button data-ev-id="ev_1b4d8a095b" type="button" onClick={() => setForm(null)} className={btnSecondary}>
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
        <p data-ev-id="ev_34500946f5" className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
						Noch keine Ausflugsziele. Fügen Sie bis zu 10 Empfehlungen mit Bild und Beschreibung hinzu.
					</p> :

        <ol data-ev-id="ev_c96e5616b9" className="flex flex-col gap-3">
						{items.map((x, i) =>
          <li data-ev-id="ev_c78a456dfe" key={x.id} className={`flex flex-col gap-3 rounded-lg border border-border p-3 sm:flex-row sm:items-center ${x.active ? '' : 'opacity-60'}`}>
								<span data-ev-id="ev_0c78225aa1" className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-primary text-sm font-bold text-primary-foreground">{i + 1}</span>
								<div data-ev-id="ev_e4b94635e6" className="h-14 w-20 shrink-0 overflow-hidden rounded-md bg-muted">
									{mediaUrl(x.image_path) && <img data-ev-id="ev_6c7776603d" src={mediaUrl(x.image_path) ?? ''} alt="" className="h-full w-full object-cover" />}
								</div>
								<div data-ev-id="ev_bacb68e9b3" className="min-w-0 flex-1">
									<p data-ev-id="ev_7117682349" className="font-medium">{x.title}</p>
									<p data-ev-id="ev_5aeb19389f" className="line-clamp-1 text-sm text-muted-foreground">{x.description || 'Keine Beschreibung'}</p>
								</div>
								<div data-ev-id="ev_d0aaae91a6" className="flex flex-wrap gap-1">
									<button data-ev-id="ev_7888c7ee63" type="button" onClick={() => move(i, -1)} disabled={i === 0} className={btnGhost} aria-label="Nach oben">
										<ArrowUp className="h-4 w-4" aria-hidden="true" />
									</button>
									<button data-ev-id="ev_bb0cad0984" type="button" onClick={() => move(i, 1)} disabled={i === items.length - 1} className={btnGhost} aria-label="Nach unten">
										<ArrowDown className="h-4 w-4" aria-hidden="true" />
									</button>
									<button data-ev-id="ev_0d63e0df96" type="button" onClick={() => toggle(x)} className={btnGhost} aria-label={x.active ? 'Ausblenden' : 'Einblenden'}>
										{x.active ? <Eye className="h-4 w-4" aria-hidden="true" /> : <EyeOff className="h-4 w-4" aria-hidden="true" />}
									</button>
									<button data-ev-id="ev_4e3a6314af"
              type="button"
              onClick={() => setForm({ id: x.id, title: x.title, description: x.description ?? '', distance: x.distance ?? '', link_url: x.link_url ?? '', image_path: x.image_path })}
              className={btnGhost}
              aria-label="Bearbeiten">
                
										<Pencil className="h-4 w-4" aria-hidden="true" />
									</button>
									<button data-ev-id="ev_4a2085b4d2" type="button" onClick={() => remove(x)} className={`${btnGhost} text-red-700`} aria-label="Löschen">
										<Trash2 className="h-4 w-4" aria-hidden="true" />
									</button>
								</div>
							</li>
          )}
					</ol>
        }
			</section>
		</div>);

}