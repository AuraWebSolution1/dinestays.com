import { CONSENT_TEXT, consentLang, openCookieSettings } from '@/lib/consent';

/** Footer link that re-opens the cookie banner. */
export function CookieSettingsLink({ className = '' }: {className?: string;}) {
  return (
    <button data-ev-id="ev_1d3c08fadb" type="button" onClick={openCookieSettings} className={className}>
			{CONSENT_TEXT[consentLang()].link}
		</button>);

}