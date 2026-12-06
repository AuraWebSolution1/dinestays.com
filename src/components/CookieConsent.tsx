import { useEffect, useRef, useState } from 'react';
import { CloudSun, Cookie, Map as MapIcon, X } from 'lucide-react';
import { CONSENT_TEXT, consentLang, onCookieSettingsOpen, readConsent, saveConsent } from '@/lib/consent';

/** Global cookie banner – platform start page and every business page. */
export function CookieConsent() {
  const [open, setOpen] = useState(() => readConsent() === null);
  const [details, setDetails] = useState(false);
  const [external, setExternal] = useState(() => readConsent()?.external ?? false);
  const [lang, setLang] = useState(consentLang);
  const titleRef = useRef<HTMLHeadingElement>(null);

  // Move keyboard/screen-reader focus into the banner whenever it opens
  useEffect(() => {
    if (open) titleRef.current?.focus();
  }, [open]);

  useEffect(
    () =>
    onCookieSettingsOpen(() => {
      setExternal(readConsent()?.external ?? false);
      setLang(consentLang());
      setDetails(true);
      setOpen(true);
    }),
    []
  );

  if (!open) return null;
  const t = CONSENT_TEXT[lang];
  const decide = (ext: boolean) => {
    saveConsent(ext);
    setOpen(false);
  };
  const closeKeep = () => {
    const c = readConsent();
    if (c) decide(c.external);
  };
  const btn = 'inline-flex min-h-11 items-center justify-center rounded-md px-4 text-sm font-semibold transition';

  return (
    <div data-ev-id="ev_fbe6cd8120" role="dialog" aria-modal="false" aria-labelledby="cookie-title" aria-describedby="cookie-intro" onKeyDown={(e) => {if (e.key === 'Escape') closeKeep();}} className="fixed inset-x-3 bottom-3 z-[90] mx-auto max-w-2xl rounded-xl border border-border bg-white p-5 text-ink shadow-2xl shadow-black/25 sm:inset-x-6 sm:bottom-6 sm:p-6">
			<div data-ev-id="ev_c2072a6cd4" className="flex items-start gap-3">
				<span data-ev-id="ev_c37e91a3a8" className="grid h-10 w-10 shrink-0 place-items-center rounded-md bg-primary/10 text-primary">
					<Cookie className="h-5 w-5" aria-hidden="true" />
				</span>
				<div data-ev-id="ev_e3a526300c" className="min-w-0 flex-1">
					<h2 data-ev-id="ev_150815ffdb" id="cookie-title" ref={titleRef} tabIndex={-1} className="font-heading text-lg font-semibold focus:outline-none">{t.title}</h2>
					<p data-ev-id="ev_ed381a98e4" id="cookie-intro" className="mt-1.5 text-sm leading-relaxed text-muted-foreground text-pretty">
						{t.intro}
					</p>
				</div>
				{readConsent() &&
        <button data-ev-id="ev_ac5b417dba" type="button" onClick={closeKeep} aria-label="Schließen" className="grid h-11 w-11 shrink-0 place-items-center rounded-md hover:bg-muted">
						<X className="h-4 w-4" aria-hidden="true" />
					</button>
        }
			</div>

			<ul data-ev-id="ev_ck_purpose1" className="mt-3 grid gap-2 sm:grid-cols-2">
        <li data-ev-id="ev_ck_purpose2" className="flex items-start gap-2.5 rounded-lg bg-muted/70 p-3">
          <MapIcon className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
          <p data-ev-id="ev_ck_purpose3" className="text-xs leading-relaxed text-muted-foreground text-pretty"><span data-ev-id="ev_ck_purpose4" className="font-semibold text-ink">{t.mapsTitle}</span> {t.mapsText}</p>
        </li>
        <li data-ev-id="ev_ck_purpose5" className="flex items-start gap-2.5 rounded-lg bg-muted/70 p-3">
          <CloudSun className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
          <p data-ev-id="ev_ck_purpose6" className="text-xs leading-relaxed text-muted-foreground text-pretty"><span data-ev-id="ev_ck_purpose7" className="font-semibold text-ink">{t.weatherTitle}</span> {t.weatherText}</p>
        </li>
      </ul>
      <p data-ev-id="ev_ck_purpose8" className="mt-3 text-xs leading-relaxed text-muted-foreground text-pretty">
        {t.ipNote} {t.privacy}
      </p>

      {details &&
      <ul data-ev-id="ev_d70ceeef7a" className="mt-4 flex flex-col gap-2">
					<li data-ev-id="ev_8c0a4caab3" className="flex items-center justify-between gap-4 rounded-lg border border-border p-3">
						<div data-ev-id="ev_7dbc879029">
							<p data-ev-id="ev_444af94ab3" className="text-sm font-semibold">{t.necessary}</p>
							<p data-ev-id="ev_6e0e3bf4d4" className="text-xs text-muted-foreground">{t.necessaryText}</p>
						</div>
						<span data-ev-id="ev_7edb80907b" className="shrink-0 text-xs font-semibold text-primary">{t.always}</span>
					</li>
					<li data-ev-id="ev_c6e67e5731">
						<label data-ev-id="ev_afc005c3e4" className="flex cursor-pointer items-center justify-between gap-4 rounded-lg border border-border p-3">
							<span data-ev-id="ev_0f5754e016">
								<span data-ev-id="ev_3640c2c1fe" className="block text-sm font-semibold">{t.external}</span>
								<span data-ev-id="ev_24a1538d56" className="block text-xs text-muted-foreground">{t.externalText}</span>
							</span>
							<input data-ev-id="ev_8bdde0c6d1" type="checkbox" checked={external} onChange={(e) => setExternal(e.target.checked)} className="h-5 w-5 shrink-0 accent-[var(--color-primary)]" />
						</label>
					</li>
				</ul>
      }

			<div data-ev-id="ev_73160fb644" className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
				{details ?
        <button data-ev-id="ev_e68f96b2ec" type="button" onClick={() => decide(external)} className={`${btn} border border-border hover:bg-muted`}>{t.save}</button> :

        <button data-ev-id="ev_5a45b92699" type="button" onClick={() => setDetails(true)} className={`${btn} border border-border hover:bg-muted`}>{t.settings}</button>
        }
				<button data-ev-id="ev_d6ac958613" type="button" onClick={() => decide(false)} className={`${btn} border border-border hover:bg-muted`}>{t.necessaryOnly}</button>
				<button data-ev-id="ev_c091e13cad" type="button" onClick={() => decide(true)} className={`${btn} bg-primary text-primary-foreground hover:bg-primary/90`}>{t.acceptAll}</button>
			</div>
		</div>);

}