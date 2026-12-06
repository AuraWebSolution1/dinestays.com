import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Check, Search, Users } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/helpers';
import { supabase } from '@/integrations/supabase/client';
import { SaveBar } from '@/components/company/SaveBar';
import { ErrorNote, Spinner, Toggle } from '@/components/ui-bits';
import { LoyaltyCard } from '@/components/loyalty/LoyaltyCard';
import { cardCls, inputCls, labelCls } from '@/lib/ui';
import { formatDate } from '@/lib/format';
import { CARD_DESIGNS, cardBackground, visitsMissing, type CardDesign } from '@/lib/loyalty';
import { usePropertySave } from '@/hooks/use-property-save';

type Property = Tables<'properties'>;
type Member = Tables<'loyalty_members'>;

/** Company settings + member list for the digital member card. */
export function LoyaltyPanel({ property, onSaved }: {property: Property;onSaved: (p: Property) => void;}) {
  const { save, busy, error, setError, saved, setSaved } = usePropertySave(property, onSaved);
  const [enabled, setEnabled] = useState(property.loyalty_enabled);
  const [percent, setPercent] = useState(String(property.loyalty_discount_percent));
  const [minVisits, setMinVisits] = useState(String(property.loyalty_min_visits));
  const [design, setDesign] = useState<CardDesign>(property.loyalty_card_design as CardDesign);
  const [title, setTitle] = useState(property.loyalty_card_title ?? '');
  const [benefits, setBenefits] = useState(property.loyalty_benefits ?? '');
  const dirty = () => setSaved(false);
  const isRestaurant = property.business_type === 'restaurant' || property.business_type === 'cafe';

  async function submit(e: FormEvent) {
    e.preventDefault();
    const pct = Number(percent.replace(',', '.'));
    if (!Number.isFinite(pct) || pct < 0 || pct > 50) return setError('Der Rabatt muss zwischen 0 und 50 % liegen.');
    const mv = Math.round(Number(minVisits));
    if (!Number.isFinite(mv) || mv < 1 || mv > 50) return setError('Die Anzahl der Besuche muss zwischen 1 und 50 liegen.');
    await save({
      loyalty_enabled: enabled,
      loyalty_discount_percent: Math.round(pct * 10) / 10,
      loyalty_min_visits: mv,
      loyalty_card_design: design,
      loyalty_card_title: title.trim() || null,
      loyalty_benefits: benefits.trim() || null
    });
  }

  const previewPct = Number(percent.replace(',', '.')) || 0;
  const previewMin = Math.max(1, Math.round(Number(minVisits)) || 1);

  return (
    <div data-ev-id="ev_490d45f4b4" className="flex flex-col gap-8">
			<form data-ev-id="ev_c2957eda23" onSubmit={submit} className="grid gap-6 lg:grid-cols-[1fr_26rem] lg:items-start">
				<div data-ev-id="ev_79d254af8d" className={`${cardCls} flex flex-col gap-5 p-6`}>
					<div data-ev-id="ev_d32cb638e3">
						<h2 data-ev-id="ev_5268676c32" className="font-heading text-lg font-semibold">Mitgliedskarte mit Stammgast-Rabatt</h2>
						<p data-ev-id="ev_ed40967927" className="text-sm text-pretty text-muted-foreground">
							Gäste erhalten automatisch eine digitale Karte, sobald sie {isRestaurant ? 'ihre Reservierung abgeschlossen haben bzw. ausgecheckt sind' : 'ausgecheckt sind'}. Jeder weitere Besuch wird mitgezählt.
						</p>
					</div>
					<Toggle
            checked={enabled}
            onChange={(v) => {
              setEnabled(v);
              dirty();
            }}
            label="Kundenkarte aktivieren"
            description="Solange deaktiviert, werden keine Besuche gezählt und kein Rabatt gewährt." />
          
					<div data-ev-id="ev_9aa23c855d" className="grid gap-4 sm:grid-cols-2">
						<label data-ev-id="ev_2d722011e6" className={labelCls}>
							Stammgast-Rabatt (%)
							<input data-ev-id="ev_d44a6584ae" inputMode="decimal" value={percent} onChange={(e) => (setPercent(e.target.value), dirty())} className={inputCls} />
						</label>
						<label data-ev-id="ev_35b2446f1a" className={labelCls}>
							Rabatt aktiv ab Besuch Nr.
							<input data-ev-id="ev_7905fdba7a" type="number" min={1} max={50} value={minVisits} onChange={(e) => (setMinVisits(e.target.value), dirty())} className={inputCls} />
							<span data-ev-id="ev_c8a5820908" className="mt-1 block text-xs font-normal text-muted-foreground">1 = Rabatt ab dem zweiten Aufenthalt bzw. Besuch</span>
						</label>
						<label data-ev-id="ev_c3ad9ea427" className={`${labelCls} sm:col-span-2`}>
							Name der Karte (optional)
							<input data-ev-id="ev_502c03e177" value={title} maxLength={60} onChange={(e) => (setTitle(e.target.value), dirty())} placeholder="z. B. Stammgast-Karte" className={inputCls} />
						</label>
						<label data-ev-id="ev_af7ac6761a" className={`${labelCls} sm:col-span-2`}>
							Weitere Vorteile (optional)
							<textarea data-ev-id="ev_b4e44da525"
              rows={3}
              maxLength={500}
              value={benefits}
              onChange={(e) => (setBenefits(e.target.value), dirty())}
              placeholder="z. B. Late Check-out nach Verfügbarkeit, Begrüßungsgetränk"
              className={`${inputCls} resize-y`} />
              
						</label>
					</div>
					<fieldset data-ev-id="ev_ea0f3d790c" className="flex flex-col gap-2">
						<legend data-ev-id="ev_39ee66d6a3" className={labelCls}>Kartendesign</legend>
						<div data-ev-id="ev_f7d96ca8fb" className="mt-1.5 grid grid-cols-2 gap-2 sm:grid-cols-5">
							{CARD_DESIGNS.map((d) =>
              <button data-ev-id="ev_14e97762fe"
              key={d.id}
              type="button"
              aria-pressed={design === d.id}
              onClick={() => (setDesign(d.id), dirty())}
              className={`flex flex-col gap-1.5 rounded-lg border p-2 text-left text-xs font-medium transition ${design === d.id ? 'border-primary ring-2 ring-primary/20' : 'border-border hover:bg-muted'}`}>
									<span data-ev-id="ev_042f602889" className="relative block h-10 rounded-md" style={{ background: cardBackground(d.id, property.brand_color) }}>
										{design === d.id && <Check className="absolute right-1 top-1 h-4 w-4 text-white" aria-hidden="true" />}
									</span>
									{d.label}
								</button>
              )}
						</div>
					</fieldset>
					<p data-ev-id="ev_7440d65efe" className="rounded-md bg-muted px-3 py-2.5 text-sm text-muted-foreground">
						{isRestaurant ?
            'Gäste zeigen die Karte beim Bezahlen vor. Prüfen Sie die Kundennummer unten in der Mitgliederliste und ziehen Sie den Rabatt an der Kasse ab.' :
            'Bei Online-Buchungen wird der Rabatt automatisch vom Gesamtpreis abgezogen und auf der Rechnung ausgewiesen.'}
					</p>
					<SaveBar busy={busy} saved={saved} error={error} />
				</div>

				<div data-ev-id="ev_8d7edb1a5b" className="flex flex-col gap-3 lg:sticky lg:top-6">
					<p data-ev-id="ev_6a85078cec" className="text-sm font-medium text-muted-foreground">Vorschau</p>
					<LoyaltyCard
            propertyName={property.name}
            title={title}
            design={design}
            brandColor={property.brand_color}
            memberNumber="KK-1A2B3C4D"
            guestName="Maria Muster"
            visits={previewMin}
            minVisits={previewMin}
            percent={previewPct}
            showQr />
          
				</div>
			</form>

			<MemberList property={property} />
		</div>);

}

