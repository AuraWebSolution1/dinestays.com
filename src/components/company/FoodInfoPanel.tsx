import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Leaf, Pencil, Plus, Sprout, Trash2, Wheat, X } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/helpers';
import { supabase } from '@/integrations/supabase/client';
import { ErrorNote, Spinner, Toggle } from '@/components/ui-bits';
import { SaveBar } from '@/components/company/SaveBar';
import { usePropertySave } from '@/hooks/use-property-save';
import { ADDITIVES, ALLERGENS, DEFAULT_CATEGORIES, codesOf } from '@/lib/food-info';
import { formatEuro } from '@/lib/format';
import { btnGhost, btnPrimary, btnSecondary, cardCls, inputCls, labelCls } from '@/lib/ui';

type Property = Tables<'properties'>;
type Item = Tables<'menu_items'>;

interface Draft {
  id: string | null;
  category: string;
  name: string;
  description: string;
  price: string;
  allergens: string[];
  additives: string[];
  vegetarian: boolean;
  vegan: boolean;
  active: boolean;
}

const emptyDraft = (category = 'Hauptgerichte'): Draft => ({ id: null, category, name: '', description: '', price: '', allergens: [], additives: [], vegetarian: false, vegan: false, active: true });

/** Gasthaus: dishes with allergens & additives (EU food information) plus a general note. */
export function FoodInfoPanel({ property, onSaved }: {property: Property;onSaved: (p: Property) => void;}) {
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);
  const note = usePropertySave(property, onSaved);
  const [noteText, setNoteText] = useState(property.food_info_note ?? '');

  useEffect(() => {
    if (!supabase) return;
    supabase.
    from('menu_items').
    select('*').
    eq('property_id', property.id).
    order('sort_order').
    order('name').
    then(({ data, error: err }) => {
      if (err) setError(err.message);
      setItems(data ?? []);
      setLoading(false);
    });
  }, [property.id]);

  const categories = useMemo(() => Array.from(new Set([...items.map((i) => i.category), ...DEFAULT_CATEGORIES])), [items]);
  const groups = useMemo(() => {
    const map = new Map<string, Item[]>();
    items.forEach((i) => map.set(i.category, [...(map.get(i.category) ?? []), i]));
    return [...map.entries()];
  }, [items]);

  function edit(i: Item) {
    setDraft({
      id: i.id,
      category: i.category,
      name: i.name,
      description: i.description ?? '',
      price: i.price != null ? String(i.price).replace('.', ',') : '',
      allergens: i.allergens,
      additives: i.additives,
      vegetarian: i.vegetarian,
      vegan: i.vegan,
      active: i.active
    });
  }

  function toggleIn(key: 'allergens' | 'additives', id: string) {
    setDraft((d) => d && { ...d, [key]: d[key].includes(id) ? d[key].filter((x) => x !== id) : [...d[key], id] });
  }

  async function saveDish(e: FormEvent) {
    e.preventDefault();
    if (!supabase || !draft) return;
    setError(null);
    const priceRaw = draft.price.trim().replace(',', '.');
    const price = priceRaw ? Number(priceRaw) : null;
    if (price != null && (!Number.isFinite(price) || price < 0)) return setError('Bitte geben Sie einen gültigen Preis an oder lassen Sie das Feld leer.');
    const payload = {
      property_id: property.id,
      category: draft.category.trim().slice(0, 60) || 'Hauptgerichte',
      name: draft.name.trim().slice(0, 120),
      description: draft.description.trim().slice(0, 400) || null,
      price,
      allergens: draft.allergens,
      additives: draft.additives,
      vegetarian: draft.vegetarian || draft.vegan,
      vegan: draft.vegan,
      active: draft.active
    };
    if (!payload.name) return setError('Bitte geben Sie den Namen des Gerichts an.');
    setBusy(true);
    const res = draft.id ?
    await supabase.from('menu_items').update(payload).eq('id', draft.id).eq('property_id', property.id).select().single() :
    await supabase.from('menu_items').insert({ ...payload, sort_order: items.length }).select().single();
    setBusy(false);
    if (res.error) return setError(res.error.message);
    const saved = res.data;
    setItems((list) => draft.id ? list.map((i) => i.id === saved.id ? saved : i) : [...list, saved]);
    setDraft(null);
  }

  async function remove(i: Item) {
    if (!supabase || !window.confirm(`„${i.name}“ wirklich löschen?`)) return;
    const { error: err } = await supabase.from('menu_items').delete().eq('id', i.id).eq('property_id', property.id);
    if (err) return setError(err.message);
    setItems((list) => list.filter((x) => x.id !== i.id));
    if (draft?.id === i.id) setDraft(null);
  }

  async function saveNote(e: FormEvent) {
    e.preventDefault();
    await note.save({ food_info_note: noteText.trim().slice(0, 600) || null });
  }

  return (
    <div data-ev-id="ev_fip_root" className="flex flex-col gap-6">
      <section data-ev-id="ev_fip_intro" className={`${cardCls} flex flex-col gap-2 p-6`}>
        <h2 data-ev-id="ev_fip_title" className="flex items-center gap-2 font-heading text-lg font-semibold">
          <Wheat className="h-5 w-5 text-primary" aria-hidden="true" /> Lebensmittelinformationen
        </h2>
        <p data-ev-id="ev_fip_text" className="text-sm text-muted-foreground text-pretty">
          Erfassen Sie Ihre Gerichte mit den 14 Hauptallergenen und kennzeichnungspflichtigen Zusatzstoffen. Gäste sehen sie auf Ihrer Gasthaus-Seite unter „Speisen & Allergene“ mit Legende in ihrer Sprache.
        </p>
      </section>

      <form data-ev-id="ev_fip_noteform" onSubmit={saveNote} className={`${cardCls} flex flex-col gap-4 p-6`}>
        <label data-ev-id="ev_fip_note_l" className={labelCls}>
          Allgemeiner Hinweis (optional)
          <textarea data-ev-id="ev_fip_note"
          rows={2}
          maxLength={600}
          value={noteText}
          onChange={(e) => {
            setNoteText(e.target.value);
            note.setSaved(false);
          }}
          placeholder="z. B. In unserer Küche werden alle Allergene verarbeitet – Spuren können nicht ausgeschlossen werden."
          className={`${inputCls} resize-y`} />
        </label>
        <SaveBar busy={note.busy} saved={note.saved} error={note.error} />
      </form>

      <section data-ev-id="ev_fip_list" className={`${cardCls} flex flex-col gap-4 p-6`}>
        <div data-ev-id="ev_fip_list_head" className="flex flex-wrap items-center justify-between gap-3">
          <h2 data-ev-id="ev_fip_list_t" className="font-heading text-lg font-semibold">Gerichte ({items.length})</h2>
          {!draft &&
          <button data-ev-id="ev_fip_add" type="button" onClick={() => setDraft(emptyDraft(groups.at(-1)?.[0]))} className={btnPrimary}>
              <Plus className="h-4 w-4" aria-hidden="true" /> Gericht hinzufügen
            </button>
          }
        </div>
        <ErrorNote message={error} />

        {draft &&
        <form data-ev-id="ev_fip_form" onSubmit={saveDish} className="flex flex-col gap-5 rounded-lg border border-primary/30 bg-primary/5 p-5">
            <div data-ev-id="ev_fip_form_head" className="flex items-center justify-between">
              <h3 data-ev-id="ev_fip_form_t" className="font-heading font-semibold">{draft.id ? 'Gericht bearbeiten' : 'Neues Gericht'}</h3>
              <button data-ev-id="ev_fip_form_x" type="button" onClick={() => setDraft(null)} aria-label="Abbrechen" className="grid h-11 w-11 place-items-center rounded-md hover:bg-white">
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div data-ev-id="ev_fip_fields" className="grid gap-4 sm:grid-cols-2">
              <label data-ev-id="ev_fip_name_l" className={labelCls}>
                Name des Gerichts
                <input data-ev-id="ev_fip_name" required maxLength={120} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="z. B. Wiener Schnitzel mit Kartoffelsalat" className={inputCls} />
              </label>
              <label data-ev-id="ev_fip_cat_l" className={labelCls}>
                Kategorie
                <input data-ev-id="ev_fip_cat" list="fip-categories" maxLength={60} value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })} className={inputCls} />
                <datalist data-ev-id="ev_fip_cat_dl" id="fip-categories">
                  {categories.map((c) => <option data-ev-id="ev_fip_cat_o" key={c} value={c} />)}
                </datalist>
              </label>
              <label data-ev-id="ev_fip_desc_l" className={`${labelCls} sm:col-span-2`}>
                Beschreibung (optional)
                <input data-ev-id="ev_fip_desc" maxLength={400} value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} className={inputCls} />
              </label>
              <label data-ev-id="ev_fip_price_l" className={labelCls}>
                Preis in € (optional)
                <input data-ev-id="ev_fip_price" inputMode="decimal" value={draft.price} onChange={(e) => setDraft({ ...draft, price: e.target.value })} placeholder="z. B. 18,90" className={inputCls} />
              </label>
            </div>

            <fieldset data-ev-id="ev_fip_allergens" className="flex flex-col gap-2">
              <legend data-ev-id="ev_fip_allergens_l" className="text-sm font-semibold">Allergene (14 Hauptallergene)</legend>
              <div data-ev-id="ev_fip_allergens_g" className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {ALLERGENS.map((a) =>
              <label data-ev-id="ev_fip_al" key={a.id} className={`flex min-h-11 cursor-pointer items-center gap-2.5 rounded-md border px-3 py-2 text-sm ${draft.allergens.includes(a.id) ? 'border-primary bg-white' : 'border-border bg-white/60'}`}>
                    <input data-ev-id="ev_fip_al_i" type="checkbox" checked={draft.allergens.includes(a.id)} onChange={() => toggleIn('allergens', a.id)} className="h-4 w-4 accent-[var(--color-primary)]" />
                    <span data-ev-id="ev_fip_al_c" className="w-5 font-semibold text-primary">{a.code}</span> {a.label.de}
                  </label>
              )}
              </div>
            </fieldset>

            <fieldset data-ev-id="ev_fip_additives" className="flex flex-col gap-2">
              <legend data-ev-id="ev_fip_additives_l" className="text-sm font-semibold">Zusatzstoffe</legend>
              <div data-ev-id="ev_fip_additives_g" className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {ADDITIVES.map((a) =>
              <label data-ev-id="ev_fip_ad" key={a.id} className={`flex min-h-11 cursor-pointer items-center gap-2.5 rounded-md border px-3 py-2 text-sm ${draft.additives.includes(a.id) ? 'border-primary bg-white' : 'border-border bg-white/60'}`}>
                    <input data-ev-id="ev_fip_ad_i" type="checkbox" checked={draft.additives.includes(a.id)} onChange={() => toggleIn('additives', a.id)} className="h-4 w-4 accent-[var(--color-primary)]" />
                    <span data-ev-id="ev_fip_ad_c" className="w-5 font-semibold text-primary">{a.code}</span> {a.label.de}
                  </label>
              )}
              </div>
            </fieldset>

            <div data-ev-id="ev_fip_toggles" className="grid gap-3 sm:grid-cols-3">
              <Toggle checked={draft.vegetarian || draft.vegan} onChange={(v) => setDraft({ ...draft, vegetarian: v, vegan: v ? draft.vegan : false })} label="Vegetarisch" />
              <Toggle checked={draft.vegan} onChange={(v) => setDraft({ ...draft, vegan: v, vegetarian: v || draft.vegetarian })} label="Vegan" />
              <Toggle checked={draft.active} onChange={(v) => setDraft({ ...draft, active: v })} label="Auf der Seite zeigen" />
            </div>

            <div data-ev-id="ev_fip_actions" className="flex flex-wrap justify-end gap-2">
              <button data-ev-id="ev_fip_cancel" type="button" onClick={() => setDraft(null)} className={btnSecondary}>Abbrechen</button>
              <button data-ev-id="ev_fip_save" type="submit" disabled={busy} className={btnPrimary}>{busy ? 'Wird gespeichert …' : 'Gericht speichern'}</button>
            </div>
          </form>
        }

        {loading ?
        <Spinner /> :
        !items.length ?
        <p data-ev-id="ev_fip_empty" className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">Noch keine Gerichte erfasst.</p> :

        groups.map(([category, list]) =>
        <div data-ev-id="ev_fip_group" key={category} className="flex flex-col">
              <h3 data-ev-id="ev_fip_group_t" className="border-b border-border pb-2 text-sm font-semibold text-muted-foreground">{category}</h3>
              <ul data-ev-id="ev_fip_group_l" className="divide-y divide-border">
                {list.map((i) => {
              const codes = codesOf(i.allergens, i.additives);
              return (
                <li data-ev-id="ev_fip_item" key={i.id} className={`flex flex-wrap items-center justify-between gap-3 py-3 ${i.active ? '' : 'opacity-60'}`}>
                      <div data-ev-id="ev_fip_item_m" className="min-w-0">
                        <p data-ev-id="ev_fip_item_n" className="flex flex-wrap items-center gap-2 font-medium">
                          {i.name}
                          {i.vegan ? <Sprout className="h-4 w-4 text-emerald-700" aria-label="Vegan" /> : i.vegetarian ? <Leaf className="h-4 w-4 text-lime-700" aria-label="Vegetarisch" /> : null}
                          {!i.active && <span data-ev-id="ev_fip_item_h" className="rounded bg-muted px-1.5 py-0.5 text-xs">ausgeblendet</span>}
                        </p>
                        <p data-ev-id="ev_fip_item_c" className="text-xs text-muted-foreground">
                          {codes.length ? `Kennzeichnung: ${codes.join(', ')}` : 'Keine Allergene/Zusatzstoffe angegeben'}
                          {i.price != null && ` · ${formatEuro(i.price)}`}
                        </p>
                      </div>
                      <div data-ev-id="ev_fip_item_a" className="flex gap-1">
                        <button data-ev-id="ev_fip_edit" type="button" onClick={() => edit(i)} className={btnGhost}><Pencil className="h-4 w-4" aria-hidden="true" /> Bearbeiten</button>
                        <button data-ev-id="ev_fip_del" type="button" onClick={() => remove(i)} className={`${btnGhost} text-red-700`} aria-label={`${i.name} löschen`}><Trash2 className="h-4 w-4" aria-hidden="true" /></button>
                      </div>
                    </li>);

            })}
              </ul>
            </div>
        )
        }
      </section>
    </div>);

}
