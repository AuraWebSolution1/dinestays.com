import { useEffect, useState, type FormEvent } from 'react';
import { Check, Loader2, Plus, ReceiptText, Trash2, X } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/helpers';
import { supabase } from '@/integrations/supabase/client';
import { ErrorNote, Spinner, Toggle } from '@/components/ui-bits';
import { btnGhost, btnPrimary, btnSecondary, cardCls, inputCls, labelCls } from '@/lib/ui';
import { formatCents, approveDomainOrder } from '@/lib/hostinger';
import { Pill, type OperatorPanelProps } from '@/components/operator/types';

type Price = Tables<'domain_prices'>;
type Order = Tables<'domain_orders'>;

// eslint-disable-next-line react-refresh/only-export-components
export const ORDER_STATUS: Record<string, {label: string;className: string;}> = {
  pending: { label: 'Wartet auf Freigabe', className: 'bg-amber-50 text-amber-900 ring-amber-300' },
  purchased: { label: 'Registriert', className: 'bg-primary/10 text-primary ring-primary/30' },
  rejected: { label: 'Abgelehnt', className: 'bg-muted text-muted-foreground ring-border' },
  failed: { label: 'Kauf fehlgeschlagen', className: 'bg-red-50 text-red-800 ring-red-200' }
};
const dateFmt = new Intl.DateTimeFormat('de-DE', { dateStyle: 'medium', timeStyle: 'short' });

function PriceList() {
  const [prices, setPrices] = useState<Price[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tld, setTld] = useState('');
  const [euro, setEuro] = useState('');

  useEffect(() => {
    if (!supabase) return;
    supabase.from('domain_prices').select('*').order('tld').then(({ data, error: err }) => {
      if (err) setError(err.message);
      setPrices(data ?? []);
      setLoading(false);
    });
  }, []);

  async function upsert(row: {tld: string;price_cents: number;active: boolean;}) {
    if (!supabase) return;
    setError(null);
    const { data, error: err } = await supabase.from('domain_prices').upsert(row).select().single();
    if (err) return setError(err.message);
    setPrices((list) => [...list.filter((p) => p.tld !== data.tld), data].sort((a, b) => a.tld.localeCompare(b.tld)));
  }

  async function add(e: FormEvent) {
    e.preventDefault();
    const t = tld.trim().toLowerCase().replace(/^\./, '');
    const cents = Math.round(parseFloat(euro.replace(',', '.')) * 100);
    if (!/^[a-z0-9]+(\.[a-z0-9]+)?$/.test(t)) return setError('Bitte eine gültige Endung eingeben, z. B. de');
    if (!Number.isFinite(cents) || cents < 0) return setError('Bitte einen gültigen Preis eingeben.');
    await upsert({ tld: t, price_cents: cents, active: true });
    setTld('');
    setEuro('');
  }

  async function remove(t: string) {
    if (!supabase || !window.confirm(`.${t} aus dem Angebot entfernen?`)) return;
    const { error: err } = await supabase.from('domain_prices').delete().eq('tld', t);
    if (err) return setError(err.message);
    setPrices((list) => list.filter((p) => p.tld !== t));
  }

  return (
    <section data-ev-id="ev_2ae1d99349" className={`${cardCls} flex flex-col gap-4 p-5`} aria-labelledby="domain-prices">
			<div data-ev-id="ev_d435369913">
				<h2 data-ev-id="ev_026ae17ddd" id="domain-prices" className="font-heading text-lg font-semibold">Jahrespreise je Endung</h2>
				<p data-ev-id="ev_309c4f6d18" className="mt-1 text-sm text-muted-foreground">Diese Preise sehen Hotels bei der Domainbestellung. Abgerechnet wird per Rechnung.</p>
			</div>
			<ErrorNote message={error} />
			{loading ?
      <Spinner /> :

      <ul data-ev-id="ev_7f5ec8215d" className="flex flex-col gap-2">
					{prices.map((p) =>
        <li data-ev-id="ev_081ab8a278" key={p.tld} className="grid grid-cols-[5rem_1fr_auto] items-center gap-3 rounded-md border border-border px-3 py-2">
							<span data-ev-id="ev_3f7e6288a6" className="font-semibold">.{p.tld}</span>
							<label data-ev-id="ev_f8a8fc2557" className="flex items-center gap-2 text-sm">
								<input data-ev-id="ev_e71fd4dcc8"
            type="number"
            min={0}
            step="0.01"
            defaultValue={(p.price_cents / 100).toFixed(2)}
            onBlur={(e) => {
              const c = Math.round(parseFloat(e.target.value) * 100);
              if (Number.isFinite(c) && c >= 0 && c !== p.price_cents) upsert({ tld: p.tld, price_cents: c, active: p.active });
            }}
            aria-label={`Jahrespreis .${p.tld} in Euro`}
            className="w-28 rounded-md border border-input px-2.5 py-1.5" />
              € / Jahr
							</label>
							<span data-ev-id="ev_7dffc324db" className="flex items-center gap-1">
								<button data-ev-id="ev_3cf7d4c90b" type="button" onClick={() => upsert({ tld: p.tld, price_cents: p.price_cents, active: !p.active })} className={btnGhost}>
									{p.active ? 'Aktiv' : 'Pausiert'}
								</button>
								<button data-ev-id="ev_bdb4fb0b4a" type="button" onClick={() => remove(p.tld)} className={btnGhost} aria-label={`.${p.tld} entfernen`}>
									<Trash2 className="h-4 w-4" aria-hidden="true" />
								</button>
							</span>
						</li>
        )}
				</ul>
      }
			<form data-ev-id="ev_f3a3a9671e" onSubmit={add} className="grid gap-3 sm:grid-cols-[8rem_10rem_auto] sm:items-end">
				<label data-ev-id="ev_b409d7e9ae" className={labelCls}>
					Endung
					<input data-ev-id="ev_63b334f183" value={tld} onChange={(e) => setTld(e.target.value)} placeholder="at" className={inputCls} />
				</label>
				<label data-ev-id="ev_3f4216c387" className={labelCls}>
					Preis (€ / Jahr)
					<input data-ev-id="ev_9e6dfc6681" value={euro} onChange={(e) => setEuro(e.target.value)} inputMode="decimal" placeholder="19,00" className={inputCls} />
				</label>
				<button data-ev-id="ev_51b1c13246" type="submit" className={btnSecondary}>
					<Plus className="h-4 w-4" aria-hidden="true" /> Hinzufügen
				</button>
			</form>
		</section>);

}

