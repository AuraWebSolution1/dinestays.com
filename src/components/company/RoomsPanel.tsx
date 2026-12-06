import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { BedDouble, Coffee, Pencil, Plus, ShieldCheck, Tag, Trash2, Users, X } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/helpers';
import { supabase } from '@/integrations/supabase/client';
import { ErrorNote, Spinner, Toggle } from '@/components/ui-bits';
import { GalleryManager } from '@/components/company/GalleryManager';
import { fromItems, toItems, type GalleryItem } from '@/lib/gallery';
import { btnGhost, btnPrimary, btnSecondary, cardCls, inputCls, labelCls } from '@/lib/ui';
import { formatEuro } from '@/lib/format';
import { mediaUrl, removeMedia } from '@/lib/media';
import { termsFor } from '@/lib/business-terms';

type Property = Tables<'properties'>;
type Room = Tables<'rooms'>;
type Plan = Tables<'rate_plans'>;

export function RoomsPanel({ property }: {property: Property;}) {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingRoom, setEditingRoom] = useState<Room | 'new' | null>(null);
  const terms = termsFor(property.business_type);
  const isApartment = property.business_type === 'apartment';
  const [editingPlan, setEditingPlan] = useState<Plan | 'new' | null>(null);

  const load = useCallback(async () => {
    if (!supabase) return;
    const [r, p] = await Promise.all([
    supabase.from('rooms').select('*').eq('property_id', property.id).order('sort_order').order('created_at'),
    supabase.from('rate_plans').select('*').eq('property_id', property.id).order('created_at')]
    );
    if (r.error || p.error) setError((r.error ?? p.error)!.message);
    setRooms(r.data ?? []);
    setPlans(p.data ?? []);
    setLoading(false);
  }, [property.id]);

  useEffect(() => {
    load();
  }, [load]);

  async function removeRoom(room: Room) {
    if (!supabase || !window.confirm(`${terms.unit} „${room.name}“ löschen? Zugehörige Preispläne werden ebenfalls entfernt.`)) return;
    const { error: err } = await supabase.from('rooms').delete().eq('id', room.id).eq('property_id', property.id);
    if (err) return setError(err.message);
    await Promise.all([...new Set([room.image_path, ...(room.gallery_paths ?? [])])].map((p) => removeMedia(p)));
    setRooms((l) => l.filter((x) => x.id !== room.id));
    setPlans((l) => l.filter((x) => x.room_id !== room.id));
  }

  async function removePlan(plan: Plan) {
    if (!supabase || !window.confirm(`Preisplan „${plan.name}“ löschen?`)) return;
    const { error: err } = await supabase.from('rate_plans').delete().eq('id', plan.id).eq('property_id', property.id);
    if (err) return setError(err.message);
    setPlans((l) => l.filter((x) => x.id !== plan.id));
  }

  if (loading) {
    return (
      <div data-ev-id="ev_35f1cdd2bf" className="flex justify-center p-10">
				<Spinner />
			</div>);

  }

  return (
    <div data-ev-id="ev_7734412a77" className="flex flex-col gap-10">
			<ErrorNote message={error} />

			<section data-ev-id="ev_374f932bd9" className="flex flex-col gap-4">
				<div data-ev-id="ev_a4792a25ef" className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
					<div data-ev-id="ev_a28b94ab4d">
						<h2 data-ev-id="ev_c4e465d64d" className="font-heading text-xl font-semibold">{isApartment ? 'Wohnungen & Apartments' : 'Zimmer & Kategorien'}</h2>
						<p data-ev-id="ev_66efabe394" className="text-sm text-muted-foreground">Erscheinen auf Ihrer {terms.page} und in der Buchungsmaske.</p>
					</div>
					{editingRoom === null &&
          <button data-ev-id="ev_9df24040d3" type="button" onClick={() => setEditingRoom('new')} className={btnPrimary}>
							<Plus className="h-4 w-4" aria-hidden="true" /> {terms.unit} hinzufügen
						</button>
          }
				</div>

				{editingRoom !== null &&
        <RoomForm
          property={property}
          room={editingRoom === 'new' ? null : editingRoom}
          nextOrder={rooms.length}
          onCancel={() => setEditingRoom(null)}
          onSaved={(r) => {
            setRooms((l) => l.some((x) => x.id === r.id) ? l.map((x) => x.id === r.id ? r : x) : [...l, r]);
            setEditingRoom(null);
          }} />

        }

				{rooms.length === 0 && editingRoom === null ?
        <p data-ev-id="ev_78ad2a5a6c" className={`${cardCls} p-8 text-center text-muted-foreground`}>
						Noch keine {terms.units} angelegt. Ohne {terms.units} wird Ihr Standardpreis von {formatEuro(property.price_per_night)} pro Nacht verwendet.
					</p> :

        <ul data-ev-id="ev_6a4a93a35f" className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
						{rooms.map((r) => {
            const img = mediaUrl(r.gallery_paths?.[0] ?? r.image_path);
            const photoCount = r.gallery_paths?.length ?? 0;
            return (
              <li data-ev-id="ev_73b475cccc" key={r.id} className={`${cardCls} flex flex-col overflow-hidden ${r.active ? '' : 'opacity-60'}`}>
									<div data-ev-id="ev_865188e585" className="relative aspect-[16/9] bg-muted">
										<span data-ev-id="ev_rp_count" className="absolute bottom-2 right-2 rounded bg-black/65 px-2 py-0.5 text-xs font-semibold text-white">{photoCount}/5 Bilder</span>
										{img ?
                  <img data-ev-id="ev_6f329e46dd" src={img} alt={r.name} className="h-full w-full object-cover" loading="lazy" /> :

                  <div data-ev-id="ev_9dfc7d9110" className="grid h-full place-items-center text-muted-foreground">
												<BedDouble className="h-8 w-8" aria-hidden="true" />
											</div>
                  }
									</div>
									<div data-ev-id="ev_5e638b9da8" className="flex flex-1 flex-col gap-2 p-5">
										<div data-ev-id="ev_fe7c229ceb" className="flex items-start justify-between gap-2">
											<h3 data-ev-id="ev_9ff4f01a34" className="font-heading text-lg font-semibold">{r.name}</h3>
											{!r.active && <span data-ev-id="ev_93656b67ef" className="rounded bg-muted px-2 py-0.5 text-xs font-semibold">Ausgeblendet</span>}
										</div>
										<p data-ev-id="ev_0d910ee556" className="flex items-center gap-3 text-sm text-muted-foreground">
											<span data-ev-id="ev_944ab0e8d8" className="flex items-center gap-1">
												<Users className="h-4 w-4" aria-hidden="true" /> bis {r.capacity}
											</span>
											<span data-ev-id="ev_325b1ac13f" className="font-semibold text-ink">{formatEuro(r.base_price)} / Nacht</span>
										</p>
										{r.description && <p data-ev-id="ev_1040af6f05" className="line-clamp-2 text-sm text-ink/80">{r.description}</p>}
										<div data-ev-id="ev_8905e0abe4" className="mt-auto flex gap-1 pt-2">
											<button data-ev-id="ev_ba2a7de55a" type="button" onClick={() => setEditingRoom(r)} className={btnGhost}>
												<Pencil className="h-4 w-4" aria-hidden="true" /> Bearbeiten
											</button>
											<button data-ev-id="ev_5a577695e9" type="button" onClick={() => removeRoom(r)} className={`${btnGhost} text-red-700`} aria-label={`${r.name} löschen`}>
												<Trash2 className="h-4 w-4" aria-hidden="true" />
											</button>
										</div>
									</div>
								</li>);

          })}
					</ul>
        }
			</section>

			<section data-ev-id="ev_6db138f8fd" className="flex flex-col gap-4">
				<div data-ev-id="ev_951eef101d" className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
					<div data-ev-id="ev_88a7309ab9">
						<h2 data-ev-id="ev_4f329531cd" className="font-heading text-xl font-semibold">Preispläne</h2>
						<p data-ev-id="ev_f46f63a407" className="text-sm text-muted-foreground">
							Tarife wie „Flex mit Frühstück“ oder „Spartarif“ – als Auf- oder Abschlag pro Nacht auf den {isApartment ? 'Wohnungspreis' : 'Zimmerpreis'}.
						</p>
					</div>
					{editingPlan === null &&
          <button data-ev-id="ev_e9dece949e" type="button" onClick={() => setEditingPlan('new')} className={btnPrimary}>
							<Plus className="h-4 w-4" aria-hidden="true" /> Preisplan hinzufügen
						</button>
          }
				</div>

				{editingPlan !== null &&
        <PlanForm
          property={property}
          rooms={rooms}
          plan={editingPlan === 'new' ? null : editingPlan}
          onCancel={() => setEditingPlan(null)}
          onSaved={(p) => {
            setPlans((l) => l.some((x) => x.id === p.id) ? l.map((x) => x.id === p.id ? p : x) : [...l, p]);
            setEditingPlan(null);
          }} />

        }

				<div data-ev-id="ev_7370ec2d03" className={`${cardCls} overflow-hidden`}>
					{plans.length === 0 ?
          <p data-ev-id="ev_f211265393" className="p-8 text-center text-muted-foreground">Noch keine Preispläne. Gäste buchen dann zum {isApartment ? 'Wohnungspreis' : 'Zimmerpreis'}.</p> :

          <ul data-ev-id="ev_77733f5f18" className="divide-y divide-border">
							{plans.map((p) => {
              const adj = Number(p.price_adjustment);
              return (
                <li data-ev-id="ev_fa7f60588a" key={p.id} className={`grid gap-3 p-5 md:grid-cols-[1.5fr_1fr_auto] md:items-center ${p.active ? '' : 'opacity-60'}`}>
										<div data-ev-id="ev_47a071f703">
											<p data-ev-id="ev_bee306383b" className="flex items-center gap-2 font-semibold">
												<Tag className="h-4 w-4 text-accent" aria-hidden="true" /> {p.name}
											</p>
											<p data-ev-id="ev_f3ba9cf275" className="text-sm text-muted-foreground">
												{p.room_id ? rooms.find((r) => r.id === p.room_id)?.name ?? terms.unit : `Alle ${terms.units}`}
												{p.description ? ` · ${p.description}` : ''}
											</p>
										</div>
										<div data-ev-id="ev_fa1d0fd023" className="flex flex-wrap items-center gap-2 text-sm">
											<span data-ev-id="ev_b4ebcfdede" className="font-semibold">
												{adj === 0 ? isApartment ? 'Wohnungspreis' : 'Zimmerpreis' : `${adj > 0 ? '+' : '−'} ${formatEuro(Math.abs(adj))} / Nacht`}
											</span>
											{p.breakfast_included &&
                    <span data-ev-id="ev_5aedfdae8c" className="inline-flex items-center gap-1 rounded bg-secondary px-2 py-0.5 text-xs font-medium text-primary">
													<Coffee className="h-3 w-3" aria-hidden="true" /> Frühstück
												</span>
                    }
											{p.free_cancellation &&
                    <span data-ev-id="ev_f3f74e334d" className="inline-flex items-center gap-1 rounded bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-800">
													<ShieldCheck className="h-3 w-3" aria-hidden="true" /> Kostenlos stornierbar
												</span>
                    }
										</div>
										<div data-ev-id="ev_5880fc09ca" className="flex gap-1">
											<button data-ev-id="ev_979c83e8d9" type="button" onClick={() => setEditingPlan(p)} className={btnGhost} aria-label={`${p.name} bearbeiten`}>
												<Pencil className="h-4 w-4" aria-hidden="true" />
											</button>
											<button data-ev-id="ev_5bf57c23d4" type="button" onClick={() => removePlan(p)} className={`${btnGhost} text-red-700`} aria-label={`${p.name} löschen`}>
												<Trash2 className="h-4 w-4" aria-hidden="true" />
											</button>
										</div>
									</li>);

            })}
						</ul>
          }
				</div>
			</section>
		</div>);

}

