import type { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import { LogOut } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Logo } from '@/components/Header';
import { DeveloperCredit } from '@/components/DeveloperCredit';

export interface ShellTab<T extends string> {
  id: T;
  label: string;
  icon: typeof LogOut;
  badge?: number;
}

interface AppShellProps<T extends string> {
  areaLabel: string;
  title: string;
  subtitle?: ReactNode;
  /** Extra buttons shown next to the title */
  actions?: ReactNode;
  tabs: ShellTab<T>[];
  active: T;
  onTab: (t: T) => void;
  children: ReactNode;
}

export function AppShell<T extends string>({ areaLabel, title, subtitle, actions, tabs, active, onTab, children }: AppShellProps<T>) {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  async function logout() {
    await signOut();
    navigate('/login', { replace: true });
  }

  return (
    <div data-ev-id="ev_b5f87b082e" className="min-h-screen bg-muted font-sans text-ink antialiased">
			<header data-ev-id="ev_16dd32debc" className="border-b border-border bg-white">
				<div data-ev-id="ev_2c7820e130" className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-5 lg:px-8">
					<div data-ev-id="ev_136ff8e17c" className="flex items-center gap-4">
						<Link data-ev-id="ev_d3851ecfd3" to="/" aria-label="Zur Startseite">
							<Logo />
						</Link>
						<span data-ev-id="ev_21b961fadf" className="hidden rounded bg-secondary px-2 py-1 text-xs font-semibold text-primary sm:inline">{areaLabel}</span>
					</div>
					<div data-ev-id="ev_00bc41042f" className="flex items-center gap-3">
						<span data-ev-id="ev_f4867c00f0" className="hidden max-w-[14rem] truncate text-sm text-muted-foreground md:inline">{user?.email}</span>
						<button data-ev-id="ev_fcbb0cf16d"
            type="button"
            onClick={logout}
            className="inline-flex min-h-10 items-center gap-2 rounded-md border border-border px-3 text-sm font-medium hover:bg-muted">
              
							<LogOut className="h-4 w-4" aria-hidden="true" />
							Abmelden
						</button>
					</div>
				</div>
			</header>

			<div data-ev-id="ev_06b1b65155" className="border-b border-border bg-white">
				<div data-ev-id="ev_e534105a3e" className="mx-auto max-w-7xl px-5 pt-8 lg:px-8">
					<div data-ev-id="ev_b0b9ab1ccd" className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
						<div data-ev-id="ev_99c0f1aef3" className="min-w-0">
							<h1 data-ev-id="ev_5516c03a91" className="font-heading text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
							{subtitle && <div data-ev-id="ev_e27a819c6c" className="mt-1 text-muted-foreground">{subtitle}</div>}
						</div>
						{actions && <div data-ev-id="ev_fa212d55d2" className="flex flex-wrap gap-2">{actions}</div>}
					</div>
					<nav data-ev-id="ev_3891534a9a" role="tablist" aria-label="Bereiche" className="-mb-px mt-6 flex flex-wrap gap-x-1">
						{tabs.map((t) => {
              const selected = t.id === active;
              return (
                <button data-ev-id="ev_ab9729a845"
                key={t.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => onTab(t.id)}
                className={`flex min-h-11 shrink-0 items-center gap-2 border-b-2 px-4 text-sm font-semibold transition ${
                selected ? 'border-accent text-ink' : 'border-transparent text-muted-foreground hover:text-ink'}`
                }>
                  
									<t.icon className="h-4 w-4" aria-hidden="true" />
									{t.label}
									{!!t.badge && <span data-ev-id="ev_95379ce064" className="rounded bg-accent px-1.5 text-xs text-white">{t.badge}</span>}
								</button>);

            })}
					</nav>
				</div>
			</div>

			<main data-ev-id="ev_5ab4443153" className="mx-auto max-w-7xl px-5 py-8 lg:px-8">{children}</main>
			<footer data-ev-id="ev_a6e5ae92c7" className="mx-auto flex max-w-7xl flex-col gap-2 border-t border-border px-5 py-6 sm:flex-row sm:items-center sm:justify-between lg:px-8">
				<DeveloperCredit />
				<Link data-ev-id="ev_8d17bad108" to="/updates" className="text-xs font-medium text-muted-foreground hover:text-primary">Updates & Verbesserungen</Link>
			</footer>
		</div>);

}