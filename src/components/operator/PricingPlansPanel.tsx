import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Save, Star, Trash2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import type { PricingTier } from '@/lib/pricing-tiers';
import { btnPrimary, btnSecondary, btnGhost, cardCls, inputCls, labelCls } from '@/lib/ui';
import { ErrorNote } from '@/components/ui-bits';

interface Draft {
  id: string | null;
  name: string;
  price: string;
  unit: string;
  audience: string;
  features: string;
  highlight: boolean;
  cta_label: string;
  active: boolean;
  sort_order: number;
}

const toDraft = (t: PricingTier): Draft => ({
  id: t.id,
  name: t.name,
  price: t.price,
  unit: t.unit,
  audience: t.audience,
  features: (t.features ?? []).join('\n'),
  highlight: t.highlight,
  cta_label: t.cta_label,
  active: t.active,
  sort_order: t.sort_order
});

/** Operator: edit the pricing plans shown on the landing page (#preise). */
export function PricingPlansPanel() {
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingIdx, setSavingIdx] = useState<number | null>(null);
  const [savedIdx, setSavedIdx] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    if (!supabase) return;
    const { data, error: e } = await supabase.from('platform_pricing_tiers').select('*').order('sort_order');
    if (e) setError(e.message);
    setDrafts((data ?? []).map(toDraft));
    setLoading(false);
  };

  useEffect(() => {
    void load();
  }, []);

  const update = (i: number, patch: Partial<Draft>) => {
    setSavedIdx(null);
    setDrafts((list) => list.map((d, idx) => idx === i ? { ...d, ...patch } : d));
  };

  const save = async (i: number) => {
    if (!supabase) return;
    const d = drafts[i];
    if (!d.name.trim() || !d.price.trim()) {
      setError('Name und Preis sind Pflichtfelder.');
      return;
    }
    setError(null);
    setSavingIdx(i);
    const row = {
      name: d.name.trim(),
      price: d.price.trim(),
      unit: d.unit.trim(),
      audience: d.audience.trim(),
      features: d.features.split('\n').map((f) => f.trim()).filter(Boolean),
      highlight: d.highlight,
      cta_label: d.cta_label.trim() || 'Demo anfragen',
      active: d.active,
      sort_order: d.sort_order
    };
    const res = d.id ?
    await supabase.from('platform_pricing_tiers').update(row).eq('id', d.id).select().single() :
    await supabase.from('platform_pricing_tiers').insert(row).select().single();
    setSavingIdx(null);
    if (res.error) {
      setError(res.error.message);
      return;
    }
    update(i, toDraft(res.data));
    setSavedIdx(i);
  };

  const remove = async (i: number) => {
    const d = drafts[i];
    if (!window.confirm(`Preisplan „${d.name || 'Neu'}“ wirklich löschen?`)) return;
    if (d.id && supabase) {
      const { error: e } = await supabase.from('platform_pricing_tiers').delete().eq('id', d.id);
      if (e) {
        setError(e.message);
        return;
      }
    }
    setDrafts((list) => list.filter((_, idx) => idx !== i));
  };

  const move = async (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= drafts.length || !supabase) return;
    const list = [...drafts];
    [list[i], list[j]] = [list[j], list[i]];
    const renumbered = list.map((d, idx) => ({ ...d, sort_order: idx + 1 }));
    setDrafts(renumbered);
    const db = supabase;
    const results = await Promise.all(
      renumbered.filter((d) => d.id).map((d) => db.from('platform_pricing_tiers').update({ sort_order: d.sort_order }).eq('id', d.id as string))
    );
    const failed = results.find((r) => r.error);
    if (failed?.error) setError(failed.error.message);
  };

  const add = () =>
  setDrafts((list) => [
  ...list,
  { id: null, name: '', price: '', unit: '/ Monat', audience: '', features: '', highlight: false, cta_label: 'Demo anfragen', active: true, sort_order: list.length + 1 }]
  );

  if (loading) return <p data-ev-id="ev_cc3ecc2306" className="text-sm text-muted-foreground">Preispläne werden geladen …</p>;

  return (
    <div data-ev-id="ev_bde688c1c0" className="flex flex-col gap-5">
			<div data-ev-id="ev_58f4e59260" className={`${cardCls} flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between`}>
				<div data-ev-id="ev_8d14446e8d">
					<h2 data-ev-id="ev_40f876d1ee" className="font-heading text-lg font-semibold">Preispläne der Landingpage</h2>
					<p data-ev-id="ev_93cfc5db6c" className="text-sm text-muted-foreground text-pretty">
						Preise, Zielgruppe und Leistungen ändern. Änderungen erscheinen nach dem Speichern sofort im Bereich „Preise“ der Startseite.
					</p>
				</div>
				<div data-ev-id="ev_3fee346b96" className="flex gap-2">
					<a data-ev-id="ev_526673111c" href="/#preise" target="_blank" rel="noopener" className={btnSecondary}>Vorschau</a>
					<button data-ev-id="ev_0e5ed1a5b5" type="button" onClick={add} className={btnPrimary}>
						<Plus className="h-4 w-4" aria-hidden="true" /> Plan hinzufügen
					</button>
				</div>
			</div>

			<ErrorNote message={error} />

			<div data-ev-id="ev_bc47d61bd4" className="grid gap-5 xl:grid-cols-2">
				{drafts.map((d, i) =>
        <form data-ev-id="ev_e12aeb4f4d"
        key={d.id ?? `new-${i}`}
        onSubmit={(e) => {
          e.preventDefault();
          void save(i);
        }}
        className={`${cardCls} flex flex-col gap-4 p-5 ${d.highlight ? 'ring-2 ring-primary/40' : ''} ${d.active ? '' : 'opacity-70'}`}>
          
						<div data-ev-id="ev_0516930a42" className="flex items-center justify-between gap-2">
							<p data-ev-id="ev_113ba92d8f" className="flex items-center gap-2 font-semibold">
								{d.highlight && <Star className="h-4 w-4 fill-primary text-primary" aria-hidden="true" />}
								{d.name || 'Neuer Plan'}
								{!d.active && <span data-ev-id="ev_7f3eba2690" className="rounded bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">ausgeblendet</span>}
							</p>
							<div data-ev-id="ev_529430c809" className="flex items-center">
								<button data-ev-id="ev_7df67dcce5" type="button" onClick={() => void move(i, -1)} disabled={i === 0} className={btnGhost} aria-label="Nach vorne">
									<ArrowUp className="h-4 w-4" aria-hidden="true" />
								</button>
								<button data-ev-id="ev_4cc847a7fc" type="button" onClick={() => void move(i, 1)} disabled={i === drafts.length - 1} className={btnGhost} aria-label="Nach hinten">
									<ArrowDown className="h-4 w-4" aria-hidden="true" />
								</button>
								<button data-ev-id="ev_cd1392488e" type="button" onClick={() => void remove(i)} className={`${btnGhost} text-red-600`} aria-label="Plan löschen">
									<Trash2 className="h-4 w-4" aria-hidden="true" />
								</button>
							</div>
						</div>

						<div data-ev-id="ev_a18a51547f" className="grid gap-4 sm:grid-cols-3">
							<label data-ev-id="ev_7b138a4e46" className={labelCls}>
								Name
								<input data-ev-id="ev_ab8dd99b0d" className={inputCls} value={d.name} onChange={(e) => update(i, { name: e.target.value })} required />
							</label>
							<label data-ev-id="ev_71190a1136" className={labelCls}>
								Preis
								<input data-ev-id="ev_f177358c1d" className={inputCls} value={d.price} onChange={(e) => update(i, { price: e.target.value })} placeholder="z. B. 149 €" required />
							</label>
							<label data-ev-id="ev_fbbf499384" className={labelCls}>
								Zeitraum
								<input data-ev-id="ev_dbbef2a0f9" className={inputCls} value={d.unit} onChange={(e) => update(i, { unit: e.target.value })} placeholder="/ Monat" />
							</label>
						</div>
						<label data-ev-id="ev_4ece8073d8" className={labelCls}>
							Für wen
							<input data-ev-id="ev_54158f21be" className={inputCls} value={d.audience} onChange={(e) => update(i, { audience: e.target.value })} />
						</label>
						<label data-ev-id="ev_b7b40ba8fc" className={labelCls}>
							Leistungen <span data-ev-id="ev_31e604fe3a" className="font-normal text-muted-foreground">(eine pro Zeile)</span>
							<textarea data-ev-id="ev_4266370889" className={`${inputCls} min-h-32`} value={d.features} onChange={(e) => update(i, { features: e.target.value })} />
						</label>
						<label data-ev-id="ev_88a611464f" className={labelCls}>
							Button-Text
							<input data-ev-id="ev_c43c73ccba" className={inputCls} value={d.cta_label} onChange={(e) => update(i, { cta_label: e.target.value })} />
						</label>
						<div data-ev-id="ev_f84a732e40" className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
							<label data-ev-id="ev_426628b23b" className="flex min-h-11 items-center gap-2">
								<input data-ev-id="ev_200ea267a1" type="checkbox" className="h-4 w-4 accent-primary" checked={d.highlight} onChange={(e) => update(i, { highlight: e.target.checked })} />
								Als Empfehlung hervorheben
							</label>
							<label data-ev-id="ev_c0fe0ac52a" className="flex min-h-11 items-center gap-2">
								<input data-ev-id="ev_9b2b20096f" type="checkbox" className="h-4 w-4 accent-primary" checked={d.active} onChange={(e) => update(i, { active: e.target.checked })} />
								Auf der Landingpage anzeigen
							</label>
						</div>
						<div data-ev-id="ev_d17c42fa02" className="flex items-center gap-3">
							<button data-ev-id="ev_249f93d072" type="submit" disabled={savingIdx === i} className={btnPrimary}>
								<Save className="h-4 w-4" aria-hidden="true" /> {savingIdx === i ? 'Speichert …' : 'Speichern'}
							</button>
							{savedIdx === i && <span data-ev-id="ev_99bf22850e" className="text-sm font-medium text-emerald-700">Gespeichert</span>}
						</div>
					</form>
        )}
			</div>
		</div>);

}