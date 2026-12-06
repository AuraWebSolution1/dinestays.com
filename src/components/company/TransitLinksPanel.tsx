import { useEffect, useState, type FormEvent } from 'react';
import { ArrowDown, ArrowUp, Bus, Plus, Trash2 } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/helpers';
import { supabase } from '@/integrations/supabase/client';
import { ErrorNote, Spinner } from '@/components/ui-bits';
import { PLANNER_TEMPLATES, TRANSIT_KINDS, isHttps, transitKind, type TransitKind } from '@/lib/transit';
import { btnGhost, btnPrimary, cardCls, inputCls, labelCls } from '@/lib/ui';

type Link = Tables<'property_transit_links'>;
const MAX = 10;

/** Hosts link nearby stops, timetables, tickets and shuttles for guests arriving by public transport. */
export function TransitLinksPanel({ property }: {property: Tables<'properties'>;}) {
  const [links, setLinks] = useState<Link[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ kind: 'bus' as TransitKind, label: '', note: '', url: '' });

  useEffect(() => {
    if (!supabase) return;
    supabase.from('property_transit_links').select('*').eq('property_id', property.id).order('sort_order').order('created_at').then(({ data, error: err }) => {
      if (err) setError(err.message);
      setLinks(data ?? []);
      setLoading(false);
    });
  }, [property.id]);

  async function add(e: FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    const url = form.url.trim();
    if (!form.label.trim()) return setError('Bitte geben Sie einen Namen an, z. B. „Bushaltestelle Dorfplatz“.');
    if (url && !isHttps(url)) return setError('Der Link muss mit https:// beginnen.');
    if (links.length >= MAX) return setError(`Maximal ${MAX} Einträge möglich.`);
    setError(null);
    setBusy(true);
    const { data, error: err } = await supabase.
    from('property_transit_links').
    insert({ property_id: property.id, kind: form.kind, label: form.label.trim().slice(0, 100), note: form.note.trim().slice(0, 160) || null, url: url || null, sort_order: links.length }).
    select().
    single();
    setBusy(false);
    if (err) return setError(err.message);
    setLinks((l) => [...l, data]);
    setForm({ kind: form.kind, label: '', note: '', url: '' });
  }

  async function remove(l: Link) {
    if (!supabase) return;
    const { error: err } = await supabase.from('property_transit_links').delete().eq('id', l.id).eq('property_id', property.id);
    if (err) return setError(err.message);
    setLinks((list) => list.filter((x) => x.id !== l.id));
  }

  async function move(i: number, d: number) {
    if (!supabase) return;
    const next = [...links];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    setLinks(next);
    await Promise.all(next.map((l, idx) => supabase!.from('property_transit_links').update({ sort_order: idx }).eq('id', l.id).eq('property_id', property.id)));
  }

  return (
    <section data-ev-id="ev_tlp_root" className={`${cardCls} mt-6 flex flex-col gap-5 p-6`}>
      <div data-ev-id="ev_tlp_head">
        <h2 data-ev-id="ev_tlp_title" className="flex items-center gap-2 font-heading text-lg font-semibold">
          <Bus className="h-5 w-5 text-primary" aria-hidden="true" /> ÖPNV-Anbindung & Links
        </h2>
        <p data-ev-id="ev_tlp_text" className="mt-1 text-sm text-muted-foreground text-pretty">
          Verlinken Sie Haltestellen, Bahnhöfe, Fahrpläne, Tickets oder Shuttle-Services. Gäste sehen sie auf Ihrer Seite unter „Lage & Umgebung“ – zusammen mit einer automatischen Verbindungssuche mit Bus & Bahn zu Ihrer Adresse. Den kurzen ÖPNV-Text pflegen Sie unter „Stammdaten“.
        </p>
      </div>
      <ErrorNote message={error} />

      {loading ?
      <Spinner /> :
      links.length > 0 &&
      <ul data-ev-id="ev_tlp_list" className="divide-y divide-border rounded-lg border border-border">
            {links.map((l, i) => {
          const k = transitKind(l.kind);
          return (
            <li data-ev-id="ev_tlp_item" key={l.id} className="flex flex-wrap items-center gap-3 px-3 py-2.5">
                  <k.icon className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
                  <div data-ev-id="ev_tlp_item_t" className="min-w-0 flex-1">
                    <p data-ev-id="ev_tlp_item_l" className="font-medium">{l.label} <span data-ev-id="ev_tlp_item_k" className="text-xs font-normal text-muted-foreground">· {k.label}</span></p>
                    {(l.note || l.url) && <p data-ev-id="ev_tlp_item_n" className="truncate text-xs text-muted-foreground">{[l.note, l.url].filter(Boolean).join(' · ')}</p>}
                  </div>
                  <div data-ev-id="ev_tlp_item_a" className="flex gap-1">
                    <button data-ev-id="ev_tlp_up" type="button" disabled={i === 0} onClick={() => move(i, -1)} className={btnGhost} aria-label={`${l.label} nach oben`}><ArrowUp className="h-4 w-4" aria-hidden="true" /></button>
                    <button data-ev-id="ev_tlp_down" type="button" disabled={i === links.length - 1} onClick={() => move(i, 1)} className={btnGhost} aria-label={`${l.label} nach unten`}><ArrowDown className="h-4 w-4" aria-hidden="true" /></button>
                    <button data-ev-id="ev_tlp_del" type="button" onClick={() => remove(l)} className={`${btnGhost} text-red-700`} aria-label={`${l.label} löschen`}><Trash2 className="h-4 w-4" aria-hidden="true" /></button>
                  </div>
                </li>);

        })}
          </ul>

      }

      {links.length < MAX &&
      <form data-ev-id="ev_tlp_form" onSubmit={add} className="grid gap-4 rounded-lg bg-muted p-4 sm:grid-cols-2">
          <label data-ev-id="ev_tlp_kind_l" className={labelCls}>
            Art
            <select data-ev-id="ev_tlp_kind" value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value as TransitKind })} className={inputCls}>
              {TRANSIT_KINDS.map((k) => <option data-ev-id="ev_tlp_kind_o" key={k.id} value={k.id}>{k.label}</option>)}
            </select>
          </label>
          <label data-ev-id="ev_tlp_label_l" className={labelCls}>
            Name
            <input data-ev-id="ev_tlp_label" required maxLength={100} value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} placeholder="z. B. Haltestelle Dorfplatz (Linie 4)" className={inputCls} />
          </label>
          <label data-ev-id="ev_tlp_note_l" className={labelCls}>
            Hinweis (optional)
            <input data-ev-id="ev_tlp_note" maxLength={160} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="z. B. 3 Min. zu Fuß, stündlich" className={inputCls} />
          </label>
          <label data-ev-id="ev_tlp_url_l" className={labelCls}>
            Link zu Fahrplan / Weiterleitung (optional)
            <input data-ev-id="ev_tlp_url" type="url" maxLength={500} value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} placeholder="https://…" className={inputCls} />
          </label>
          <div data-ev-id="ev_tlp_tpl" className="flex flex-wrap items-center gap-2 text-xs sm:col-span-2">
            <span data-ev-id="ev_tlp_tpl_l" className="text-muted-foreground">Vorlagen:</span>
            {PLANNER_TEMPLATES.map((p) =>
          <button data-ev-id="ev_tlp_tpl_b" key={p.url} type="button" onClick={() => setForm({ ...form, kind: form.kind === 'bus' ? 'train' : form.kind, label: form.label || p.label, url: p.url })} className="min-h-9 rounded-md border border-border bg-white px-2.5 font-medium hover:bg-secondary">
                {p.label}
              </button>
          )}
          </div>
          <div data-ev-id="ev_tlp_submit_w" className="sm:col-span-2">
            <button data-ev-id="ev_tlp_submit" type="submit" disabled={busy} className={btnPrimary}>
              <Plus className="h-4 w-4" aria-hidden="true" /> {busy ? 'Wird gespeichert …' : 'Eintrag hinzufügen'}
            </button>
          </div>
        </form>
      }
    </section>);

}