function RoomForm({
  property,
  room,
  nextOrder,
  onCancel,
  onSaved






}: {property: Property;room: Room | null;nextOrder: number;onCancel: () => void;onSaved: (r: Room) => void;}) {
  const [form, setForm] = useState({
    name: room?.name ?? '',
    description: room?.description ?? '',
    capacity: String(room?.capacity ?? 2),
    base_price: String(room?.base_price ?? property.price_per_night),
    active: room?.active ?? true
  });
  const [photos, setPhotos] = useState<GalleryItem[]>(() => toItems(room?.gallery_paths, room?.gallery_captions));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    const price = Number(form.base_price.replace(',', '.'));
    if (!Number.isFinite(price) || price < 0) return setError('Bitte geben Sie einen gültigen Preis an.');
    const payload = {
      name: form.name.trim(),
      description: form.description.trim() || null,
      capacity: Math.min(20, Math.max(1, Number(form.capacity) || 1)),
      base_price: price,
      ...fromItems(photos),
      image_path: photos[0]?.path ?? null,
      active: form.active
    };
    setBusy(true);
    const { data, error: err } = room ?
    await supabase.from('rooms').update(payload).eq('id', room.id).eq('property_id', property.id).select().single() :
    await supabase.from('rooms').insert({ ...payload, property_id: property.id, sort_order: nextOrder }).select().single();
    setBusy(false);
    if (err) return setError(err.message);
    if (room) {
      const keep = new Set(payload.gallery_paths);
      const old = [...new Set([room.image_path, ...(room.gallery_paths ?? [])])].filter((p): p is string => !!p && !keep.has(p));
      await Promise.all(old.map((p) => removeMedia(p)));
    }
    if (data) onSaved(data);
  }

  return (
    <form data-ev-id="ev_efac085e73" onSubmit={submit} className={`${cardCls} flex flex-col gap-6 p-6`}>
			<div data-ev-id="ev_3356234b6b" className="grid gap-4 sm:grid-cols-2">
				<h3 data-ev-id="ev_2dcc200529" className="font-heading text-lg font-semibold sm:col-span-2">{termsFor(property.business_type).unit === 'Wohnung' ? room ? 'Wohnung bearbeiten' : 'Neue Wohnung' : room ? 'Zimmer bearbeiten' : 'Neues Zimmer'}</h3>
				<label data-ev-id="ev_c8f018daa9" className={`${labelCls} sm:col-span-2`}>
					Name
					<input data-ev-id="ev_06acf2d2ab" required value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder={termsFor(property.business_type).unit === 'Wohnung' ? 'z. B. Apartment Bergblick' : 'z. B. Doppelzimmer Deluxe'} className={inputCls} />
				</label>
				<label data-ev-id="ev_5b02fcc6ec" className={`${labelCls} sm:col-span-2`}>
					Beschreibung
					<textarea data-ev-id="ev_d6d509d860" rows={3} value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} className={`${inputCls} resize-y`} />
				</label>
				<label data-ev-id="ev_6d33eaf0d2" className={labelCls}>
					Max. Personen
					<input data-ev-id="ev_feadf613fe" type="number" min={1} max={20} value={form.capacity} onChange={(e) => setForm((f) => ({ ...f, capacity: e.target.value }))} className={inputCls} />
				</label>
				<label data-ev-id="ev_9816e7cecc" className={labelCls}>
					Preis pro Nacht (€)
					<input data-ev-id="ev_85668fbc70" required inputMode="decimal" value={form.base_price} onChange={(e) => setForm((f) => ({ ...f, base_price: e.target.value }))} className={inputCls} />
				</label>
				<fieldset data-ev-id="ev_rp_photos" className="flex flex-col gap-3 sm:col-span-2">
					<legend data-ev-id="ev_rp_photos_lg" className="text-sm font-semibold">
						{termsFor(property.business_type).unit === 'Wohnung' ? 'Bilder der Wohnung' : 'Zimmerbilder'} <span data-ev-id="ev_rp_photos_n" className="font-normal text-muted-foreground">({photos.length}/5)</span>
					</legend>
					<GalleryManager propertyId={property.id} items={photos} onChange={setPhotos} max={5} label={termsFor(property.business_type).unit === 'Wohnung' ? 'Wohnungsbild' : 'Zimmerbild'} />
				</fieldset>
				<div data-ev-id="ev_158cf57e6b" className="sm:col-span-2">
					<Toggle checked={form.active} onChange={(v) => setForm((f) => ({ ...f, active: v }))} label={`Auf der ${termsFor(property.business_type).page} anzeigen`} />
				</div>
				<div data-ev-id="ev_76b11befa0" className="sm:col-span-2">
					<ErrorNote message={error} />
				</div>
				<div data-ev-id="ev_ac621d6033" className="flex justify-end gap-2 sm:col-span-2">
					<button data-ev-id="ev_8945127ca5" type="button" onClick={onCancel} className={btnSecondary}>
						<X className="h-4 w-4" aria-hidden="true" /> Abbrechen
					</button>
					<button data-ev-id="ev_c00b86dfe2" type="submit" disabled={busy} className={btnPrimary}>
						{busy ? 'Wird gespeichert …' : `${termsFor(property.business_type).unit} speichern`}
					</button>
				</div>
			</div>
		</form>);

}

