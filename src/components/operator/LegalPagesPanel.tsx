import { useEffect, useState, type FormEvent } from 'react';
import { ExternalLink, Loader2, Plus, Trash2 } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/helpers';
import { supabase } from '@/integrations/supabase/client';
import { ErrorNote, Spinner, Toggle } from '@/components/ui-bits';
import { btnGhost, btnPrimary, btnSecondary, cardCls, inputCls, labelCls } from '@/lib/ui';

type Page = Tables<'platform_pages'>;
const slugify = (s: string) =>
s.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);

function Editor({ page, onSaved, onDeleted }: {page: Page;onSaved: (p: Page) => void;onDeleted: (id: string) => void;}) {
  const [form, setForm] = useState({ title: page.title, slug: page.slug, content: page.content, published: page.published, show_in_footer: page.show_in_footer, sort_order: page.sort_order });
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (patch: Partial<typeof form>) => {
    setForm((f) => ({ ...f, ...patch }));
    setSaved(false);
  };

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    const slug = slugify(form.slug);
    if (!form.title.trim() || !slug) return setError('Titel und Adresse sind Pflicht.');
    setBusy(true);
    setError(null);
    const { data, error: err } = await supabase.from('platform_pages').update({ ...form, title: form.title.trim(), slug }).eq('id', page.id).select().single();
    setBusy(false);
    if (err) return setError(err.message.includes('slug') ? 'Diese Adresse wird bereits verwendet.' : err.message);
    onSaved(data);
    setSaved(true);
  }

  async function remove() {
    if (!supabase || !window.confirm(`Seite „${page.title}“ endgültig löschen?`)) return;
    const { error: err } = await supabase.from('platform_pages').delete().eq('id', page.id);
    if (err) return setError(err.message);
    onDeleted(page.id);
  }

  return (
    <form data-ev-id="ev_bbca36a8a4" onSubmit={save} className={`${cardCls} flex flex-col gap-4 p-5`}>
			<div data-ev-id="ev_c89f51c4e4" className="grid gap-4 sm:grid-cols-[1fr_14rem_6rem]">
				<label data-ev-id="ev_6cc638b0d3" className={labelCls}>
					Titel
					<input data-ev-id="ev_2b38fa7e49" value={form.title} onChange={(e) => set({ title: e.target.value })} maxLength={120} className={inputCls} />
				</label>
				<label data-ev-id="ev_b47e0c4d25" className={labelCls}>
					Adresse
					<span data-ev-id="ev_89467db23e" className="mt-1.5 flex items-center rounded-md border border-input bg-white pl-3 text-sm text-muted-foreground focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20">
						/seite/
						<input data-ev-id="ev_89b63ac448" value={form.slug} onChange={(e) => set({ slug: e.target.value })} onBlur={() => set({ slug: slugify(form.slug) })} className="w-full bg-transparent py-2.5 pr-3 text-ink focus:outline-none" />
					</span>
				</label>
				<label data-ev-id="ev_a567a5a485" className={labelCls}>
					Reihenfolge
					<input data-ev-id="ev_d0f6772616" type="number" value={form.sort_order} onChange={(e) => set({ sort_order: Number(e.target.value) || 0 })} className={inputCls} />
				</label>
			</div>
			<label data-ev-id="ev_24fe186916" className={labelCls}>
				Text
				<textarea data-ev-id="ev_a0e5013316" rows={14} value={form.content} onChange={(e) => set({ content: e.target.value })} maxLength={100000} className={`${inputCls} resize-y font-[inherit] leading-relaxed`} placeholder="Text der Seite. Absätze und Zeilenumbrüche werden übernommen." />
			</label>
			<div data-ev-id="ev_1a1da76b6f" className="grid gap-3 sm:grid-cols-2">
				<Toggle checked={form.published} onChange={(v) => set({ published: v })} label="Veröffentlicht" description="Seite ist für alle Besucher erreichbar." />
				<Toggle checked={form.show_in_footer} onChange={(v) => set({ show_in_footer: v })} label="Im Footer verlinken" description="Link unten auf der Hauptseite." />
			</div>
			<ErrorNote message={error} />
			<div data-ev-id="ev_47739cf69a" className="flex flex-wrap items-center gap-2">
				<button data-ev-id="ev_120adc42e4" type="submit" disabled={busy} className={btnPrimary}>
					{busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />} Speichern
				</button>
				{page.published &&
        <a data-ev-id="ev_2c5ece1a58" href={`/seite/${page.slug}`} target="_blank" rel="noopener" className={btnSecondary}>
						Ansehen <ExternalLink className="h-4 w-4" aria-hidden="true" />
					</a>
        }
				<button data-ev-id="ev_34305c84a2" type="button" onClick={remove} className={btnGhost}>
					<Trash2 className="h-4 w-4" aria-hidden="true" /> Löschen
				</button>
				{saved && <span data-ev-id="ev_b4128f3bb4" role="status" className="text-sm font-medium text-primary">Gespeichert</span>}
			</div>
		</form>);

}

