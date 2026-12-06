import { Link, useSearchParams } from 'react-router';
import { Building2, ShieldCheck, UserRound } from 'lucide-react';

export type LoginArea = 'guest' | 'company' | 'operator';

const AREAS: {id: LoginArea;to: string;label: string;icon: typeof UserRound;}[] = [
{ id: 'guest', to: '/login/gast', label: 'Gast', icon: UserRound },
{ id: 'company', to: '/login/unternehmen', label: 'Unternehmen', icon: Building2 },
{ id: 'operator', to: '/login/betreiber', label: 'Betreiber', icon: ShieldCheck }];


/** Switch between all login areas, shown on top of every login form. */
export function LoginAreaTabs({ active }: {active: LoginArea;}) {
  const [params] = useSearchParams();
  const redirect = params.get('redirect');
  const q = redirect && active !== 'operator' ? `?redirect=${encodeURIComponent(redirect)}` : '';
  return (
    <nav data-ev-id="ev_70bcd5d8da" aria-label="Login-Bereich wählen" className="grid grid-cols-3 gap-1 rounded-lg bg-muted p-1">
      {AREAS.map(({ id, to, label, icon: Icon }) => {
        const selected = id === active;
        return (
          <Link data-ev-id="ev_2dfe41ae7e"
          key={id}
          to={id === 'operator' ? to : `${to}${q}`}
          aria-current={selected ? 'page' : undefined}
          className={`flex min-h-11 items-center justify-center gap-1.5 rounded-md px-2 text-sm font-semibold transition ${
          selected ? 'bg-background text-ink shadow-sm' : 'text-muted-foreground hover:text-ink'}`
          }>
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            {label}
          </Link>);

      })}
    </nav>);

}