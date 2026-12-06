import { CheckCircle2, CircleDashed, XCircle } from 'lucide-react';
import type { CheckItem } from '@/lib/tax';

export function TaxChecklist({ items }: {items: CheckItem[];}) {
  return (
    <ul data-ev-id="ev_4db6c77991" className="flex flex-col gap-2 text-sm" aria-live="polite">
			{items.map((i) =>
      <li data-ev-id="ev_3175eb10b6" key={i.label} className="flex items-start gap-2">
					{i.state === 'ok' && <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />}
					{i.state === 'fail' && <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />}
					{i.state === 'open' && <CircleDashed className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />}
					<span data-ev-id="ev_18425e543d">
						<span data-ev-id="ev_1b0227d0cd" className={i.state === 'fail' ? 'font-medium text-red-700' : 'font-medium text-ink'}>{i.label}</span>
						{i.hint && i.state !== 'ok' && <span data-ev-id="ev_a7d8a5f2cd" className="block text-muted-foreground">{i.hint}</span>}
					</span>
				</li>
      )}
		</ul>);

}