export function LegalPagesPanel() {
  const [pages, setPages] = useState<Page[]>([]);
  const [active, setActive] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase) return;
    supabase.from('platform_pages').select('*').order('sort_order').then(({ data, error: err }) => {
      if (err) setError(err.message);
      setPages(data ?? []);
      setActive(data?.[0]?.id ?? null);
      setLoading(false);
    });
  }, []);

  async function add() {
    if (!supabase) return;
    const title = window.prompt('Titel der neuen Seite, z. B. Widerrufsbelehrung:');
    if (!title?.trim()) return;
    const { data, error: err } = await supabase.
    from('platform_pages').
    insert({ title: title.trim().slice(0, 120), slug: slugify(title) || `seite-${Date.now()}`, sort_order: pages.length + 1 }).
    select().
    single();
    if (err) return setError(err.message.includes('slug') ? 'Eine Seite mit dieser Adresse gibt es bereits.' : err.message);
    setPages((p) => [...p, data]);
    setActive(data.id);
  }

  if (loading) return <div data-ev-id="ev_9dad551907" className="flex justify-center py-16"><Spinner /></div>;
  const current = pages.find((p) => p.id === active);

  return (
    <div data-ev-id="ev_3d29169842" className="grid gap-6 lg:grid-cols-[16rem_1fr]">
			<aside data-ev-id="ev_56d379cae5" className="flex flex-col gap-2">
				<p data-ev-id="ev_55e396e04c" className="text-sm text-muted-foreground">Rechtsseiten der Hauptseite (Impressum, Datenschutz, AGB …). Hotels pflegen ihre eigenen Texte selbst.</p>
				<nav data-ev-id="ev_1c5ebf5eeb" aria-label="Rechtsseiten" className="flex flex-col gap-1">
					{pages.map((p) =>
          <button data-ev-id="ev_74a686d312"
          key={p.id}
          type="button"
          onClick={() => setActive(p.id)}
          aria-current={p.id === active ? 'page' : undefined}
          className={`flex items-center justify-between gap-2 rounded-md px-3 py-2 text-left text-sm font-medium transition ${p.id === active ? 'bg-primary/10 text-primary' : 'hover:bg-muted'}`}>
            
							<span data-ev-id="ev_b15410518e" className="truncate">{p.title}</span>
							<span data-ev-id="ev_81b2a27700" className={`text-xs ${p.published ? 'text-primary' : 'text-muted-foreground'}`}>{p.published ? 'Online' : 'Entwurf'}</span>
						</button>
          )}
				</nav>
				<button data-ev-id="ev_d7f326c8ff" type="button" onClick={add} className={btnSecondary}>
					<Plus className="h-4 w-4" aria-hidden="true" /> Neue Seite
				</button>
				<ErrorNote message={error} />
			</aside>
			{current ?
      <Editor
        key={current.id}
        page={current}
        onSaved={(p) => setPages((list) => list.map((x) => x.id === p.id ? p : x))}
        onDeleted={(id) => {
          const rest = pages.filter((x) => x.id !== id);
          setPages(rest);
          setActive(rest[0]?.id ?? null);
        }} /> :


      <p data-ev-id="ev_ad4218f7d3" className={`${cardCls} p-10 text-center text-muted-foreground`}>Noch keine Seiten angelegt.</p>
      }
		</div>);

}