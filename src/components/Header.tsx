import { useState } from 'react';
import { Menu, UserRound, X } from 'lucide-react';
import { Link } from 'react-router';

const links: {href: string;label: string;route?: boolean;}[] = [
{ href: '/hotels', label: 'Hotels', route: true },
{ href: '/ferienwohnungen', label: 'Ferienwohnungen', route: true },
{ href: '/gasthaeuser', label: 'Gasthäuser', route: true },
{ href: '/cafes', label: 'Cafés', route: true },
{ href: '/karte', label: 'Karte', route: true },
{ href: '#buchungsportal', label: 'Buchungssystem' },
{ href: '#leistungen', label: 'Leistungen' },
{ href: '#preise', label: 'Preise' },
{ href: '#faq', label: 'FAQ' }];

export function Logo({ light = false }: {light?: boolean;}) {
  return (
    <span data-ev-id="ev_288dd75573" className="flex items-center gap-2.5">
			<span data-ev-id="ev_07f0c25878"
      className="grid h-10 w-10 place-items-center rounded-full bg-gradient-to-br from-[#e05aa6] to-[#8b5cf6] font-heading text-lg font-extrabold text-white shadow-lg shadow-[#d6539f]/30"
      aria-hidden="true">
				D
			</span>
			<span data-ev-id="ev_ad28bc51f1" className="flex flex-col leading-tight">
				<span data-ev-id="ev_ad28bc51f1" className={`font-heading text-lg font-bold tracking-tight ${light ? 'text-white' : 'text-ink'}`}>
					DineStays
				</span>
				<span data-ev-id="ev_941461fab4" className={`text-xs font-medium ${light ? 'text-white/60' : 'text-muted-foreground'}`}>Hotels · Ferienwohnungen · Gasthäuser · Cafés</span>
			</span>
		</span>);
}

export function Header() {
  const [open, setOpen] = useState(false);

  return (
    <header data-ev-id="ev_c1de339cbc" className="sticky top-0 z-50 border-b border-border/50 bg-card/80 backdrop-blur-xl">
			<div data-ev-id="ev_6ad8812689" className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5 lg:px-8">
				<a data-ev-id="ev_d333e2cd39" href="#top" aria-label="DineStays – zum Seitenanfang">
					<Logo />
				</a>

				<nav data-ev-id="ev_f8c9cce73b" aria-label="Hauptnavigation" className="hidden items-center gap-6 xl:flex">
					{links.map((l) =>
          l.route ?
          <Link data-ev-id="ev_738ea121cf" key={l.href} to={l.href} className="text-[15px] font-semibold text-ink transition-colors hover:text-primary">
								{l.label}
							</Link> :
          <a data-ev-id="ev_a445858142" key={l.href} href={l.href} className="text-[15px] font-medium text-ink/70 transition-colors hover:text-ink">
							{l.label}
						</a>
          )}
				</nav>

				<div data-ev-id="ev_fc79940f0a" className="hidden items-center gap-2 xl:flex">
					<Link data-ev-id="ev_c62befde6e" to="/konto" className="inline-flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold text-ink/80 transition hover:bg-muted hover:text-ink">
						<UserRound className="h-4 w-4" aria-hidden="true" /> Login
					</Link>
					<a data-ev-id="ev_ec550ad81a" href="#kontakt" className="btn-aura inline-flex rounded-2xl px-5 py-3 text-sm font-semibold">
						Demo anfragen
					</a>
				</div>

				<button data-ev-id="ev_fbf864e796"
        type="button"
        className="grid h-11 w-11 place-items-center rounded-xl text-ink hover:bg-muted xl:hidden"
        aria-expanded={open}
        aria-controls="mobile-nav"
        aria-label={open ? 'Menü schließen' : 'Menü öffnen'}
        onClick={() => setOpen((o) => !o)}>
					{open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
				</button>
			</div>

			{open &&
      <nav data-ev-id="ev_514a637e5e" id="mobile-nav" aria-label="Mobile Navigation" className="border-t border-border bg-card px-5 pb-5 xl:hidden">
					<ul data-ev-id="ev_a71f568664" className="flex flex-col">
						{links.map((l) =>
          <li data-ev-id="ev_f0d216e53c" key={l.href}>
								{l.route ?
            <Link data-ev-id="ev_df7134fba2" to={l.href} onClick={() => setOpen(false)} className="block border-b border-border py-3.5 text-base font-semibold text-ink">
										{l.label}
									</Link> :
            <a data-ev-id="ev_34f1943ca8" href={l.href} onClick={() => setOpen(false)} className="block border-b border-border py-3.5 text-base font-medium text-ink">
									{l.label}
								</a>
            }
							</li>
          )}
					</ul>
					<Link data-ev-id="ev_74c8ca781c" to="/konto" className="mt-4 flex items-center justify-center gap-2 rounded-2xl border border-border px-4 py-3 text-sm font-semibold text-ink">
						<UserRound className="h-4 w-4" aria-hidden="true" /> Login für Unternehmen & Gäste
					</Link>
					<a data-ev-id="ev_f5b5dba06e" href="#kontakt" onClick={() => setOpen(false)} className="btn-aura mt-3 flex justify-center rounded-2xl px-4 py-3 text-sm font-semibold">
						Demo anfragen
					</a>
				</nav>
      }
		</header>);

}