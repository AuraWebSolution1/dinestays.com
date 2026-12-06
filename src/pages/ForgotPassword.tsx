import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { useAuth } from '@/contexts/AuthContext';
import { AuthLayout } from '@/components/AuthLayout';
import { ErrorNote } from '@/components/ui-bits';
import { btnPrimary, inputCls, labelCls } from '@/lib/ui';
import { translateAuthError } from '@/lib/auth-helpers';
import { useDocumentTitle } from '@/hooks/use-document-title';

export default function ForgotPassword() {
  useDocumentTitle('Passwort vergessen – DineStays');
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const { resetPassword } = useAuth();

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const res = await resetPassword(email.trim());
    setBusy(false);
    if (res.success) setSent(true);else
    setError(translateAuthError(res.error));
  }

  return (
    <AuthLayout title="Passwort zurücksetzen" subtitle="Wir senden Ihnen einen Link zum Festlegen eines neuen Passworts.">
			{sent ?
      <div data-ev-id="ev_91e0c99038" className="rounded-lg border border-border bg-muted p-6 text-ink">
					Falls ein Konto für <strong data-ev-id="ev_5c68872553">{email}</strong> existiert, haben wir Ihnen einen Link gesendet.
					<Link data-ev-id="ev_cc5e38d977" to="/login" className="mt-4 block font-semibold text-primary hover:underline">
						Zurück zur Anmeldung
					</Link>
				</div> :

      <form data-ev-id="ev_9ea7b76df3" onSubmit={submit} className="flex flex-col gap-5">
					<ErrorNote message={error} />
					<label data-ev-id="ev_43ca1ab680" className={labelCls}>
						E-Mail-Adresse
						<input data-ev-id="ev_3405efe483" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} />
					</label>
					<button data-ev-id="ev_ce3848f44d" type="submit" disabled={busy} className={`${btnPrimary} w-full`}>
						{busy ? 'Wird gesendet …' : 'Link anfordern'}
					</button>
					<Link data-ev-id="ev_53c3e8ef3b" to="/login" className="text-center text-sm font-semibold text-primary hover:underline">
						Zurück zur Anmeldung
					</Link>
				</form>
      }
		</AuthLayout>);

}