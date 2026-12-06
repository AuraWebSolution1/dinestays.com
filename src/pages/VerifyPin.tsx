import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { MailCheck, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { AuthLayout } from '@/components/AuthLayout';
import { ErrorNote, FullPageSpinner } from '@/components/ui-bits';
import { btnGhost, btnPrimary, labelCls } from '@/lib/ui';
import { safeRedirect } from '@/lib/auth-helpers';
import { useDocumentTitle } from '@/hooks/use-document-title';

const COOLDOWN = 60;

export default function VerifyPin() {
  useDocumentTitle('Anmeldung bestätigen – DineStays');
  const [params] = useSearchParams();
  const redirect = safeRedirect(params.get('redirect')) ?? '/konto';
  const { user, mfaVerified, loading, sendPin, verifyPin, signOut } = useAuth();
  const navigate = useNavigate();
  const [pin, setPin] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const sentOnce = useRef(false);

  useEffect(() => {
    if (loading) return;
    if (!user) navigate('/login', { replace: true });else
    if (mfaVerified) navigate(redirect, { replace: true });
  }, [loading, user, mfaVerified, redirect, navigate]);

  useEffect(() => {
    if (loading || !user || mfaVerified || sentOnce.current) return;
    sentOnce.current = true;
    requestPin();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, user, mfaVerified]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = window.setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => window.clearTimeout(t);
  }, [cooldown]);

  async function requestPin() {
    setError(null);
    setInfo(null);
    setCooldown(COOLDOWN);
    const res = await sendPin();
    if (res.success) setInfo(`Wir haben einen 6-stelligen Code an ${user?.email} gesendet.`);else
    setError(res.error ?? 'Der Code konnte nicht gesendet werden.');
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (pin.length !== 6) return setError('Bitte geben Sie den 6-stelligen Code ein.');
    setBusy(true);
    setError(null);
    const res = await verifyPin(pin);
    setBusy(false);
    if (!res.success) {
      setError(res.error ?? 'Der Code ist ungültig.');
      setPin('');
    }
  }

  async function cancel() {
    await signOut();
    navigate('/login', { replace: true });
  }

  if (loading || !user || mfaVerified) return <FullPageSpinner />;

  return (
    <AuthLayout title="Anmeldung bestätigen" subtitle="Zu Ihrer Sicherheit bestätigen Sie jede Anmeldung mit einem Code aus Ihrem E-Mail-Postfach.">
			<form data-ev-id="ev_77b36e39e2" onSubmit={submit} className="flex flex-col gap-5">
				{info &&
        <p data-ev-id="ev_f39e434023" role="status" className="flex items-start gap-2.5 rounded-md bg-secondary px-4 py-3 text-sm text-primary">
						<MailCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
						{info}
					</p>
        }
				<ErrorNote message={error} />
				<label data-ev-id="ev_4d7709c3ae" className={labelCls}>
					Sicherheitscode
					<input data-ev-id="ev_d5349fb888"
          value={pin}
          onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
          inputMode="numeric"
          autoComplete="one-time-code"
          autoFocus
          required
          placeholder="••••••"
          aria-describedby="pin-hint"
          className="mt-1.5 w-full rounded-md border border-input bg-white px-4 py-3 text-center font-heading text-3xl font-bold tracking-[0.5em] text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" />
          
				</label>
				<p data-ev-id="ev_07ffffcc9c" id="pin-hint" className="-mt-2 text-sm text-muted-foreground">
					Der Code ist 10 Minuten gültig. Nach 5 Fehlversuchen wird er gesperrt.
				</p>
				<button data-ev-id="ev_bba39615f3" type="submit" disabled={busy || pin.length !== 6} className={`${btnPrimary} w-full`}>
					<ShieldCheck className="h-4 w-4" aria-hidden="true" />
					{busy ? 'Wird geprüft …' : 'Bestätigen'}
				</button>
				<div data-ev-id="ev_593abdf102" className="flex flex-wrap items-center justify-between gap-2">
					<button data-ev-id="ev_82a59b51fc" type="button" onClick={requestPin} disabled={cooldown > 0} className={btnGhost}>
						{cooldown > 0 ? `Neuer Code in ${cooldown} s` : 'Code erneut senden'}
					</button>
					<button data-ev-id="ev_3f6975e85c" type="button" onClick={cancel} className={btnGhost}>
						Abbrechen & abmelden
					</button>
				</div>
			</form>
		</AuthLayout>);

}