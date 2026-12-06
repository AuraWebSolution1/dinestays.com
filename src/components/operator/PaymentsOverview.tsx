import { useCallback, useEffect, useState } from 'react';
import { Coins, Save } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/helpers';
import { supabase } from '@/integrations/supabase/client';
import { ErrorNote, Spinner } from '@/components/ui-bits';
import { btnGhost, cardCls, inputCls } from '@/lib/ui';
import { formatEuro } from '@/lib/format';
import type { OperatorPanelProps } from '@/components/operator/types';

const STATUS: Record<string, string> = { open: 'Offen', paid: 'Bezahlt', failed: 'Fehlgeschlagen', cancelled: 'Abgebrochen', refunded: 'Erstattet' };
const PROVIDER: Record<string, string> = { stripe: 'Stripe', paypal: 'PayPal', mollie: 'Mollie' };

/** Online payments of all hotels with the platform commission, plus commission rate per hotel. */
export function PaymentsOverview({ properties, readOnly }: OperatorPanelProps) {
  const [payments, setPayments] = useState<Tables<'payments'>[]>([]);
  const [accounts, setAccounts] = useState<Tables<'payment_accounts'>[]>([]);
  const [rates, setRates] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!supabase) return;
    const [p, a] = await Promise.all([
    supabase.from('payments').select('*').order('created_at', { ascending: false }).limit(300),
    supabase.from('payment_accounts').select('*')]
    );
    setPayments(p.data ?? []);
    setAccounts(a.data ?? []);
    setRates(Object.fromEntries((a.data ?? []).map((x) => [x.property_id, String(x.commission_percent)])));
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function saveRate(propertyId: string) {
    if (!supabase) return;
    const v = Number(String(rates[propertyId]).replace(',', '.'));
    if (!Number.isFinite(v) || v < 0 || v > 50) return setError('Die Provision muss zwischen 0 und 50 % liegen.');
    setError(null);
    const { error: err } = await supabase.from('payment_accounts').update({ commission_percent: v }).eq('property_id', propertyId);
    if (err) return setError(err.message);
    load();
  }

  const name = (id: string) => properties.find((p) => p.id === id)?.name ?? 'Unbekannt';
  const paid = payments.filter((p) => p.status === 'paid');
  const volume = paid.reduce((s, p) => s + Number(p.amount), 0);
  const fees = paid.reduce((s, p) => s + Number(p.platform_fee), 0);

  if (loading) return <Spinner />;

  return (
    <div data-ev-id="ev_a8938afa7b" className="flex flex-col gap-6">
			<section data-ev-id="ev_64d40f2165" className="grid gap-4 sm:grid-cols-3">
				{[
        { label: 'Bezahlte Buchungen', value: String(paid.length) },
        { label: 'Zahlungsvolumen', value: formatEuro(volume) },
        { label: 'Provision DineStays', value: formatEuro(fees) }].
        map((k) =>
        <div data-ev-id="ev_620336930e" key={k.label} className={`${cardCls} p-5`}>
						<p data-ev-id="ev_595cc97f83" className="text-sm text-muted-foreground">{k.label}</p>
						<p data-ev-id="ev_0143622bd1" className="mt-1 font-heading text-2xl font-bold">{k.value}</p>
					</div>
        )}
			</section>

			<section data-ev-id="ev_8ae41c6802" className={`${cardCls} flex flex-col gap-4 p-6`}>
				<h2 data-ev-id="ev_db12448056" className="flex items-center gap-2 font-heading text-lg font-semibold">
					<Coins className="h-5 w-5 text-primary" aria-hidden="true" /> Verbundene Zahlungskonten & Provision
				</h2>
				<ErrorNote message={error} />
				{accounts.length === 0 ?
        <p data-ev-id="ev_549becd6a0" className="text-sm text-muted-foreground">Noch kein Hotel hat ein Zahlungskonto verbunden.</p> :

        <div data-ev-id="ev_32a7ea1503" className="overflow-x-auto">
						<table data-ev-id="ev_5957f65a0d" className="w-full min-w-[36rem] text-left text-sm">
							<thead data-ev-id="ev_656c11dfac" className="text-muted-foreground">
								<tr data-ev-id="ev_d182d892e3">
									<th data-ev-id="ev_937182c9fb" className="py-2 font-medium">Hotel</th>
									<th data-ev-id="ev_787e62b917" className="py-2 font-medium">Aktiv</th>
									<th data-ev-id="ev_b014ab6491" className="py-2 font-medium">Provision %</th>
								</tr>
							</thead>
							<tbody data-ev-id="ev_5f5cc36d8d" className="divide-y divide-border">
								{accounts.map((a) =>
              <tr data-ev-id="ev_aa641030a2" key={a.property_id}>
										<td data-ev-id="ev_662317eb12" className="py-2 font-medium">{name(a.property_id)}</td>
										<td data-ev-id="ev_bfd5048915" className="py-2">{[a.stripe_ready && 'Stripe', a.paypal_ready && 'PayPal', a.mollie_ready && 'Mollie'].filter(Boolean).join(', ') || 'Einrichtung läuft'}</td>
										<td data-ev-id="ev_543c9581b9" className="py-2">
											{readOnly ? <span data-ev-id="ev_f666520f92">{a.commission_percent} %</span> :
                  <div data-ev-id="ev_6ca280a59c" className="flex items-center gap-1">
												<input data-ev-id="ev_d261a4c9c4"
                    inputMode="decimal"
                    aria-label={`Provision ${name(a.property_id)}`}
                    value={rates[a.property_id] ?? ''}
                    onChange={(e) => setRates((r) => ({ ...r, [a.property_id]: e.target.value }))}
                    className={`${inputCls} mt-0 w-24`} />
                    
												<button data-ev-id="ev_e18cab5fe9" type="button" onClick={() => saveRate(a.property_id)} className={btnGhost} aria-label="Provision speichern">
													<Save className="h-4 w-4" aria-hidden="true" />
												</button>
											</div>}
										</td>
									</tr>
              )}
							</tbody>
						</table>
					</div>
        }
			</section>

			<section data-ev-id="ev_4f2304407b" className={`${cardCls} flex flex-col gap-4 p-6`}>
				<h2 data-ev-id="ev_64f413835d" className="font-heading text-lg font-semibold">Zahlungen</h2>
				{payments.length === 0 ?
        <p data-ev-id="ev_b3cc2ae970" className="text-sm text-muted-foreground">Noch keine Online-Zahlungen.</p> :

        <div data-ev-id="ev_89828a60e6" className="overflow-x-auto">
						<table data-ev-id="ev_e83dada82f" className="w-full min-w-[40rem] text-left text-sm">
							<thead data-ev-id="ev_a2ce45a389" className="text-muted-foreground">
								<tr data-ev-id="ev_964dfb840b">
									<th data-ev-id="ev_00d9fbfb89" className="py-2 font-medium">Datum</th>
									<th data-ev-id="ev_9de70ccca7" className="py-2 font-medium">Hotel</th>
									<th data-ev-id="ev_5352293d7a" className="py-2 font-medium">Anbieter</th>
									<th data-ev-id="ev_c43f6e4fb9" className="py-2 font-medium">Status</th>
									<th data-ev-id="ev_6dab24671e" className="py-2 text-right font-medium">Betrag</th>
									<th data-ev-id="ev_ac3def7d0a" className="py-2 text-right font-medium">Provision</th>
								</tr>
							</thead>
							<tbody data-ev-id="ev_edf0bd59ac" className="divide-y divide-border">
								{payments.map((p) =>
              <tr data-ev-id="ev_cd19e437c9" key={p.id}>
										<td data-ev-id="ev_e5ed167247" className="py-2">{new Date(p.created_at).toLocaleDateString('de-DE')}</td>
										<td data-ev-id="ev_6b8c7abd84" className="py-2">{name(p.property_id)}</td>
										<td data-ev-id="ev_5ef718eb9c" className="py-2">{PROVIDER[p.provider] ?? p.provider}</td>
										<td data-ev-id="ev_adb3d531cd" className="py-2">{STATUS[p.status] ?? p.status}</td>
										<td data-ev-id="ev_92c99ae095" className="py-2 text-right">{formatEuro(Number(p.amount))}</td>
										<td data-ev-id="ev_371aac7e98" className="py-2 text-right font-medium">{formatEuro(Number(p.platform_fee))}</td>
									</tr>
              )}
							</tbody>
						</table>
					</div>
        }
			</section>
		</div>);

}