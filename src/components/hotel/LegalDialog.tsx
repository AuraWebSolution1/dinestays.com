import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { useHotelI18n } from '@/contexts/HotelI18nContext';

/** Modal that shows a legal text (Impressum, AGB …) of a property. */
export function LegalDialog({ title, text, onClose, translated = false }: {title: string;text: string;onClose: () => void;translated?: boolean;}) {
  const { t } = useHotelI18n();
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return (
    <div data-ev-id="ev_e2c34dbc9d" className="fixed inset-0 z-[70] flex items-center justify-center bg-ink/60 p-4" onClick={onClose}>
			<div data-ev-id="ev_c18f10eac6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-dialog-title"
      className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl bg-white text-ink shadow-2xl"
      onClick={(e) => e.stopPropagation()}>
        
				<div data-ev-id="ev_505410dfec" className="flex items-center justify-between gap-4 border-b border-border px-6 py-4">
					<h2 data-ev-id="ev_5c33777aef" id="legal-dialog-title" className="font-heading text-lg font-semibold">
						{title}
					</h2>
					<button data-ev-id="ev_6e286b738d" ref={closeRef} type="button" onClick={onClose} aria-label={t('Schließen')} className="grid h-10 w-10 place-items-center rounded-md hover:bg-muted">
						<X className="h-5 w-5" aria-hidden="true" />
					</button>
				</div>
				{translated && text && <p data-ev-id="ev_610c30dbe7" className="border-b border-border bg-muted px-6 py-2 text-xs text-muted-foreground">{t('Übersetzung – rechtlich maßgeblich ist die deutsche Fassung.')}</p>}
				<div data-ev-id="ev_5f96c28339" className="overflow-y-auto px-6 py-5 text-sm leading-relaxed whitespace-pre-line text-ink/85">{text || t('Für diesen Bereich wurde noch kein Text hinterlegt.')}</div>
			</div>
		</div>);

}