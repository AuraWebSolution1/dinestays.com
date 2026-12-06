import { Link } from 'react-router';
import { ShieldCheck } from 'lucide-react';
import { Logo } from '@/components/Header';
import { useFooterPages } from '@/hooks/use-platform-pages';
import { CookieSettingsLink } from '@/components/CookieSettingsLink';

export function Footer() {
  const year = new Date().getFullYear();
  const legalPages = useFooterPages();
  return (
    <footer data-ev-id="ev_507500f885" className="border-t border-white/5 bg-night py-14 text-white">
			<div data-ev-id="ev_c10fd4036c" className="mx-auto flex max-w-7xl flex-col gap-10 px-5 lg:flex-row lg:justify-between lg:px-8">
				<div data-ev-id="ev_8ce8ac6dd7" className="max-w-sm">
					<Logo light />
					<p data-ev-id="ev_65e55803f0" className="mt-4 text-sm leading-relaxed text-white/60">
						DineStays – direkt buchen bei Hotels, Ferienwohnungen, Gasthäusern und Cafés. Ohne Portalgebühren, mit eigener Website für jeden Gastgeber.
					</p>
				</div>
				<nav data-ev-id="ev_5c49757134" aria-label="Fußzeile" className="grid grid-cols-2 gap-x-14 gap-y-3 text-sm sm:grid-cols-3">
					<a data-ev-id="ev_3ca5d21fe6" href="/#leistungen" className="text-white/70 hover:text-white">Leistungen</a>
					<a data-ev-id="ev_5a105b1206" href="/#buchung" className="text-white/70 hover:text-white">Buchungssystem</a>
					<a data-ev-id="ev_366f0610e4" href="/#preise" className="text-white/70 hover:text-white">Preise</a>
					<Link data-ev-id="ev_6861d18fbc" to="/hotels" className="text-white/70 hover:text-white">Hotels</Link>
					<Link data-ev-id="ev_2b4d6fb5db" to="/ferienwohnungen" className="text-white/70 hover:text-white">Ferienwohnungen</Link>
					<Link data-ev-id="ev_1258bce432" to="/gasthaeuser" className="text-white/70 hover:text-white">Gasthäuser</Link>
					<Link data-ev-id="ev_footer_cafes" to="/cafes" className="text-white/70 hover:text-white">Cafés</Link>
					<Link data-ev-id="ev_89b877ac9b" to="/updates" className="text-white/70 hover:text-white">Updates</Link>
					<a data-ev-id="ev_b8dfdd0895" href="/#faq" className="text-white/70 hover:text-white">FAQ</a>
					<a data-ev-id="ev_7478e5eff0" href="/#kontakt" className="text-white/70 hover:text-white">Kontakt</a>
					<Link data-ev-id="ev_2b4d6fb5db" to="/login" className="text-white/70 hover:text-white">Login</Link>
					<Link data-ev-id="ev_aefe8e57a2" to="/login/betreiber" className="inline-flex items-center gap-1.5 text-white/70 hover:text-white">
						<ShieldCheck className="h-4 w-4" aria-hidden="true" /> Betreiber-Login
					</Link>
				</nav>
			</div>
			<div data-ev-id="ev_2c3e7f33bc" className="mx-auto mt-12 flex max-w-7xl flex-col gap-3 border-t border-white/10 px-5 pt-6 text-xs text-white/50 sm:flex-row sm:justify-between lg:px-8">
				<p data-ev-id="ev_8ff1286c62">
					© {year} DineStays · Entwickelt von{' '}
					<a data-ev-id="ev_f0fad66b68" href="https://auraweb-solution.de" target="_blank" rel="noopener" className="font-semibold text-white/80 hover:text-white">
						AuraWeb-Solution.de
					</a>
				</p>
				<div data-ev-id="ev_2475df6d25" className="flex flex-wrap gap-x-6 gap-y-2">
					{legalPages.map((p) =>
          <Link data-ev-id="ev_eb7145a0cd" key={p.slug} to={`/seite/${p.slug}`} className="hover:text-white">{p.title}</Link>
          )}
					<CookieSettingsLink className="hover:text-white" />
					<Link data-ev-id="ev_439fae6ea1" to="/login/betreiber" className="hover:text-white">Betreiber-Login</Link>
				</div>
			</div>
		</footer>);

}