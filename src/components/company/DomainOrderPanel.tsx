import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, Loader2, Search, ShoppingCart, XCircle } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/helpers';
import { supabase } from '@/integrations/supabase/client';
import { ErrorNote } from '@/components/ui-bits';
import { btnPrimary, btnSecondary, cardCls, inputCls, labelCls } from '@/lib/ui';
import { checkDomainForSale, formatCents, type SaleOffer } from '@/lib/hostinger';
import { ORDER_STATUS } from '@/components/operator/DomainSalesPanel';
import { Pill } from '@/components/operator/types';

type Order = Tables<'domain_orders'>;
const dateFmt = new Intl.DateTimeFormat('de-DE', { dateStyle: 'medium' });

/** Hotels search a new domain and order it from DineStays at a fixed yearly price (billed by invoice). */
export function DomainOrderPanel({ property }: {property: Tables<'properties'>;}) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SaleOffer[] | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [busy, setBusy] = useState(false);
  const [ordering, setOrdering] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase) return;
    supabase.from('domain_orders').select('*').eq('property_id', property.id).order('created_at', { ascending: false }).then(({ data }) => setOrders(data ?? []));
  }, [property.id]);

  async function search(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setInfo(null);
    const { data, error: err } = await checkDomainForSale(query);
    setBusy(false);
    if (err) return setError(err);
    setResults(data?.results ?? []);
  }

  async function order(o: SaleOffer) {
    if (!supabase || o.price_cents == null) return;
    const ok = window.confirm(
      `${o.domain} verbindlich bestellen?\n\nPreis: ${formatCents(o.price_cents, 'EUR')} pro Jahr, Abrechnung per Rechnung durch DineStays.\nDie Registrierung erfolgt nach Freigabe durch DineStays.`
    );
    if (!ok) return;
    setOrdering(o.domain);
    setError(null);
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) return;
    const { data, error: err } = await supabase.
    from('domain_orders').
    insert({ property_id: property.id, owner_id: auth.user.id, domain: o.domain, tld: o.domain.split('.').slice(1).join('.') }).
    select().
    single();
    setOrdering(null);
    if (err) return setError(err.message.includes('domain_orders_open_domain_idx') ? 'Für diese Domain liegt bereits eine Bestellung vor.' : err.message);
    setOrders((list) => [data, ...list]);
    setResults(null);
    setQuery('');
    setInfo(`Danke! Ihre Bestellung für ${o.domain} liegt DineStays zur Freigabe vor.`);
  }

  return (
    <section data-ev-id="ev_e0d9837e3d" className={`${cardCls} flex flex-col gap-4 p-6`} aria-labelledby="domain-order">
			<div data-ev-id="ev_e88735f8d8">
				<h2 data-ev-id="ev_52954123e9" id="domain-order" className="flex items-center gap-2 font-heading text-lg font-semibold">
					<ShoppingCart className="h-5 w-5 text-primary" aria-hidden="true" /> Neue Domain bei DineStays bestellen
				</h2>
				<p data-ev-id="ev_2286f04df3" className="mt-1 text-sm text-muted-foreground">
					Noch keine eigene Domain? Prüfen Sie Ihren Wunschnamen. DineStays registriert die Domain nach Freigabe, richtet sie ein und stellt Ihnen den Jahrespreis in Rechnung.
				</p>
			</div>
			<form data-ev-id="ev_b28dd2e1c9" onSubmit={search} className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
				<label data-ev-id="ev_a6dc3ddd43" className={labelCls}>
					Wunschname
					<input data-ev-id="ev_01de14d005" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="hotel-alpenglanz" spellCheck={false} autoComplete="off" className={inputCls} />
				</label>
				<button data-ev-id="ev_874b93e217" type="submit" disabled={busy || !query.trim()} className={btnSecondary}>
					{busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Search className="h-4 w-4" aria-hidden="true" />} Verfügbarkeit prüfen
				</button>
			</form>
			<ErrorNote message={error} />
			{info && <p data-ev-id="ev_82d9ecd40a" role="status" className="rounded-md bg-primary/5 px-4 py-3 text-sm font-medium text-primary">{info}</p>}

			{results && (
      results.length === 0 ?
      <p data-ev-id="ev_3533eeb841" className="text-sm text-muted-foreground">Derzeit werden keine Domain-Endungen angeboten.</p> :

      <ul data-ev-id="ev_e118390ade" className="flex flex-col divide-y divide-border rounded-md border border-border" aria-live="polite">
						{results.map((o) =>
        <li data-ev-id="ev_b34f3830be" key={o.domain} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
								<span data-ev-id="ev_70e4c73e11" className="flex min-w-0 items-center gap-2">
									{o.available ? <CheckCircle2 className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" /> : <XCircle className="h-5 w-5 shrink-0 text-ink/30" aria-hidden="true" />}
									<span data-ev-id="ev_f275c56fd4" className="font-medium break-all">{o.domain}</span>
								</span>
								{o.available ?
          <span data-ev-id="ev_7442893d3b" className="flex items-center gap-3">
										<span data-ev-id="ev_186c27b559" className="text-sm"><strong data-ev-id="ev_545e63db9b">{formatCents(o.price_cents, 'EUR')}</strong><span data-ev-id="ev_89c9b66cb5" className="text-muted-foreground"> / Jahr</span></span>
										<button data-ev-id="ev_8284de51f0" type="button" onClick={() => order(o)} disabled={ordering !== null} className={btnPrimary}>
											{ordering === o.domain && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />} Bestellen
										</button>
									</span> :

          <span data-ev-id="ev_c2c92258af" className="text-sm text-muted-foreground">Bereits vergeben</span>
          }
							</li>
        )}
					</ul>)
      }

			{orders.length > 0 &&
      <div data-ev-id="ev_13a0bd0784" className="flex flex-col gap-2 border-t border-border pt-4">
					<p data-ev-id="ev_94558b3c69" className="text-sm font-medium">Ihre Bestellungen</p>
					<ul data-ev-id="ev_dbf2359e28" className="flex flex-col gap-2">
						{orders.map((o) => {
            const st = ORDER_STATUS[o.status] ?? ORDER_STATUS.pending;
            return (
              <li data-ev-id="ev_6c7f29f432" key={o.id} className="flex flex-col gap-1 rounded-md border border-border px-3 py-2.5 text-sm">
									<span data-ev-id="ev_f96a1e1ccc" className="flex flex-wrap items-center justify-between gap-2">
										<span data-ev-id="ev_195f48c640" className="font-semibold break-all">{o.domain}</span>
										<Pill {...st} />
									</span>
									<span data-ev-id="ev_fcc4f54c94" className="text-muted-foreground">{formatCents(o.price_cents, 'EUR')} / Jahr · bestellt am {dateFmt.format(new Date(o.created_at))}</span>
									{o.note && o.status === 'rejected' && <span data-ev-id="ev_67cf2c82ea" className="text-ink/80">Hinweis: {o.note}</span>}
								</li>);

          })}
					</ul>
				</div>
      }
		</section>);

}