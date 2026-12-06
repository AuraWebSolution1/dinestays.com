import { Check } from 'lucide-react';
import { useHotelI18n } from '@/contexts/HotelI18nContext';

export interface StepDef {
  id: string;
  label: string;
}

/** Progress bar of the checkout. Completed steps can be clicked to go back. */
export function Stepper({ steps, current, onJump }: {steps: StepDef[];current: number;onJump: (i: number) => void;}) {
  const { t } = useHotelI18n();
  return (
    <ol data-ev-id="ev_3a7be7ef3d" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" aria-label={t('Buchungsschritte')}>
			{steps.map((s, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <li data-ev-id="ev_f40962bc43" key={s.id} className="min-w-[9.5rem] flex-1">
						<button data-ev-id="ev_c85fadc5f2"
            type="button"
            disabled={!done}
            onClick={() => onJump(i)}
            aria-current={active ? 'step' : undefined}
            className={`flex min-h-11 w-full items-center gap-2.5 rounded-lg border px-3 py-2 text-left text-sm transition ${
            active ?
            'border-primary bg-white font-semibold text-ink shadow-sm' :
            done ?
            'border-border bg-white text-ink hover:border-primary/40' :
            'border-transparent bg-white/60 text-muted-foreground'}`
            }>
              
							<span data-ev-id="ev_2517726a6f"
              className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-bold ${
              active ? 'bg-primary text-primary-foreground' : done ? 'bg-emerald-600 text-white' : 'bg-muted text-muted-foreground'}`
              }>
                
								{done ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : i + 1}
							</span>
							<span data-ev-id="ev_639d74544e" className="truncate">{t(s.label)}</span>
						</button>
					</li>);

      })}
		</ol>);

}