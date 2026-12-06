import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { Menu, UserRound, X } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Logo } from '@/components/Header';
import { LanguageSwitcher } from '@/components/hotel/LanguageSwitcher';
import { useHotelI18n } from '@/contexts/HotelI18nContext';

/** Optional hotel branding: once a company uploaded a logo, it replaces the platform logo. */
export interface HeaderBrand {
  logo: string | null;
  name: string;
  href: string;
  links?: {label: string;href: string;}[];
}

const PORTAL_LINKS = [
{ label: 'Hotels', href: '/hotels' },
{ label: 'Ferienwohnungen', href: '/ferienwohnungen' },
{ label: 'Gasthäuser', href: '/gasthaeuser' },
{ label: 'Cafés', href: '/cafes' },
{ label: 'Karte', href: '/karte' }];


export function PublicHeader({ brand }: {brand?: HeaderBrand;} = {}) {
  const { user } = useAuth();
  const { t } = useHotelI18n();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const hotelLogo = brand?.logo ?? null;

  const navLinks = brand ?
  [...(brand.links ?? []), { label: t('Buchungsportal'), href: '/hotels' }] :
  PORTAL_LINKS;
  const accountHref = user ? '/konto' : '/login';
  const accountLabel = user ? t('Mein Konto') : t('Anmelden');

  // Close the mobile menu on navigation and with the Escape key.
  useEffect(() => {
    setOpen(false);
  }, [location.pathname, location.hash]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <header data-ev-id="ev_b31ff72430" className="relative z-40 border-b border-border bg-white">
			<div data-ev-id="ev_a5291f4369" className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-5 lg:px-8">
				{brand && hotelLogo ?
        <Link data-ev-id="ev_fce8bfb3eb" to={brand.href} aria-label={t('{name} – Startseite', { name: brand.name })} className="flex h-full min-w-0 items-center py-2">
						<img data-ev-id="ev_efab85399d" src={hotelLogo} alt={brand.name} className="max-h-11 w-auto max-w-[10rem] object-contain sm:max-w-[12rem]" />
					</Link> :

        <Link data-ev-id="ev_202f2dfa35" to="/" aria-label={t('Zur Startseite')}>
						<Logo />
					</Link>
        }

				{/* Desktop navigation */}
				<nav data-ev-id="ev_616fd89cc6" aria-label={t('Hauptnavigation')} className="hidden items-center gap-1 lg:flex">
					{navLinks.map((l) =>
          <Link data-ev-id="ev_7a6c525eb1" key={l.href + l.label} to={l.href} className="inline-flex min-h-10 items-center rounded-md px-3 text-sm font-medium hover:bg-muted">
							{l.label}
						</Link>
          )}
					<LanguageSwitcher />
					<Link data-ev-id="ev_754aa6e1a9"
          to={accountHref}
          className="ml-1 inline-flex min-h-10 items-center gap-2 rounded-md bg-primary px-4 text-sm font-semibold text-white hover:bg-primary/90">
						<UserRound className="h-4 w-4" aria-hidden="true" />
						{accountLabel}
					</Link>
				</nav>

				{/* Mobile controls */}
				<div data-ev-id="ev_pubhdr_mctl" className="flex items-center gap-1 lg:hidden">
					<LanguageSwitcher />
					<button data-ev-id="ev_pubhdr_burger"
          type="button"
          className="grid h-11 w-11 place-items-center rounded-md text-foreground hover:bg-muted"
          aria-expanded={open}
          aria-controls="public-mobile-nav"
          aria-label={open ? t('Menü schließen') : t('Menü öffnen')}
          onClick={() => setOpen((o) => !o)}>
						{open ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
					</button>
				</div>
			</div>

			{open &&
      <nav data-ev-id="ev_pubhdr_mnav" id="public-mobile-nav" aria-label={t('Mobile Navigation')} className="absolute inset-x-0 top-full border-b border-border bg-white px-5 pb-5 shadow-lg lg:hidden">
					<ul data-ev-id="ev_pubhdr_mlist" className="flex flex-col">
						{navLinks.map((l) =>
          <li data-ev-id="ev_pubhdr_mitem" key={l.href + l.label}>
								<Link data-ev-id="ev_pubhdr_mlink" to={l.href} onClick={() => setOpen(false)} className="block border-b border-border py-3.5 text-base font-medium text-foreground">
									{l.label}
								</Link>
							</li>
          )}
					</ul>
					<Link data-ev-id="ev_pubhdr_macct"
        to={accountHref}
        onClick={() => setOpen(false)}
        className="mt-4 flex min-h-12 items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-semibold text-white hover:bg-primary/90">
						<UserRound className="h-4 w-4" aria-hidden="true" />
						{accountLabel}
					</Link>
				</nav>
      }
		</header>);

}
