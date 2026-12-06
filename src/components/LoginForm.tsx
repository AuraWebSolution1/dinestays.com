import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { useAuth, type AccountRole } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { ErrorNote } from '@/components/ui-bits';
import { btnPrimary, inputCls, labelCls } from '@/lib/ui';
import { translateAuthError } from '@/lib/auth-helpers';

// eslint-disable-next-line react-refresh/only-export-components
export const LOGIN_PATH: Record<AccountRole, string> = { guest: '/login/gast', company: '/login/unternehmen' };

/** Login form for exactly one account type. Accounts of the other type are rejected and pointed to their login. */
export function LoginForm({ kind, redirect }: {kind: AccountRole;redirect: string | null;}) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [wrongType, setWrongType] = useState(false);
  const { signIn, signOut } = useAuth();
  const navigate = useNavigate();
  const other: AccountRole = kind === 'guest' ? 'company' : 'guest';
  const q = redirect ? `?redirect=${encodeURIComponent(redirect)}` : '';

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setWrongType(false);
    setBusy(true);
    const res = await signIn(email.trim(), password);
    if (!res.success) {
      setBusy(false);
      return setError(translateAuthError(res.error));
    }
    if (supabase) {
      const { data } = await supabase.auth.getUser();
      const uid = data.user?.id;
      if (uid) {
        const [r, o] = await Promise.all([
        supabase.from('user_roles').select('role').eq('user_id', uid).maybeSingle(),
        supabase.from('platform_operators').select('user_id').eq('user_id', uid).maybeSingle()]
        );
        const role = r.data?.role as AccountRole | undefined;
        if (role && role !== kind && !o.data) {
          await signOut();
          setBusy(false);
          setWrongType(true);
          return;
        }
      }
    }
    setBusy(false);
    navigate(redirect ?? (kind === 'guest' ? '/gast' : '/konto'), { replace: true });
  }

  return (
    <form data-ev-id="ev_d07fdc36be" onSubmit={submit} className="flex flex-col gap-5">
      <ErrorNote message={error} />
      {wrongType &&
      <div data-ev-id="ev_b1e5ae103e" role="alert" className="rounded-md border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {kind === 'guest' ? 'Dies ist ein Unternehmenskonto.' : 'Dies ist ein Gästekonto.'}{' '}
          <Link data-ev-id="ev_833a98fa75" to={`${LOGIN_PATH[other]}${q}`} className="font-semibold underline">
            {kind === 'guest' ? 'Zum Unternehmens-Login' : 'Zum Gäste-Login'}
          </Link>
        </div>
      }
      <label data-ev-id="ev_19fb72dd01" className={labelCls}>
        E-Mail-Adresse
        <input data-ev-id="ev_031cb608ef" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} />
      </label>
      <label data-ev-id="ev_8d662b3b33" className={labelCls}>
        <span data-ev-id="ev_e2716dd45b" className="flex items-center justify-between">
          Passwort
          <Link data-ev-id="ev_d569344c26" to="/passwort-vergessen" className="text-sm font-medium text-primary hover:underline">
            Passwort vergessen?
          </Link>
        </span>
        <input data-ev-id="ev_446d4b0d81" type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={inputCls} />
      </label>
      <button data-ev-id="ev_f7f588f016" type="submit" disabled={busy} className={`${btnPrimary} w-full`}>
        {busy ? 'Anmeldung läuft …' : kind === 'guest' ? 'Als Gast anmelden' : 'Als Unternehmen anmelden'}
      </button>
      <div data-ev-id="ev_0ed4cdcf75" className="flex flex-col gap-2 text-center text-sm text-muted-foreground">
        <p data-ev-id="ev_9d5acbc43e">
          {kind === 'guest' ? 'Noch kein Gästekonto?' : 'Noch kein Unternehmenskonto?'}{' '}
          <Link data-ev-id="ev_aae455e335" to={`/registrieren${q}`} className="font-semibold text-primary hover:underline">
            Jetzt registrieren
          </Link>
        </p>
        <p data-ev-id="ev_2c08be6fe0">
          {kind === 'guest' ? 'Sie sind Gastgeber?' : 'Sie möchten als Gast buchen?'}{' '}
          <Link data-ev-id="ev_5e95ee023a" to={`${LOGIN_PATH[other]}${q}`} className="font-semibold text-primary hover:underline">
            {kind === 'guest' ? 'Unternehmens-Login' : 'Gäste-Login'}
          </Link>
        </p>
      </div>
    </form>);

}