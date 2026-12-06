import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/helpers';
import { supabase } from '@/integrations/supabase/client';
import { ErrorNote, Spinner, Toggle } from '@/components/ui-bits';
import { ImageUpload } from '@/components/company/ImageUpload';
import { btnGhost, btnPrimary, btnSecondary, cardCls, inputCls, labelCls } from '@/lib/ui';
import { formatEuro } from '@/lib/format';
import { mediaUrl, removeMedia } from '@/lib/media';
import { OFFER_CATEGORIES, PRICE_UNITS } from '@/lib/hotel';

type Property = Tables<'properties'>;
type Offer = Tables<'offers'>;

export function OffersPanel({ property }: {property: Property;}) {
  const [offers, setOffers] = useState<Offer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Offer | 'new' | null>(null);

  const load = useCallback(async () => {
    if (!supabase) return;
    const { data, error: err } = await supabase.from('offers').select('*').eq('property_id', property.id).order('sort_order').order('created_at');
    if (err) setError(err.message);
    setOffers(data ?? []);
    setLoading(false);
  }, [property.id]);

  useEffect(() => {
    load();
  }, [load]);

  async function remove(o: Offer) {
    if (!supabase || !window.confirm(`Angebot „${o.name}“ löschen?`)) return;
    const { error: err } = await supabase.from('offers').delete().eq('id', o.id).eq('property_id', property.id);
    if (err) return setError(err.message);
    await removeMedia(o.image_path);
    setOffers((l) => l.filter((x) => x.id !== o.id));
  }

  if (loading) {
    return (
      <div data-ev-id="ev_bcc88dd020" className="flex justify-center p-10">
				<Spinner />
			</div>);

  }

  return (
    <div data-ev-id="ev_37dd426975" className="flex flex-col gap-5">
			<div data-ev-id="ev_eaf7b06be7" className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
				<div data-ev-id="ev_7476db52aa">
					<h2 data-ev-id="ev_b1e85f7db6" className="font-heading text-xl font-semibold">Angebote & Extras</h2>
					<p data-ev-id="ev_e17e5bd9dd" className="text-sm text-muted-foreground">Spa, Kulinarik, Erlebnisse oder Services – Gäste können sie direkt mitbuchen.</p>
				</div>
				{editing === null &&
        <button data-ev-id="ev_6b08d716f3" type="button" onClick={() => setEditing('new')} className={btnPrimary}>
						<Plus className="h-4 w-4" aria-hidden="true" /> Angebot hinzufügen
					</button>
        }
			</div>
			<ErrorNote message={error} />

			{editing !== null &&
      <OfferForm
        property={property}
        offer={editing === 'new' ? null : editing}
        nextOrder={offers.length}
        onCancel={() => setEditing(null)}
        onSaved={(o) => {
          setOffers((l) => l.some((x) => x.id === o.id) ? l.map((x) => x.id === o.id ? o : x) : [...l, o]);
          setEditing(null);
        }} />

      }

			{offers.length === 0 && editing === null ?
      <p data-ev-id="ev_c823d9e377" className={`${cardCls} p-8 text-center text-muted-foreground`}>Noch keine Angebote angelegt.</p> :

      <ul data-ev-id="ev_f3a0c39b33" className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
					{offers.map((o) => {
          const cat = OFFER_CATEGORIES.find((c) => c.id === o.category) ?? OFFER_CATEGORIES[4];
          const img = mediaUrl(o.image_path);
          return (
            <li data-ev-id="ev_3b335e2dc9" key={o.id} className={`${cardCls} flex flex-col overflow-hidden ${o.active ? '' : 'opacity-60'}`}>
								{img && <img data-ev-id="ev_8f349b5f56" src={img} alt={o.name} className="aspect-[16/9] w-full object-cover" loading="lazy" />}
								<div data-ev-id="ev_b3ecf7926a" className="flex flex-1 flex-col gap-2 p-5">
									<p data-ev-id="ev_8192b5283f" className="flex items-center gap-1.5 text-xs font-semibold text-accent">
										<cat.icon className="h-3.5 w-3.5" aria-hidden="true" /> {cat.label}
									</p>
									<h3 data-ev-id="ev_eceb8effd6" className="font-heading text-lg font-semibold">{o.name}</h3>
									{o.description && <p data-ev-id="ev_935844ca0e" className="line-clamp-2 text-sm text-ink/80">{o.description}</p>}
									<p data-ev-id="ev_b1594c8fa5" className="text-sm">
										<strong data-ev-id="ev_6ecd5ca26f">{formatEuro(o.price)}</strong> <span data-ev-id="ev_9cb9cb6c8c" className="text-muted-foreground">{PRICE_UNITS[o.price_unit]}</span>
									</p>
									<div data-ev-id="ev_97186f7a1c" className="mt-auto flex gap-1 pt-2">
										<button data-ev-id="ev_d8fe10ef32" type="button" onClick={() => setEditing(o)} className={btnGhost}>
											<Pencil className="h-4 w-4" aria-hidden="true" /> Bearbeiten
										</button>
										<button data-ev-id="ev_e9bde886d8" type="button" onClick={() => remove(o)} className={`${btnGhost} text-red-700`} aria-label={`${o.name} löschen`}>
											<Trash2 className="h-4 w-4" aria-hidden="true" />
										</button>
									</div>
								</div>
							</li>);

        })}
				</ul>
      }
		</div>);

}

