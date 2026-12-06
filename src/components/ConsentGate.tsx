import type { ReactNode } from 'react';
import { ShieldCheck } from 'lucide-react';
import { CONSENT_TEXT, consentLang, openCookieSettings, readConsent, saveConsent, useConsent } from '@/lib/consent';

/** Shows external content (maps, weather) only after consent; otherwise a placeholder with a load button. */
export function ConsentGate({ children, className = '', service }: {children: ReactNode;className?: string;service: string;}) {
  const consent = useConsent();
  if (consent?.external) return <>{children}</>;
  const t = CONSENT_TEXT[consentLang()];
  return (
    <div data-ev-id="ev_4c8da31b55" className={`flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-border bg-muted/60 p-5 text-center ${className}`}>
			<ShieldCheck className="h-6 w-6 text-primary" aria-hidden="true" />
			<p data-ev-id="ev_f2cc105528" className="max-w-xs text-sm text-muted-foreground text-pretty">
				<span data-ev-id="ev_gate_purpose" className="block font-medium text-ink">{service === 'Open-Meteo' ? t.gateWeather : t.gateMap}</span>
        {t.gateNote} {t.blocked} <span data-ev-id="ev_2a61de6435" className="font-medium text-ink">({service})</span>
			</p>
			<div data-ev-id="ev_ee0d0a75e1" className="flex flex-wrap justify-center gap-2">
				<button data-ev-id="ev_c1814ce8e9" type="button" onClick={() => saveConsent(true)} className="inline-flex min-h-10 items-center rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90">
					{t.load}
				</button>
				{readConsent() &&
        <button data-ev-id="ev_ed17210571" type="button" onClick={openCookieSettings} className="inline-flex min-h-10 items-center rounded-md border border-border px-4 text-sm font-semibold hover:bg-white">
						{t.link}
					</button>
        }
			</div>
		</div>);

}