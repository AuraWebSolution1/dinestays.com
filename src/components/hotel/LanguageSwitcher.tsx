import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Languages } from 'lucide-react';
import { useHotelI18n } from '@/contexts/HotelI18nContext';
import { LANGUAGES } from '@/lib/i18n';

/** Language menu in the hotel header – only shown when the hotel enabled more than German. */
export function LanguageSwitcher() {
  const { lang, setLang, available, t } = useHotelI18n();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (available.length < 2) return null;

  return (
    <div data-ev-id="ev_a04fea41e0" ref={ref} className="relative">
			<button data-ev-id="ev_27f286e18a"
      type="button"
      onClick={() => setOpen((o) => !o)}
      aria-haspopup="listbox"
      aria-expanded={open}
      aria-label={`${t('Sprache wählen')}: ${LANGUAGES[lang].label}`}
      className="inline-flex min-h-10 items-center gap-1.5 rounded-md border border-border px-3 text-sm font-semibold hover:bg-muted">
        
				<Languages className="h-4 w-4 text-primary" aria-hidden="true" />
				{LANGUAGES[lang].short}
				<ChevronDown className={`h-3.5 w-3.5 text-muted-foreground transition ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
			</button>
			{open &&
      <ul data-ev-id="ev_fabf18ece1" role="listbox" aria-label={t('Sprache')} className="absolute right-0 z-50 mt-2 w-44 overflow-hidden rounded-lg border border-border bg-white py-1 shadow-lg">
					{available.map((l) =>
        <li data-ev-id="ev_03a63f4f86" key={l} role="option" aria-selected={l === lang}>
							<button data-ev-id="ev_c609fbbdae"
          type="button"
          lang={l}
          onClick={() => {
            setLang(l);
            setOpen(false);
          }}
          className={`flex min-h-10 w-full items-center justify-between gap-3 px-3 text-left text-sm hover:bg-muted ${l === lang ? 'font-semibold text-primary' : 'text-ink'}`}>
            
								<span data-ev-id="ev_44f5ca72bb">
									<span data-ev-id="ev_0903777851" className="mr-2 inline-block w-6 text-xs font-bold text-muted-foreground">{LANGUAGES[l].short}</span>
									{LANGUAGES[l].label}
								</span>
								{l === lang && <Check className="h-4 w-4" aria-hidden="true" />}
							</button>
						</li>
        )}
				</ul>
      }
		</div>);

}