function OrderCard({ order, hotel, owner, onChange, onProperty }: {order: Order;hotel?: string;owner?: string | null;onChange: (o: Order) => void;onProperty: OperatorPanelProps['onUpdated'];}) {
  const [busy, setBusy] = useState<'approve' | 'reject' | 'invoice' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const st = ORDER_STATUS[order.status] ?? ORDER_STATUS.pending;

  async function approve() {
    if (!window.confirm(`${order.domain} jetzt kostenpflichtig bei Hostinger registrieren und ${hotel ?? 'dem Hotel'} zuordnen?`)) return;
    setBusy('approve');
    setError(null);
    const { data, error: err } = await approveDomainOrder(order.id);
    setBusy(null);
    if (err) {
      setError(err);
      onChange({ ...order, status: 'failed', note: err });
      return;
    }
    if (data?.pending) return setInfo(data.message ?? 'Zahlung wird verarbeitet.');
    if (data?.order) onChange(data.order);
    if (data?.property) onProperty(data.property);
    setInfo('Registriert. Bitte die Domain jetzt im Studio verbinden und unter „Domains“ DNS setzen.');
  }

  async function update(patch: Partial<Order>, kind: 'reject' | 'invoice') {
    if (!supabase) return;
    setBusy(kind);
    setError(null);
    const { data, error: err } = await supabase.from('domain_orders').update(patch).eq('id', order.id).select().single();
    setBusy(null);
    if (err) return setError(err.message);
    onChange(data);
  }

  function reject() {
    const note = window.prompt('Grund für die Ablehnung (sieht das Hotel):', '');
    if (note === null) return;
    update({ status: 'rejected', note: note.trim().slice(0, 600) || null, decided_at: new Date().toISOString() }, 'reject');
  }

  return (
    <li data-ev-id="ev_03b0233cce" className={`${cardCls} flex flex-col gap-3 p-5`}>
			<div data-ev-id="ev_5b0c4e0701" className="flex flex-wrap items-start justify-between gap-3">
				<div data-ev-id="ev_d298ddc414" className="min-w-0">
					<p data-ev-id="ev_fbe1d6a46d" className="font-heading text-lg font-semibold break-all">{order.domain}</p>
					<p data-ev-id="ev_adb59756de" className="text-sm text-muted-foreground">
						{hotel ?? 'Hotel'}{owner ? ` · ${owner}` : ''} · bestellt {dateFmt.format(new Date(order.created_at))}
					</p>
					<p data-ev-id="ev_6e092e7ee7" className="mt-1 text-sm">
						<strong data-ev-id="ev_15866bf741">{formatCents(order.price_cents, 'EUR')}</strong> / Jahr · Rechnung: {order.invoiced_at ? `gestellt am ${dateFmt.format(new Date(order.invoiced_at))}` : 'offen'}
					</p>
				</div>
				<Pill {...st} />
			</div>
			{order.note && <p data-ev-id="ev_cce64f94a4" className="rounded-md bg-muted px-4 py-2.5 text-sm text-ink/80">{order.note}</p>}
			<ErrorNote message={error} />
			{info && <p data-ev-id="ev_492766166a" role="status" className="text-sm font-medium text-primary">{info}</p>}
			<div data-ev-id="ev_253cff3fe2" className="flex flex-wrap gap-2">
				{(order.status === 'pending' || order.status === 'failed') &&
        <>
						<button data-ev-id="ev_4c4976cec0" type="button" onClick={approve} disabled={busy !== null} className={btnPrimary}>
							{busy === 'approve' ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Check className="h-4 w-4" aria-hidden="true" />}
							{order.status === 'failed' ? 'Kauf erneut versuchen' : 'Freigeben & kaufen'}
						</button>
						<button data-ev-id="ev_b6978ef623" type="button" onClick={reject} disabled={busy !== null} className={btnSecondary}>
							<X className="h-4 w-4" aria-hidden="true" /> Ablehnen
						</button>
					</>
        }
				{order.status === 'purchased' &&
        <button data-ev-id="ev_77afc65648" type="button" onClick={() => update({ invoiced_at: order.invoiced_at ? null : new Date().toISOString() }, 'invoice')} disabled={busy !== null} className={btnSecondary}>
						<ReceiptText className="h-4 w-4" aria-hidden="true" /> {order.invoiced_at ? 'Rechnung als offen markieren' : 'Als abgerechnet markieren'}
					</button>
        }
			</div>
		</li>);

}

