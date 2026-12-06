import { useState, type FormEvent } from 'react';
import { Loader2, Mail, ShieldCheck, ShieldOff } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { ErrorNote } from '@/components/ui-bits';
import { btnGhost, btnPrimary, btnSecondary, cardCls, inputCls, labelCls } from '@/lib/ui';

export function SecurityPanel() {
  const { user, mfaEnabled, sendPin, enableMfa, disableMfa } = useAuth();
  const [step, setStep] = useState<'idle' | 'code'>('idle');
  const [pin, setPin] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  async function startEnable() {
    setBusy(true);
    setError(null);
    setInfo(null);
    const res = await sendPin();
    setBusy(false);
    if (!res.success) return setError(res.error ?? 'Der Code konnte nicht gesendet werden.');
    setStep('code');
    setInfo(`Wir haben einen 6-stelligen Code an ${user?.email} gesendet.`);
  }

  async function confirm(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await enableMfa(pin);
    setBusy(false);
    if (!res.success) return setError(res.error ?? 'Der Code ist ungültig.');
    setStep('idle');
    setPin('');
    setInfo('Zwei-Faktor-Anmeldung ist jetzt aktiv.');
  }

  async function turnOff() {
    if (!window.confirm('Zwei-Faktor-Anmeldung wirklich ausschalten? Ihr Konto ist dann nur noch durch das Passwort geschützt.')) return;
    setBusy(true);
    setError(null);
    setInfo(null);
    const res = await disableMfa();
    setBusy(false);
    if (!res.success) return setError(res.error ?? 'Die Einstellung konnte nicht gespeichert werden.');
    setInfo('Zwei-Faktor-Anmeldung wurde ausgeschaltet.');
  }

  return (
    <section data-ev-id="ev_726d1ac3d6" className={`${cardCls} flex max-w-2xl flex-col gap-5 p-6`}>
			<div data-ev-id="ev_e21fabdf1c" className="flex items-start gap-4">
				<span data-ev-id="ev_94c02ee51f" className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-lg ${mfaEnabled ? 'bg-primary/10 text-primary' : 'bg-accent/10 text-accent'}`}>
					{mfaEnabled ? <ShieldCheck className="h-6 w-6" aria-hidden="true" /> : <ShieldOff className="h-6 w-6" aria-hidden="true" />}
				</span>
				<div data-ev-id="ev_5cb6fd1574">
					<h2 data-ev-id="ev_f6de0f3152" className="font-heading text-xl font-semibold">Zwei-Faktor-Anmeldung (2FA)</h2>
					<p data-ev-id="ev_f10409b650" className="mt-1 text-pretty text-muted-foreground">
						Nach dem Passwort wird bei jeder Anmeldung zusätzlich ein 6-stelliger Code an <strong data-ev-id="ev_8eead31870" className="text-ink">{user?.email}</strong> gesendet. So kommt niemand mit nur Ihrem Passwort in Ihr Konto.
					</p>
					<p data-ev-id="ev_11c39714db" className={`mt-3 text-sm font-semibold ${mfaEnabled ? 'text-primary' : 'text-accent'}`} role="status">
						Status: {mfaEnabled ? 'Aktiv' : 'Nicht aktiv'}
					</p>
				</div>
			</div>

			{info && <p data-ev-id="ev_4879c29740" role="status" className="rounded-md bg-secondary px-4 py-3 text-sm text-ink">{info}</p>}
			<ErrorNote message={error} />

			{step === 'code' ?
      <form data-ev-id="ev_ee2e915d8d" onSubmit={confirm} className="flex flex-col gap-3 sm:flex-row sm:items-end">
					<label data-ev-id="ev_8c46c8ef5e" className={`${labelCls} sm:w-56`}>
						Code aus der E-Mail
						<input data-ev-id="ev_a8ce827c83"
          value={pin}
          onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
          inputMode="numeric"
          autoComplete="one-time-code"
          required
          className={`${inputCls} text-center text-lg tracking-[0.4em]`} />
          
					</label>
					<button data-ev-id="ev_d2b325b3c3" type="submit" disabled={busy || pin.length !== 6} className={btnPrimary}>
						{busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />} Aktivieren
					</button>
					<button data-ev-id="ev_a2e7b39eae" type="button" onClick={startEnable} disabled={busy} className={btnGhost}>
						Neuen Code senden
					</button>
				</form> :
      mfaEnabled ?
      <div data-ev-id="ev_bfafff01a8">
					<button data-ev-id="ev_12ceb7bce4" type="button" onClick={turnOff} disabled={busy} className={btnSecondary}>
						{busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />} 2FA ausschalten
					</button>
				</div> :

      <div data-ev-id="ev_b33fa3f65c">
					<button data-ev-id="ev_b030a81815" type="button" onClick={startEnable} disabled={busy} className={btnPrimary}>
						{busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Mail className="h-4 w-4" aria-hidden="true" />} 2FA aktivieren
					</button>
				</div>
      }
		</section>);

}