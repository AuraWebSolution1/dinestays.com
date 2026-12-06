import { Link, useSearchParams } from 'react-router';
import { Building2, ChevronRight, ShieldCheck, UserRound } from 'lucide-react';
import { AuthLayout } from '@/components/AuthLayout';
import { LOGIN_PATH } from '@/components/LoginForm';
import { safeRedirect } from '@/lib/auth-helpers';
import { useDocumentTitle } from '@/hooks/use-document-title';

/** Entry page: guests and businesses choose their own, separate login. */
export default function Login() {
  useDocumentTitle('Anmelden – DineStays');
  const [params] = useSearchParams();
  const redirect = safeRedirect(params.get('redirect'));
  const q = redirect ? `?redirect=${encodeURIComponent(redirect)}` : '';

  const options = [
  { to: `${LOGIN_PATH.guest}${q}`, icon: UserRound, title: 'Gäste-Login', text: 'Buchungen, Reservierungen, Check-in und Nachrichten an Ihre Gastgeber.' },
  { to: `${LOGIN_PATH.company}${q}`, icon: Building2, title: 'Unternehmens-Login', text: 'Für Hotels, Ferienwohnungen und Gasthäuser: Website, Buchungen und Einstellungen verwalten.' },
  { to: '/login/betreiber', icon: ShieldCheck, title: 'Betreiber- & Mitarbeiter-Login', text: 'Plattformverwaltung, Support und Buchhaltung.' }];


  return (
    <AuthLayout title="Anmelden" subtitle="Bitte wählen Sie Ihren Zugang.">
      <div data-ev-id="ev_fd264126cb" className="flex flex-col gap-3">
        {options.map(({ to, icon: Icon, title, text }) =>
        <Link data-ev-id="ev_f22c97e514" key={title} to={to} className="group flex items-center gap-4 rounded-lg border border-border bg-background p-4 transition-colors hover:border-primary hover:bg-muted">
            <span data-ev-id="ev_1311dc9696" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
              <Icon className="h-5 w-5" aria-hidden="true" />
            </span>
            <span data-ev-id="ev_5a5bbf41f3" className="min-w-0 flex-1">
              <span data-ev-id="ev_27bb11e864" className="block font-heading font-semibold text-ink">{title}</span>
              <span data-ev-id="ev_4c742d8caf" className="block text-sm text-muted-foreground text-pretty">{text}</span>
            </span>
            <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </Link>
        )}
        <p data-ev-id="ev_314b0109ee" className="mt-2 text-center text-sm text-muted-foreground">
          Noch kein Konto?{' '}
          <Link data-ev-id="ev_0f6cdd6747" to={`/registrieren${q}`} className="font-semibold text-primary hover:underline">
            Jetzt registrieren
          </Link>
        </p>
      </div>
    </AuthLayout>);

}