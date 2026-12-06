import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { BedDouble, Coffee, Home, MailCheck, UserRound, UtensilsCrossed } from 'lucide-react';
import { useAuth, type BusinessType } from '@/contexts/AuthContext';
import { AuthLayout } from '@/components/AuthLayout';
import { ErrorNote } from '@/components/ui-bits';
import { btnPrimary, inputCls, labelCls } from '@/lib/ui';
import { safeRedirect, translateAuthError } from '@/lib/auth-helpers';
import { useDocumentTitle } from '@/hooks/use-document-title';

type SignupType = 'guest' | BusinessType;
const types: {id: SignupType;label: string;text: string;icon: typeof UserRound;}[] = [
{ id: 'guest', label: 'Gast', text: 'Unterkünfte buchen, Tische reservieren', icon: UserRound },
{ id: 'hotel', label: 'Hotel / Pension', text: 'Zimmer & Online-Buchung verwalten', icon: BedDouble },
{ id: 'restaurant', label: 'Gasthaus / Wirtschaft', text: 'Tischreservierungen verwalten', icon: UtensilsCrossed },
{ id: 'cafe', label: 'Café', text: 'Tischreservierungen verwalten', icon: Coffee },
{ id: 'apartment', label: 'Ferienwohnung', text: 'Wohnungen & Online-Buchung verwalten', icon: Home }];

const submitLabel: Record<SignupType, string> = {
  guest: 'Gästekonto erstellen',
  hotel: 'Hotelkonto erstellen',
  restaurant: 'Gasthauskonto erstellen',
  cafe: 'Cafékonto erstellen',
  apartment: 'Ferienwohnungskonto erstellen'
};


export default function Signup() {
  useDocumentTitle('Registrieren – DineStays');
  const [params] = useSearchParams();
  const redirect = safeRedirect(params.get('redirect'));
  const typParam = params.get('typ');
  const [signupType, setSignupType] = useState<SignupType>(
    typParam === 'gasthaus' ? 'restaurant' : typParam === 'cafe' ? 'cafe' : typParam === 'ferienwohnung' ? 'apartment' : typParam === 'unternehmen' || typParam === 'hotel' ? 'hotel' : 'guest'
  );
  const accountType = signupType === 'guest' ? 'guest' : 'company';
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmSent, setConfirmSent] = useState(false);
  const { signUp } = useAuth();
  const navigate = useNavigate();

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < 6) {
      setError('Das Passwort muss mindestens 6 Zeichen lang sein.');
      return;
    }
    setBusy(true);
    const res = await signUp(email.trim(), password, fullName.trim(), accountType, signupType === 'guest' ? undefined : signupType);
    setBusy(false);
    if (!res.success) setError(translateAuthError(res.error));else
    if (res.needsEmailConfirmation) setConfirmSent(true);else
    navigate(redirect ?? (accountType === 'company' ? '/unternehmen' : '/gast'), { replace: true });
  }

  if (confirmSent) {
    return (
      <AuthLayout title="Fast geschafft">
				<div data-ev-id="ev_168f244688" className="flex flex-col items-start gap-4 rounded-lg border border-border bg-muted p-6">
					<MailCheck className="h-8 w-8 text-primary" aria-hidden="true" />
					<p data-ev-id="ev_55c6781596" className="text-ink">
						Wir haben Ihnen eine E-Mail an <strong data-ev-id="ev_29e4d2e624">{email}</strong> gesendet. Bitte bestätigen Sie den Link, um Ihr Konto zu aktivieren.
					</p>
					<Link data-ev-id="ev_8a62a3634c" to="/login" className="font-semibold text-primary hover:underline">
						Zur Anmeldung
					</Link>
				</div>
			</AuthLayout>);

  }

  return (
    <AuthLayout title="Konto erstellen" subtitle="Wählen Sie, ob Sie als Gast, Hotel, Gasthaus oder Ferienwohnung starten.">
			<form data-ev-id="ev_4b5cef7304" onSubmit={submit} className="flex flex-col gap-5">
				<div data-ev-id="ev_7a3cde36a5" role="radiogroup" aria-label="Kontotyp" className="grid grid-cols-2 gap-3">
					{types.map((t) => {
            const active = t.id === signupType;
            return (
              <button data-ev-id="ev_9d7fbbd2f6"
              key={t.id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => setSignupType(t.id)}
              className={`flex flex-col items-start gap-2 rounded-lg border p-4 text-left transition ${
              active ? 'border-primary bg-secondary ring-1 ring-primary' : 'border-border hover:border-ink/30'}`
              }>
                
								<t.icon className={`h-5 w-5 ${active ? 'text-primary' : 'text-muted-foreground'}`} aria-hidden="true" />
								<span data-ev-id="ev_8e566dfb58" className="font-semibold text-ink">{t.label}</span>
								<span data-ev-id="ev_dfff918e0a" className="text-xs leading-snug text-muted-foreground">{t.text}</span>
							</button>);

          })}
				</div>
				<ErrorNote message={error} />
				<label data-ev-id="ev_01d001d644" className={labelCls}>
					{accountType === 'company' ? 'Ansprechpartner (Vor- und Nachname)' : 'Vor- und Nachname'}
					<input data-ev-id="ev_1c761bf63a" required autoComplete="name" value={fullName} onChange={(e) => setFullName(e.target.value)} className={inputCls} />
				</label>
				<label data-ev-id="ev_b2bbf8d82e" className={labelCls}>
					E-Mail-Adresse
					<input data-ev-id="ev_49bea98a9f" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} />
				</label>
				<label data-ev-id="ev_7d67d2248b" className={labelCls}>
					Passwort <span data-ev-id="ev_bac72f7f8d" className="font-normal text-muted-foreground">(mind. 6 Zeichen)</span>
					<input data-ev-id="ev_33b9276d3e"
          type="password"
          required
          minLength={6}
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className={inputCls} />
          
				</label>
				<button data-ev-id="ev_f4a963dfe2" type="submit" disabled={busy} className={`${btnPrimary} w-full`}>
					{busy ? 'Konto wird erstellt …' : submitLabel[signupType]}
				</button>
				<p data-ev-id="ev_345fd63aa0" className="text-center text-sm text-muted-foreground">
					Bereits registriert?{' '}
					<Link data-ev-id="ev_d279c493b9" to={`/login${redirect ? `?redirect=${encodeURIComponent(redirect)}` : ''}`} className="font-semibold text-primary hover:underline">
						Anmelden
					</Link>
				</p>
			</form>
		</AuthLayout>);

}