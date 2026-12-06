import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { supabase } from '@/integrations/supabase/client';
import { AuthLayout } from '@/components/AuthLayout';
import { ErrorNote, Spinner } from '@/components/ui-bits';
import { btnPrimary, inputCls, labelCls } from '@/lib/ui';
import { translateAuthError } from '@/lib/auth-helpers';
import { useDocumentTitle } from '@/hooks/use-document-title';

export default function ResetPassword() {
  useDocumentTitle('Neues Passwort – DineStays');
  const [state, setState] = useState<'checking' | 'ready' | 'invalid' | 'done'>('checking');
  const [linkError, setLinkError] = useState<string | null>(null);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const params = new URLSearchParams(window.location.hash.slice(1));
    const errorCode = params.get('error_code');
    if (errorCode) {
      setLinkError(
        errorCode === 'otp_expired' ?
        'Dieser Link ist abgelaufen. Bitte fordern Sie einen neuen an.' :
        params.get('error_description')?.replace(/\+/g, ' ') ?? 'Ungültiger Link.'
      );
      setState('invalid');
      return;
    }
    if (params.get('access_token') && params.get('type') === 'recovery') {
      setState('ready');
      return;
    }
    if (!supabase) return;
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) setState('ready');else
      {
        setLinkError('Der Link konnte nicht überprüft werden. Möglicherweise ist er abgelaufen.');
        setState('invalid');
      }
    });
  }, []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (password !== confirm) return setError('Die Passwörter stimmen nicht überein.');
    if (password.length < 6) return setError('Das Passwort muss mindestens 6 Zeichen lang sein.');
    if (!supabase) return setError('Die Datenbank ist nicht verbunden.');
    setBusy(true);
    const { error: updErr } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (updErr) return setError(translateAuthError(updErr.message));
    setState('done');
    await supabase.auth.signOut();
    setTimeout(() => navigate('/login', { replace: true }), 2000);
  }

  return (
    <AuthLayout title="Neues Passwort festlegen">
			{state === 'checking' && <Spinner />}
			{state === 'invalid' &&
      <div data-ev-id="ev_ae0b20e50c" className="flex flex-col gap-4">
					<ErrorNote message={linkError} />
					<Link data-ev-id="ev_fe99a7ba62" to="/passwort-vergessen" className="font-semibold text-primary hover:underline">
						Neuen Link anfordern
					</Link>
				</div>
      }
			{state === 'done' && <p data-ev-id="ev_be487691f2" className="rounded-lg bg-emerald-50 p-4 text-emerald-800">Passwort geändert. Sie werden zur Anmeldung weitergeleitet …</p>}
			{state === 'ready' &&
      <form data-ev-id="ev_76405bed23" onSubmit={submit} className="flex flex-col gap-5">
					<ErrorNote message={error} />
					<label data-ev-id="ev_01c222ade9" className={labelCls}>
						Neues Passwort
						<input data-ev-id="ev_af697c2b35" type="password" required minLength={6} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className={inputCls} />
					</label>
					<label data-ev-id="ev_49efd1de72" className={labelCls}>
						Passwort wiederholen
						<input data-ev-id="ev_4ed3499ac5" type="password" required minLength={6} autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} className={inputCls} />
					</label>
					<button data-ev-id="ev_bd17a65e5a" type="submit" disabled={busy} className={`${btnPrimary} w-full`}>
						{busy ? 'Wird gespeichert …' : 'Passwort speichern'}
					</button>
				</form>
      }
		</AuthLayout>);

}