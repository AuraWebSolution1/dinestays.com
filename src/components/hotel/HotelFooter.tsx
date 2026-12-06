import { useState } from 'react';
import { Link } from 'react-router';
import { LogIn, Mail, MapPin, Phone } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/helpers';
import { DeveloperCredit } from '@/components/DeveloperCredit';
import { SOCIAL_PLATFORMS, parseSocial } from '@/lib/social';
import { LEGAL_DOCS, legalText, type LegalDoc } from '@/lib/legal';
import { LegalDialog } from '@/components/hotel/LegalDialog';
import { useHotelI18n } from '@/contexts/HotelI18nContext';
import { AcceptedPayments } from '@/components/hotel/AcceptedPayments';
import { CookieSettingsLink } from '@/components/CookieSettingsLink';

export function HotelFooter({ property }: {property: Tables<'properties'>;}) {
  const { t, lang } = useHotelI18n();
  const links = parseSocial(property.social_links);
  const active = SOCIAL_PLATFORMS.filter((s) => links[s.key]);
  const docs = LEGAL_DOCS.filter((d) => legalText(property, d.key));
  const [open, setOpen] = useState<LegalDoc | null>(null);

  return (
    <footer data-ev-id="ev_1a1a56f3a6" className="border-t border-border bg-white">
			<div data-ev-id="ev_91fd4c7130" className="mx-auto flex max-w-7xl flex-col gap-6 px-5 py-8 lg:px-8">
        {(property.address || property.phone || property.email) &&
        <address data-ev-id="ev_ft_contact" className="flex flex-col gap-3 not-italic sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-8">
            <p data-ev-id="ev_ft_contact_h" className="w-full font-heading text-base font-semibold text-ink">{t('Kontakt')}</p>
            {property.address &&
          <span data-ev-id="ev_ft_addr" className="flex items-start gap-2 text-sm text-ink/85">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />{property.address}
              </span>
          }
            {property.phone &&
          <a data-ev-id="ev_ft_phone" href={`tel:${property.phone.replace(/[^\d+]/g, '')}`} className="flex min-h-9 items-center gap-2 text-sm text-ink/85 hover:text-primary">
                <Phone className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />{property.phone}
              </a>
          }
            {property.email &&
          <a data-ev-id="ev_ft_mail" href={`mailto:${property.email}`} className="flex min-h-9 items-center gap-2 break-all text-sm text-ink/85 hover:text-primary">
                <Mail className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />{property.email}
              </a>
          }
          </address>
        }
				<div data-ev-id="ev_d636215e25" className="flex flex-col gap-4 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
					<p data-ev-id="ev_619a171f85" className="text-sm text-muted-foreground">
						© {new Date().getFullYear()} {property.name}
					</p>
					{active.length > 0 &&
          <nav data-ev-id="ev_cb3cfcb56f" aria-label={t('Soziale Medien')}>
							<ul data-ev-id="ev_1ecb57ba3c" className="flex flex-wrap gap-2">
								{active.map((s) =>
              <li data-ev-id="ev_e4ea4fddfa" key={s.key}>
										<a data-ev-id="ev_2184a4140e"
                href={links[s.key]}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={t('{name} auf {platform}', { name: property.name, platform: s.label })}
                className="inline-flex h-11 w-11 items-center justify-center rounded-md border border-border text-ink transition hover:border-primary hover:bg-primary hover:text-white">
                  
											<s.icon className="h-5 w-5" aria-hidden="true" />
										</a>
									</li>
              )}
							</ul>
						</nav>
          }
				</div>
				<AcceptedPayments property={property} className="border-t border-border pt-5" />
				<div data-ev-id="ev_42ca09a464" className="flex flex-col gap-3 border-t border-border pt-5 text-sm sm:flex-row sm:items-center sm:justify-between">
					<nav data-ev-id="ev_2b8646eb5f" aria-label={t('Rechtliches')} className="flex flex-wrap gap-x-5 gap-y-2 text-muted-foreground">
						{docs.length === 0 && <span data-ev-id="ev_a7cc77e9e5">{t('Rechtliche Angaben werden in Kürze ergänzt.')}</span>}
						{docs.map((d) =>
            <button data-ev-id="ev_6f274bea98" key={d.key} type="button" onClick={() => setOpen(d)} className="min-h-9 hover:text-ink hover:underline">
								{t(d.label)}
							</button>
            )}
						<CookieSettingsLink className="min-h-9 hover:text-ink hover:underline" />
					</nav>
					<div data-ev-id="ev_826f95db80" className="flex flex-col gap-2 sm:items-end">
						<nav data-ev-id="ev_caedd77013" aria-label={t('Anmelden')} className="flex flex-wrap items-center gap-x-4 gap-y-1 text-muted-foreground">
							<LogIn className="h-4 w-4" aria-hidden="true" />
							<Link data-ev-id="ev_f7ac98538f" to="/login/gast" className="min-h-9 inline-flex items-center hover:text-ink hover:underline">{t('Gäste-Login')}</Link>
							<Link data-ev-id="ev_7ea03fb49e" to="/login/unternehmen" className="min-h-9 inline-flex items-center hover:text-ink hover:underline">{t('Gastgeber-Login')}</Link>
							<Link data-ev-id="ev_b981e77848" to="/login/betreiber" className="min-h-9 inline-flex items-center hover:text-ink hover:underline">{t('Betreiber-Login')}</Link>
						</nav>
						<DeveloperCredit />
					</div>
				</div>
			</div>
			{open && <LegalDialog title={`${t(open.label)} – ${property.name}`} text={legalText(property, open.key)} translated={lang !== 'de'} onClose={() => setOpen(null)} />}
		</footer>);

}