function MemberList({ property }: {property: Property;}) {
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState('');

  useEffect(() => {
    if (!supabase) return;
    supabase.
    from('loyalty_members').
    select('*').
    eq('property_id', property.id).
    order('visits', { ascending: false }).
    then(({ data, error: err }) => {
      if (err) setError(err.message);
      setMembers(data ?? []);
      setLoading(false);
    });
  }, [property.id]);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return members;
    return members.filter((m) => [m.member_number, m.guest_name, m.guest_email].some((v) => v?.toLowerCase().includes(s)));
  }, [members, q]);

  return (
    <section data-ev-id="ev_052adb19b6" className={`${cardCls} overflow-hidden`} aria-labelledby="members-title">
			<div data-ev-id="ev_696d502523" className="flex flex-col gap-3 border-b border-border px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
				<h2 data-ev-id="ev_e20d8001e6" id="members-title" className="flex items-center gap-2 font-heading text-lg font-semibold">
					<Users className="h-5 w-5 text-primary" aria-hidden="true" /> Mitglieder ({members.length})
				</h2>
				<label data-ev-id="ev_78cb2a2e04" className="relative sm:w-72">
					<span data-ev-id="ev_81560430bf" className="sr-only">Kundennummer, Name oder E-Mail suchen</span>
					<Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
					<input data-ev-id="ev_30bd2f3397" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Kundennummer prüfen …" className={`${inputCls} mt-0 pl-9`} />
				</label>
			</div>
			<ErrorNote message={error} />
			{loading ?
      <div data-ev-id="ev_43e7b6e7fb" className="flex justify-center p-10">
					<Spinner />
				</div> :
      filtered.length === 0 ?
      <p data-ev-id="ev_94b5c295c1" className="p-10 text-center text-muted-foreground">{members.length ? 'Kein Mitglied gefunden.' : 'Noch keine Mitglieder. Karten entstehen automatisch beim ersten Check-out.'}</p> :

      <ul data-ev-id="ev_20f03e93b8" className="divide-y divide-border">
					{filtered.map((m) => {
          const missing = visitsMissing(m.visits, property.loyalty_min_visits);
          return (
            <li data-ev-id="ev_f89de45b70" key={m.id} className="grid gap-2 px-6 py-4 sm:grid-cols-[10rem_1fr_auto] sm:items-center">
								<span data-ev-id="ev_cbf08dca27" className="font-heading font-bold tracking-wider">{m.member_number}</span>
								<div data-ev-id="ev_d5416355db" className="min-w-0">
									<p data-ev-id="ev_4f9981cc2c" className="truncate font-medium">{m.guest_name || 'Gast'}</p>
									<p data-ev-id="ev_d3e99b7dd3" className="truncate text-sm text-muted-foreground">
										{m.guest_email} · {m.visits} {m.visits === 1 ? 'Besuch' : 'Besuche'}
										{m.last_visit_at ? ` · zuletzt ${formatDate(m.last_visit_at.slice(0, 10))}` : ''}
									</p>
								</div>
								<span data-ev-id="ev_65ece98da2"
              className={`justify-self-start rounded px-2 py-0.5 text-xs font-semibold sm:justify-self-end ${missing === 0 && property.loyalty_enabled ? 'bg-emerald-50 text-emerald-800' : 'bg-muted text-muted-foreground'}`}>
									{missing === 0 ? `Rabatt −${Number(property.loyalty_discount_percent).toLocaleString('de-DE')} %` : `noch ${missing} ${missing === 1 ? 'Besuch' : 'Besuche'}`}
								</span>
							</li>);

        })}
				</ul>
      }
		</section>);

}