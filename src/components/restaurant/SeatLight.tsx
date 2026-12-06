import type { SeatLevel } from '@/lib/restaurant';

const LAMP_DOT = { full: 'bg-red-500 text-red-500', mid: 'bg-amber-400 text-amber-400', low: 'bg-emerald-500 text-emerald-500' } as const;
const SEAT_TEXT: Record<SeatLevel, string> = { low: 'text-emerald-700', mid: 'text-amber-700', full: 'text-red-700' };

/** Three-light traffic lamp (red / yellow / green), same look everywhere. */
export function Lamp({ active }: {active: SeatLevel | null;}) {
  return (
    <span data-ev-id="ev_4fe0147cda" className="flex shrink-0 gap-1 rounded-full bg-ink px-1.5 py-1" aria-hidden="true">
			{(['full', 'mid', 'low'] as const).map((l) =>
      <span data-ev-id="ev_c062eddebf" key={l} className={`h-3 w-3 rounded-full transition ${active === l ? `${LAMP_DOT[l]} shadow-[0_0_8px_currentColor]` : 'bg-white/15'}`} />
      )}
		</span>);

}

/** Traffic light with free seats: "Noch 24 von 40 Plätzen frei" + bar. */
export function SeatLight({ level, title, text, free, total }: {level: SeatLevel | null;title: string;text?: string;free?: number;total?: number;}) {
  const pct = free !== undefined && total ? Math.max(0, Math.min(100, Math.round(free / total * 100))) : null;
  return (
    <div data-ev-id="ev_8e73e59414" className="flex flex-col gap-2" role="status" aria-live="polite">
			<div data-ev-id="ev_d16767dd22" className="flex items-center gap-3">
				<Lamp active={level} />
				<div data-ev-id="ev_c555b32961" className="min-w-0 text-sm leading-tight">
					<p data-ev-id="ev_bccf6ff751" className={`font-semibold ${level ? SEAT_TEXT[level] : 'text-muted-foreground'}`}>{title}</p>
					{text && <p data-ev-id="ev_ec500801a9" className="text-muted-foreground">{text}</p>}
				</div>
			</div>
			{pct !== null && level &&
      <div data-ev-id="ev_8bf4f76267" className="h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
					<div data-ev-id="ev_37178320f2" className={`h-full rounded-full ${LAMP_DOT[level].split(' ')[0]}`} style={{ width: `${pct}%` }} />
				</div>
      }
		</div>);

}