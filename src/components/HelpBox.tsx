import { ChevronDown, Lightbulb } from 'lucide-react';
import type { HelpText } from '@/lib/help-texts';

/** Aufklappbarer Hilfetext mit kurzer Einleitung und Schritt-für-Schritt-Hinweisen. */
export function HelpBox({ help, defaultOpen = false, className = '' }: {help: HelpText | undefined;defaultOpen?: boolean;className?: string;}) {
  if (!help) return null;
  return (
    <details data-ev-id="ev_4648fc1333" open={defaultOpen} className={`group rounded-xl border border-primary/15 bg-secondary/60 text-sm ${className}`}>
			<summary data-ev-id="ev_bc309cf5ca" className="flex min-h-11 cursor-pointer list-none items-center gap-3 px-4 py-3 font-semibold text-ink [&::-webkit-details-marker]:hidden">
				<Lightbulb className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
				<span data-ev-id="ev_5c66499018" className="flex-1">{help.title}</span>
				<ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground transition group-open:rotate-180" aria-hidden="true" />
			</summary>
			<div data-ev-id="ev_ae6c307adb" className="flex flex-col gap-3 px-4 pb-4 text-ink/80">
				<p data-ev-id="ev_7d7b3e1dcb" className="leading-relaxed text-pretty">{help.intro}</p>
				{help.points && help.points.length > 0 &&
        <ul data-ev-id="ev_04f60a250f" className="flex list-disc flex-col gap-1.5 pl-5 leading-relaxed">
						{help.points.map((p) =>
          <li data-ev-id="ev_5e93dc8434" key={p} className="text-pretty">{p}</li>
          )}
					</ul>
        }
			</div>
		</details>);

}