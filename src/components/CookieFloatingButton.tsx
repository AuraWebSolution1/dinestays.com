import { useEffect, useState } from 'react';
import { Cookie } from 'lucide-react';
import { CONSENT_TEXT, consentLang, openCookieSettings, onCookieSettingsOpen, useConsent } from '@/lib/consent';

/** Small, always reachable button bottom-left to change the cookie choice on every page. */
export function CookieFloatingButton() {
  const consent = useConsent();
  const [bannerOpen, setBannerOpen] = useState(false);

  useEffect(() => onCookieSettingsOpen(() => setBannerOpen(true)), []);
  useEffect(() => setBannerOpen(false), [consent]);

  if (!consent || bannerOpen) return null;
  const label = CONSENT_TEXT[consentLang()].link;
  return (
    <button data-ev-id="ev_cookiefab01"
    type="button"
    onClick={openCookieSettings}
    aria-label={label}
    title={label}
    className="fixed bottom-4 left-4 z-[80] grid h-11 w-11 place-items-center rounded-full border border-black/10 bg-white text-[#0e3b43] shadow-lg transition hover:scale-105 sm:bottom-6 sm:left-6">
      
      <Cookie className="h-5 w-5" aria-hidden="true" />
    </button>);

}
