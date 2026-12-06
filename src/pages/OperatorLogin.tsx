import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { ShieldCheck } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { AuthLayout } from '@/components/AuthLayout';
import { LoginAreaTabs } from '@/components/LoginAreaTabs';
import { ErrorNote } from '@/components/ui-bits';
import { btnPrimary, inputCls, labelCls } from '@/lib/ui';
import { translateAuthError } from '@/lib/auth-helpers';
import { useDocumentTitle } from '@/hooks/use-document-title';

/** Separate login for the DineStays platform operator. Only accounts listed as operator get in. */
export default function OperatorLogin() {
  useDocumentTitle('Betreiber-Login – DineStays');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { signIn, signOut } = useAuth();
  const navigate = useNavigate();

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const res = await signIn(email.trim(), password);
    if (!res.success) {
      setBusy(false);
      return setError(translateAuthError(res.error));
    }
    if (supabase) {
      const { data } = await supabase.auth.getUser();
      const uid = data.user?.id;
      const [{ data: op }, { data: staff }] = uid ?
      await Promise.all([
      supabase.from('platform_operators').select('user_id').eq('user_id', uid).maybeSingle(),
      supabase.from('staff_roles').select('role').eq('user_id', uid).maybeSingle()]
      ) :
      [{ data: null }, { data: null }];
      if (!op && !staff) {
        await signOut();
        setBusy(false);
        return setError('Dieses Konto hat keinen Betreiberzugang.');
      }
    }
    setBusy(false);
    navigate('/betreiber', { replace: true });
  }

  return (
    <AuthLayout title="Betreiber-Login" subtitle="Zugang für den Plattformbetreiber DineStays.">
      <div data-ev-id="ev_e2368a7522" className="mb-6"><LoginAreaTabs active="operator" /></div>
      <form data-ev-id="ev_e3fc5f99c9" onSubmit={submit} className="flex flex-col gap-5">
        <div data-ev-id="ev_fa820cb587" className="flex items-center gap-2 rounded-md bg-muted px-4 py-3 text-sm text-ink/80">
          <ShieldCheck className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
          Nur für freigeschaltete Betreiber- und Mitarbeiter-Konten.
        </div>
        <ErrorNote message={error} />
        <label data-ev-id="ev_b6a6cc012d" className={labelCls}>
          E-Mail-Adresse
          <input data-ev-id="ev_59cd0a73e8" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} />
        </label>
        <label data-ev-id="ev_27d9264afd" className={labelCls}>
          <span data-ev-id="ev_4b943a64c4" className="flex items-center justify-between">
            Passwort
            <Link data-ev-id="ev_455eeb58d3" to="/passwort-vergessen" className="text-sm font-medium text-primary hover:underline">
              Passwort vergessen?
            </Link>
          </span>
          <input data-ev-id="ev_3a3a58b6a4" type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={inputCls} />
        </label>
        <button data-ev-id="ev_bbe5f96b79" type="submit" disabled={busy} className={`${btnPrimary} w-full`}>
          {busy ? 'Anmeldung läuft …' : 'Als Betreiber anmelden'}
        </button>
        <p data-ev-id="ev_10f971336e" className="text-center text-sm text-muted-foreground">
          <Link data-ev-id="ev_ea94dbd2bb" to="/login" className="font-semibold text-primary hover:underline">Zurück zur Login-Auswahl</Link>
        </p>
      </form>
    </AuthLayout>);

}