function OfferForm({
  property,
  offer,
  nextOrder,
  onCancel,
  onSaved






}: {property: Property;offer: Offer | null;nextOrder: number;onCancel: () => void;onSaved: (o: Offer) => void;}) {
  const [form, setForm] = useState({
    name: offer?.name ?? '',
    description: offer?.description ?? '',
    category: offer?.category ?? 'spa',
    price: String(offer?.price ?? ''),
    price_unit: offer?.price_unit ?? 'per_stay',
    image_path: offer?.image_path ?? null,
    active: offer?.active ?? true
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    const price = Number(form.price.replace(',', '.') || 0);
    if (!Number.isFinite(price) || price < 0) return setError('Bitte geben Sie einen gültigen Preis an.');
    const payload = {
      name: form.name.trim(),
      description: form.description.trim() || null,
      category: form.category,
      price,
      price_unit: form.price_unit,
      image_path: form.image_path,
      active: form.active
    };
    setBusy(true);
    const { data, error: err } = offer ?
    await supabase.from('offers').update(payload).eq('id', offer.id).eq('property_id', property.id).select().single() :
    await supabase.from('offers').insert({ ...payload, property_id: property.id, sort_order: nextOrder }).select().single();
    setBusy(false);
    if (err) return setError(err.message);
    if (offer?.image_path && offer.image_path !== form.image_path) await removeMedia(offer.image_path);
    if (data) onSaved(data);
  }

  return (
    <form data-ev-id="ev_c13827b67e" onSubmit={submit} className={`${cardCls} grid gap-5 p-6 lg:grid-cols-[18rem_1fr]`}>
			<ImageUpload propertyId={property.id} path={form.image_path} onChange={(p) => setForm((f) => ({ ...f, image_path: p }))} label="Bild (optional)" />
			<div data-ev-id="ev_991a02c121" className="grid gap-4 sm:grid-cols-2">
				<h3 data-ev-id="ev_de6b12d40f" className="font-heading text-lg font-semibold sm:col-span-2">{offer ? 'Angebot bearbeiten' : 'Neues Angebot'}</h3>
				<label data-ev-id="ev_3dbe083ca0" className={labelCls}>
					Name
					<input data-ev-id="ev_e2452c473f" required value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="z. B. Hot-Stone-Massage" className={inputCls} />
				</label>
				<label data-ev-id="ev_f984c2d6f3" className={labelCls}>
					Kategorie
					<select data-ev-id="ev_9335192820" value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))} className={inputCls}>
						{OFFER_CATEGORIES.map((c) =>
            <option data-ev-id="ev_745ff4c554" key={c.id} value={c.id}>
								{c.label}
							</option>
            )}
					</select>
				</label>
				<label data-ev-id="ev_6bf74d5b13" className={`${labelCls} sm:col-span-2`}>
					Beschreibung
					<textarea data-ev-id="ev_87094d702c" rows={3} value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} className={`${inputCls} resize-y`} />
				</label>
				<label data-ev-id="ev_969ed696ef" className={labelCls}>
					Preis (€)
					<input data-ev-id="ev_f850bcae9f" required inputMode="decimal" value={form.price} onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))} className={inputCls} />
				</label>
				<label data-ev-id="ev_0c88f0b6c5" className={labelCls}>
					Abrechnung
					<select data-ev-id="ev_5f156acc1c" value={form.price_unit} onChange={(e) => setForm((f) => ({ ...f, price_unit: e.target.value }))} className={inputCls}>
						{Object.entries(PRICE_UNITS).map(([id, label]) =>
            <option data-ev-id="ev_f6c5cbf337" key={id} value={id}>
								{label}
							</option>
            )}
					</select>
				</label>
				<div data-ev-id="ev_cd78d47717" className="sm:col-span-2">
					<Toggle checked={form.active} onChange={(v) => setForm((f) => ({ ...f, active: v }))} label="Auf Hotelseite & in Buchungsmaske anzeigen" />
				</div>
				<div data-ev-id="ev_6a73a51ba9" className="sm:col-span-2">
					<ErrorNote message={error} />
				</div>
				<div data-ev-id="ev_4d926189ff" className="flex justify-end gap-2 sm:col-span-2">
					<button data-ev-id="ev_f1289663e5" type="button" onClick={onCancel} className={btnSecondary}>
						<X className="h-4 w-4" aria-hidden="true" /> Abbrechen
					</button>
					<button data-ev-id="ev_7438fa492c" type="submit" disabled={busy} className={btnPrimary}>
						{busy ? 'Wird gespeichert …' : 'Angebot speichern'}
					</button>
				</div>
			</div>
		</form>);

}