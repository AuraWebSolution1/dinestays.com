import { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2, CircleDashed, CreditCard, ExternalLink, Loader2, RefreshCw, ShieldCheck, Wallet } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/helpers';
import { ErrorNote } from '@/components/ui-bits';
import { btnPrimary, btnSecondary, cardCls } from '@/lib/ui';
import { callPayments, type OnlineProvider, type PaymentAccountStatus } from '@/lib/payments';

const PROVIDERS: {id: OnlineProvider;name: string;text: string;icon: typeof CreditCard;}[] = [
{ id: 'stripe', name: 'Stripe', text: 'Kreditkarte, Apple Pay, Google Pay', icon: CreditCard },
{ id: 'paypal', name: 'PayPal', text: 'Zahlung über das PayPal-Konto des Gastes', icon: Wallet },
{ id: 'mollie', name: 'Mollie', text: 'Kreditkarte, iDEAL, Bancontact u. a.', icon: ShieldCheck }];


/** Lets the hotel connect its own Stripe / PayPal / Mollie account (automatic split, platform commission). */
export function OnlinePayments({ property, onChanged }: {property: Tables<'properties'>;onChanged: (providers: string[]) => void;}) {
  const [status, setStatus] = useState<PaymentAccountStatus | null>(null);
  const [busy, setBusy] = useState<string | null>('load');
  const [error, setError] = useState<string | null>(null);
  const handled = useRef(false);
  const returnUrl = `${window.location.origin}/unternehmen`;

  const apply = useCallback(
    (s: PaymentAccountStatus | undefined) => {
      if (!s) return;
      setStatus(s);
      onChanged((['stripe', 'paypal', 'mollie'] as const).filter((p) => s.account[p].ready));
    },
    [onChanged]
  );

  useEffect(() => {
    if (handled.current) return;
    handled.current = true;
    const q = new URLSearchParams(window.location.search);
    const code = q.get('code');
    const state = q.get('state') ?? '';
    const back = q.get('zahlung_verbunden');
    const clean = () => window.history.replaceState(null, '', window.location.pathname);
    (async () => {
      let res;
      if (code && state === `mollie:${property.id}`) {
        res = await callPayments<PaymentAccountStatus>({ action: 'mollie_callback', property_id: property.id, code, return_url: returnUrl });
        clean();
      } else if (back) {
        res = await callPayments<PaymentAccountStatus>({ action: 'refresh', property_id: property.id });
        clean();
      } else {
        res = await callPayments<PaymentAccountStatus>({ action: 'status', property_id: property.id });
      }
      setBusy(null);
      if (res.error) setError(res.error);
      apply(res.data);
    })();
  }, [property.id, returnUrl, apply]);

  async function connect(provider: OnlineProvider) {
    setBusy(provider);
    setError(null);
    const res = await callPayments<{url: string;}>({ action: 'connect', property_id: property.id, provider, return_url: returnUrl });
    if (res.data?.url) {
      window.location.href = res.data.url;
      return;
    }
    setBusy(null);
    setError(res.error ?? 'Verbindung konnte nicht gestartet werden.');
  }

  async function refresh() {
    setBusy('refresh');
    setError(null);
    const res = await callPayments<PaymentAccountStatus>({ action: 'refresh', property_id: property.id });
    setBusy(null);
    if (res.error) setError(res.error);
    apply(res.data);
  }

  const commission = status?.account.commission_percent ?? 10;

  return (
    <section data-ev-id="ev_679db6b3cc" className={`${cardCls} flex flex-col gap-5 p-6`}>
			<div data-ev-id="ev_56b7b2ba8b" className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
				<div data-ev-id="ev_b74ed80269">
					<h2 data-ev-id="ev_3389d45b68" className="flex items-center gap-2 font-heading text-lg font-semibold">
						<ShieldCheck className="h-5 w-5 text-primary" aria-hidden="true" /> Online-Zahlung
					</h2>
					<p data-ev-id="ev_1cf567462d" className="mt-1 max-w-2xl text-sm text-muted-foreground text-pretty">
						Verbinden Sie Ihr eigenes Konto. Gäste bezahlen direkt bei der Buchung, das Geld geht auf Ihr Konto. Die Plattform-Provision von {commission.toLocaleString('de-DE')} % wird automatisch einbehalten.
						Nach Zahlungseingang wird die Buchung bestätigt und der Gast erhält Rechnung, Widerrufsbelehrung und Hotelrichtlinie als PDF.
					</p>
				</div>
				<button data-ev-id="ev_3b18e0cc6f" type="button" onClick={refresh} disabled={!!busy} className={`${btnSecondary} shrink-0`}>
					<RefreshCw className={`h-4 w-4 ${busy === 'refresh' ? 'animate-spin' : ''}`} aria-hidden="true" /> Status prüfen
				</button>
			</div>

			{busy === 'load' ?
      <p data-ev-id="ev_526da27646" className="flex items-center gap-2 text-sm text-muted-foreground">
					<Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Status wird geladen …
				</p> :

      <ul data-ev-id="ev_91c477b3bf" className="grid gap-3 md:grid-cols-3">
					{PROVIDERS.map((p) => {
          const st = status?.account[p.id];
          const available = status?.configured[p.id] ?? false;
          return (
            <li data-ev-id="ev_602d3b8bf6" key={p.id} className={`flex flex-col gap-3 rounded-lg border p-4 ${st?.ready ? 'border-emerald-300 bg-emerald-50/50' : 'border-border'}`}>
								<div data-ev-id="ev_0a238bc0f4" className="flex items-center gap-3">
									<span data-ev-id="ev_9352658d6c" className="grid h-10 w-10 shrink-0 place-items-center rounded-md bg-muted text-primary">
										<p.icon className="h-5 w-5" aria-hidden="true" />
									</span>
									<div data-ev-id="ev_00fb47ce01" className="min-w-0">
										<p data-ev-id="ev_5e6b219211" className="font-semibold">{p.name}</p>
										<p data-ev-id="ev_ababe67bca" className="text-xs text-muted-foreground">{p.text}</p>
									</div>
								</div>
								<p data-ev-id="ev_c13ec9a534" className={`flex items-center gap-1.5 text-sm font-medium ${st?.ready ? 'text-emerald-700' : 'text-muted-foreground'}`}>
									{st?.ready ? <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> : <CircleDashed className="h-4 w-4" aria-hidden="true" />}
									{st?.ready ? 'Aktiv – Gäste können online zahlen' : st?.connected ? 'Verbunden – Einrichtung noch nicht abgeschlossen' : available ? 'Nicht verbunden' : 'Wird von DineStays vorbereitet'}
								</p>
								{!st?.ready &&
              <button data-ev-id="ev_7ac4d01eaf" type="button" onClick={() => connect(p.id)} disabled={!!busy || !available} className={`${btnPrimary} mt-auto`}>
										{busy === p.id ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <ExternalLink className="h-4 w-4" aria-hidden="true" />}
										{st?.connected ? 'Einrichtung fortsetzen' : `Mit ${p.name} verbinden`}
									</button>
              }
							</li>);

        })}
				</ul>
      }
			<ErrorNote message={error} />
			<p data-ev-id="ev_86edfd628a" className="rounded-md bg-muted px-4 py-3 text-xs text-muted-foreground text-pretty">
				Rechnungssteller gegenüber dem Gast ist Ihr Haus. Pflegen Sie dazu Steuerdaten (Reiter „Steuerdaten & Freigabe“) sowie AGB, Reiserichtlinien und Widerrufsbelehrung (Reiter „AGB & Impressum“) – diese Texte werden in die PDFs übernommen.
			</p>
		</section>);

}