export function DomainSalesPanel({ properties, owners, onUpdated }: OperatorPanelProps) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showDone, setShowDone] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    supabase.from('domain_orders').select('*').order('created_at', { ascending: false }).then(({ data, error: err }) => {
      if (err) setError(err.message);
      setOrders(data ?? []);
      setLoading(false);
    });
  }, []);

  const open = orders.filter((o) => o.status === 'pending' || o.status === 'failed');
  const done = orders.filter((o) => o.status === 'purchased' || o.status === 'rejected');
  const onChange = (o: Order) => setOrders((list) => list.map((x) => x.id === o.id ? o : x));
  const card = (o: Order) => {
    const p = properties.find((x) => x.id === o.property_id);
    return <OrderCard key={o.id} order={o} hotel={p?.name} owner={owners[o.owner_id]?.email} onChange={onChange} onProperty={onUpdated} />;
  };

  return (
    <div data-ev-id="ev_674e6ea8d1" className="grid gap-6 xl:grid-cols-[1fr_26rem]">
			<div data-ev-id="ev_8fddabb90b" className="flex min-w-0 flex-col gap-4">
				<h2 data-ev-id="ev_7f1794601b" className="font-heading text-lg font-semibold">Offene Bestellungen</h2>
				<ErrorNote message={error} />
				{loading ?
        <Spinner /> :
        open.length === 0 ?
        <p data-ev-id="ev_7d3b5acb78" className={`${cardCls} p-8 text-center text-muted-foreground`}>Keine offenen Domainbestellungen.</p> :

        <ul data-ev-id="ev_0eb33357f4" className="flex flex-col gap-3">{open.map(card)}</ul>
        }
				<Toggle checked={showDone} onChange={setShowDone} label="Erledigte Bestellungen anzeigen" description={`${done.length} registriert oder abgelehnt`} />
				{showDone && done.length > 0 && <ul data-ev-id="ev_d982b7590a" className="flex flex-col gap-3">{done.map(card)}</ul>}
			</div>
			<PriceList />
		</div>);

}