function PlanForm({
  property,
  rooms,
  plan,
  onCancel,
  onSaved






}: {property: Property;rooms: Room[];plan: Plan | null;onCancel: () => void;onSaved: (p: Plan) => void;}) {
  const [form, setForm] = useState({
    name: plan?.name ?? '',
    description: plan?.description ?? '',
    room_id: plan?.room_id ?? '',
    price_adjustment: String(plan?.price_adjustment ?? 0),
    breakfast_included: plan?.breakfast_included ?? false,
    free_cancellation: plan?.free_cancellation ?? false,
    active: plan?.active ?? true
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    const adj = Number(form.price_adjustment.replace(',', '.'));
    if (!Number.isFinite(adj)) return setError('Bitte geben Sie einen gültigen Betrag an.');
    const payload = {
      name: form.name.trim(),
      description: form.description.trim() || null,
      room_id: form.room_id || null,
      price_adjustment: adj,
      breakfast_included: form.breakfast_included,
      free_cancellation: form.free_cancellation,
      active: form.active
    };
    setBusy(true);
    const { data, error: err } = plan ?
    await supabase.from('rate_plans').update(payload).eq('id', plan.id).eq('property_id', property.id).select().single() :
    await supabase.from('rate_plans').insert({ ...payload, property_id: property.id }).select().single();
    setBusy(false);
    if (err) return setError(err.message);
    if (data) onSaved(data);
  }

  return (
    <form data-ev-id="ev_08852ae141" onSubmit={submit} className={`${cardCls} grid gap-4 p-6 sm:grid-cols-2`}>
			<h3 data-ev-id="ev_0561e44b7b" className="font-heading text-lg font-semibold sm:col-span-2">{plan ? 'Preisplan bearbeiten' : 'Neuer Preisplan'}</h3>
			<label data-ev-id="ev_ae18295244" className={labelCls}>
				Name
				<input data-ev-id="ev_49df71115b" required value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="z. B. Flex mit Frühstück" className={inputCls} />
			</label>
			<label data-ev-id="ev_8e585bd67f" className={labelCls}>
				Gilt für
				<select data-ev-id="ev_f2ec27d26b" value={form.room_id} onChange={(e) => setForm((f) => ({ ...f, room_id: e.target.value }))} className={inputCls}>
					<option data-ev-id="ev_941bacf849" value="">Alle {termsFor(property.business_type).units}</option>
					{rooms.map((r) =>
          <option data-ev-id="ev_c269d0bde3" key={r.id} value={r.id}>
							{r.name}
						</option>
          )}
				</select>
			</label>
			<label data-ev-id="ev_68ffbd108e" className={labelCls}>
				Auf-/Abschlag pro Nacht (€)
				<input data-ev-id="ev_c64aaab61c" inputMode="decimal" value={form.price_adjustment} onChange={(e) => setForm((f) => ({ ...f, price_adjustment: e.target.value }))} className={inputCls} />
				<span data-ev-id="ev_6352157cd1" className="mt-1 block text-xs font-normal text-muted-foreground">z. B. 18 für Frühstück, −15 für einen Spartarif</span>
			</label>
			<label data-ev-id="ev_347f64249c" className={labelCls}>
				Kurzbeschreibung
				<input data-ev-id="ev_cb7d10f42e" value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} placeholder="z. B. Bis 24 h vorher kostenlos stornierbar" className={inputCls} />
			</label>
			<Toggle checked={form.breakfast_included} onChange={(v) => setForm((f) => ({ ...f, breakfast_included: v }))} label="Frühstück inklusive" />
			<Toggle checked={form.free_cancellation} onChange={(v) => setForm((f) => ({ ...f, free_cancellation: v }))} label="Kostenlose Stornierung" />
			<div data-ev-id="ev_378060d4b5" className="sm:col-span-2">
				<Toggle checked={form.active} onChange={(v) => setForm((f) => ({ ...f, active: v }))} label="Preisplan buchbar" />
			</div>
			<div data-ev-id="ev_7497fb0d01" className="sm:col-span-2">
				<ErrorNote message={error} />
			</div>
			<div data-ev-id="ev_6ac47c2010" className="flex justify-end gap-2 sm:col-span-2">
				<button data-ev-id="ev_116808aed7" type="button" onClick={onCancel} className={btnSecondary}>
					<X className="h-4 w-4" aria-hidden="true" /> Abbrechen
				</button>
				<button data-ev-id="ev_8437cf167f" type="submit" disabled={busy} className={btnPrimary}>
					{busy ? 'Wird gespeichert …' : 'Preisplan speichern'}
				</button>
			</div>
		</form>);

}