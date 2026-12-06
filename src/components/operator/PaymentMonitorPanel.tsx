import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, CircleDashed, PlugZap } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/helpers';
import { supabase } from '@/integrations/supabase/client';
import { ErrorNote, Spinner } from '@/components/ui-bits';
import { cardCls } from '@/lib/ui';
import { formatEuro } from '@/lib/format';
import { Pill, type OperatorPanelProps } from '@/components/operator/types';

type Account = Tables<'payment_accounts'>;
type Payment = Pick<Tables<'payments'>, 'id' | 'property_id' | 'provider' | 'status' | 'amount' | 'created_at' | 'paid_at'>;

const PROVIDERS = [
{ id: 'stripe', label: 'Stripe', ready: (a: Account) => a.stripe_ready, ref: (a: Account) => a.stripe_account_id },
{ id: 'paypal', label: 'PayPal', ready: (a: Account) => a.paypal_ready, ref: (a: Account) => a.paypal_merchant_id },
{ id: 'mollie', label: 'Mollie', ready: (a: Account) => a.mollie_ready, ref: (a: Account) => a.mollie_organization_id }] as
const;

const dateFmt = new Intl.DateTimeFormat('de-DE', { dateStyle: 'short', timeStyle: 'short' });

/** Health of every hotel's payment connections: setup state per provider and failure rates (30 days). */
export function PaymentMonitorPanel({ properties }: OperatorPanelProps) {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase) return;
    const since = new Date(Date.now() - 30 * 86_400_000).toISOString();
    Promise.all([
    supabase.from('payment_accounts').select('*'),
    supabase.from('payments').select('id, property_id, provider, status, amount, created_at, paid_at').gte('created_at', since).order('created_at', { ascending: false }).limit(2000)]
    ).then(([a, p]) => {
      setError(a.error?.message ?? p.error?.message ?? null);
      setAccounts(a.data ?? []);
      setPayments(p.data ?? []);
      setLoading(false);
    });
  }, []);

  const hotels = properties.filter((p) => p.business_type !== 'restaurant' && p.business_type !== 'cafe');
  const stuckBefore = Date.now() - 24 * 3_600_000;

  const rows = useMemo(
    () =>
    hotels.map((h) => {
      const acc = accounts.find((a) => a.property_id === h.id) ?? null;
      const list = payments.filter((p) => p.property_id === h.id);
      const paid = list.filter((p) => p.status === 'paid');
      const failed = list.filter((p) => p.status === 'failed');
      const stuck = list.filter((p) => p.status === 'open' && new Date(p.created_at).getTime() < stuckBefore);
      const attempts = paid.length + failed.length;
      const failRate = attempts ? failed.length / attempts : 0;
      const readyCount = acc ? PROVIDERS.filter((pr) => pr.ready(acc)).length : 0;
      const pending = acc ? PROVIDERS.filter((pr) => pr.ref(acc) && !pr.ready(acc)).length : 0;
      const lastPaid = paid[0]?.paid_at ?? paid[0]?.created_at ?? null;
      let health: 'ok' | 'warn' | 'setup' | 'none' = 'ok';
      if (!acc || readyCount === 0 && pending === 0) health = 'none';else
      if (readyCount === 0) health = 'setup';else
      if (attempts >= 4 && failRate >= 0.25 || stuck.length >= 3) health = 'warn';
      return { h, acc, paid, failed, stuck, failRate, attempts, lastPaid, health, volume: paid.reduce((s, p) => s + Number(p.amount), 0) };
    }),
    [hotels, accounts, payments, stuckBefore]
  );

  if (loading) return <Spinner />;

  const order = { warn: 0, setup: 1, ok: 2, none: 3 };
  const sorted = [...rows].sort((a, b) => order[a.health] - order[b.health]);
  const failedAll = payments.filter((p) => p.status === 'failed').length;
  const attemptsAll = payments.filter((p) => p.status === 'failed' || p.status === 'paid').length;
  const problems = payments.filter((p) => p.status === 'failed' || p.status === 'open' && new Date(p.created_at).getTime() < stuckBefore).slice(0, 50);
  const name = (id: string) => properties.find((p) => p.id === id)?.name ?? 'Unbekannt';

  const HEALTH = {
    ok: { label: 'In Ordnung', className: 'bg-emerald-50 text-emerald-800 ring-emerald-300', icon: CheckCircle2 },
    warn: { label: 'Auffällig', className: 'bg-red-50 text-red-700 ring-red-300', icon: AlertTriangle },
    setup: { label: 'Einrichtung offen', className: 'bg-amber-50 text-amber-900 ring-amber-300', icon: CircleDashed },
    none: { label: 'Nicht verbunden', className: 'bg-muted text-muted-foreground ring-border', icon: PlugZap }
  };

  return (
    <div data-ev-id="ev_87393d345f" className="flex flex-col gap-6">
			<ErrorNote message={error} />
			<dl data-ev-id="ev_4fea48f003" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
				{[
        { label: 'Hotels mit aktiver Anbindung', value: `${rows.filter((r) => r.health === 'ok' || r.health === 'warn').length} / ${hotels.length}` },
        { label: 'Auffällige Anbindungen', value: String(rows.filter((r) => r.health === 'warn').length) },
        { label: 'Fehlgeschlagen (30 Tage)', value: `${failedAll}${attemptsAll ? ` · ${Math.round(failedAll / attemptsAll * 100)} %` : ''}` },
        { label: 'Hängende Zahlungen > 24 Std.', value: String(rows.reduce((s, r) => s + r.stuck.length, 0)) }].
        map((s) =>
        <div data-ev-id="ev_d42ce7405b" key={s.label} className={`${cardCls} p-5`}>
						<dt data-ev-id="ev_9d8d0e32fc" className="text-sm text-muted-foreground">{s.label}</dt>
						<dd data-ev-id="ev_82c1b915cb" className="mt-1 font-heading text-2xl font-bold tabular-nums">{s.value}</dd>
					</div>
        )}
			</dl>

			<section data-ev-id="ev_341dfcc5fe" className={`${cardCls} overflow-hidden`}>
				<div data-ev-id="ev_059071de71" className="border-b border-border p-5">
					<h2 data-ev-id="ev_64dd7e1495" className="font-heading text-lg font-semibold">Zahlungsanbindungen der Hotels</h2>
					<p data-ev-id="ev_d783bdc3b9" className="mt-1 text-sm text-muted-foreground">Auffällig: mindestens 25 % fehlgeschlagene Zahlungen (ab 4 Versuchen) oder 3+ Zahlungen, die seit über 24 Std. offen sind.</p>
				</div>
				<div data-ev-id="ev_1bc6391d2c" className="overflow-x-auto">
					<table data-ev-id="ev_15839c0420" className="w-full min-w-[60rem] text-left text-sm">
						<thead data-ev-id="ev_ead4c3010c" className="bg-muted text-xs text-muted-foreground">
							<tr data-ev-id="ev_7b13df1e7d">
								<th data-ev-id="ev_0bc7d3362b" scope="col" className="px-5 py-3 font-medium">Hotel</th>
								<th data-ev-id="ev_c4151b92f4" scope="col" className="px-5 py-3 font-medium">Status</th>
								{PROVIDERS.map((p) => <th data-ev-id="ev_a7eff6844c" key={p.id} scope="col" className="px-5 py-3 font-medium">{p.label}</th>)}
								<th data-ev-id="ev_95fe14b357" scope="col" className="px-5 py-3 text-right font-medium">Umsatz 30 T.</th>
								<th data-ev-id="ev_f4f100aeba" scope="col" className="px-5 py-3 text-right font-medium">Fehlerquote</th>
								<th data-ev-id="ev_66a1ae7419" scope="col" className="px-5 py-3 font-medium">Letzte Zahlung</th>
							</tr>
						</thead>
						<tbody data-ev-id="ev_8cf3e8058f" className="divide-y divide-border">
							{sorted.map((r) => {
                const hs = HEALTH[r.health];
                return (
                  <tr data-ev-id="ev_485faf7a1c" key={r.h.id} className="align-top">
										<td data-ev-id="ev_f85102361c" className="px-5 py-3 font-semibold">{r.h.name}{r.h.suspended && <span data-ev-id="ev_72e7584888" className="ml-2 text-xs font-medium text-red-700">gesperrt</span>}</td>
										<td data-ev-id="ev_fd1b3e1ced" className="px-5 py-3">
											<span data-ev-id="ev_bcaf53fc14" className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs font-semibold ring-1 ring-inset ${hs.className}`}>
												<hs.icon className="h-3.5 w-3.5" aria-hidden="true" /> {hs.label}
											</span>
										</td>
										{PROVIDERS.map((p) =>
                    <td data-ev-id="ev_3c2c218cf6" key={p.id} className="px-5 py-3">
												{r.acc && p.ready(r.acc) ?
                      <Pill label="Aktiv" className="bg-primary/10 text-primary ring-primary/30" /> :
                      r.acc && p.ref(r.acc) ?
                      <Pill label="Onboarding" className="bg-amber-50 text-amber-900 ring-amber-300" /> :

                      <span data-ev-id="ev_818ce87d71" className="text-muted-foreground">–</span>
                      }
												{r.acc && p.ref(r.acc) && <p data-ev-id="ev_557a62b17f" className="mt-1 max-w-[10rem] truncate text-xs text-muted-foreground" title={p.ref(r.acc) ?? ''}>{p.ref(r.acc)}</p>}
											</td>
                    )}
										<td data-ev-id="ev_01f4fb268a" className="px-5 py-3 text-right tabular-nums">{formatEuro(r.volume)}</td>
										<td data-ev-id="ev_48b0f80d77" className={`px-5 py-3 text-right tabular-nums ${r.health === 'warn' ? 'font-semibold text-red-700' : ''}`}>
											{r.attempts ? `${Math.round(r.failRate * 100)} % (${r.failed.length}/${r.attempts})` : '–'}
											{r.stuck.length > 0 && <p data-ev-id="ev_6ce2f6fa8a" className="text-xs font-normal text-amber-800">{r.stuck.length} hängend</p>}
										</td>
										<td data-ev-id="ev_bab3268cdc" className="px-5 py-3 whitespace-nowrap text-muted-foreground">{r.lastPaid ? dateFmt.format(new Date(r.lastPaid)) : '–'}</td>
									</tr>);

              })}
							{sorted.length === 0 &&
              <tr data-ev-id="ev_4717cd797d"><td data-ev-id="ev_12a3b037e6" colSpan={8} className="px-5 py-10 text-center text-muted-foreground">Noch keine Hotels angelegt.</td></tr>
              }
						</tbody>
					</table>
				</div>
			</section>

			<section data-ev-id="ev_78b098bb43" className={`${cardCls} flex flex-col gap-4 p-6`}>
				<h2 data-ev-id="ev_5adb479a53" className="font-heading text-lg font-semibold">Fehlgeschlagene & hängende Zahlungen</h2>
				{problems.length === 0 ?
        <p data-ev-id="ev_1aaf32630c" className="text-sm text-muted-foreground">In den letzten 30 Tagen keine Probleme.</p> :

        <div data-ev-id="ev_98ecb193af" className="overflow-x-auto">
						<table data-ev-id="ev_243f03a87c" className="w-full min-w-[36rem] text-left text-sm">
							<thead data-ev-id="ev_3522fd82ce" className="text-muted-foreground">
								<tr data-ev-id="ev_802395d3b5">
									<th data-ev-id="ev_967b8098a4" className="py-2 font-medium">Zeitpunkt</th>
									<th data-ev-id="ev_d52c05b9b5" className="py-2 font-medium">Hotel</th>
									<th data-ev-id="ev_a24a027eeb" className="py-2 font-medium">Anbieter</th>
									<th data-ev-id="ev_78a55ab9da" className="py-2 font-medium">Status</th>
									<th data-ev-id="ev_e8d344698f" className="py-2 text-right font-medium">Betrag</th>
								</tr>
							</thead>
							<tbody data-ev-id="ev_ae105c78cf" className="divide-y divide-border">
								{problems.map((p) =>
              <tr data-ev-id="ev_525341592f" key={p.id}>
										<td data-ev-id="ev_bff157bbb8" className="py-2 whitespace-nowrap">{dateFmt.format(new Date(p.created_at))}</td>
										<td data-ev-id="ev_b10f2fd768" className="py-2">{name(p.property_id)}</td>
										<td data-ev-id="ev_38222e31b5" className="py-2 capitalize">{p.provider}</td>
										<td data-ev-id="ev_c7ab12d47e" className="py-2">{p.status === 'failed' ? <span data-ev-id="ev_d851422f62" className="font-medium text-red-700">Fehlgeschlagen</span> : <span data-ev-id="ev_e54d8d6b65" className="font-medium text-amber-800">Offen seit &gt; 24 Std.</span>}</td>
										<td data-ev-id="ev_a2b7c0fd0c" className="py-2 text-right tabular-nums">{formatEuro(Number(p.amount))}</td>
									</tr>
              )}
							</tbody>
						</table>
					</div>
        }
			</section>
		</div>);

}