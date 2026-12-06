import type { CSSProperties } from 'react';
import { AnimatedWords } from '@/components/AnimatedWords';

interface SectionHeadingProps {
  eyebrow: string;
  title: string;
  /** Teil des Titels, durch den ein Farbverlauf läuft */
  highlight?: string;
  intro?: string;
  light?: boolean;
  center?: boolean;
}

export function SectionHeading({ eyebrow, title, highlight, intro, light = false, center = false }: SectionHeadingProps) {
  return (
    <div data-ev-id="ev_7827cbca6f" className={`flex max-w-2xl flex-col gap-4 ${center ? 'mx-auto items-center text-center' : ''}`}>
			<p data-ev-id="ev_3bbffa865e" className={`reveal flex items-center gap-2 text-sm font-semibold ${light ? 'text-accent' : 'text-accent'}`}>
				<span data-ev-id="ev_4eafd2af63" className="h-px w-6 bg-current" aria-hidden="true" />
				{eyebrow}
			</p>
			<h2 data-ev-id="ev_56f58cffa8"
      className={`font-heading text-3xl font-bold leading-tight tracking-tight text-balance sm:text-4xl lg:text-[2.75rem] ${
      light ? 'text-white' : 'text-ink'}`
      }>
        
				<AnimatedWords text={title} highlight={highlight} highlightClass={light ? 'text-gradient-flow-light' : 'text-gradient-flow'} />
			</h2>
			{intro && <p data-ev-id="ev_ae17f3c18c" style={{ '--reveal-delay': '250ms' } as CSSProperties} className={`reveal text-lg leading-relaxed text-pretty ${light ? 'text-white/70' : 'text-muted-foreground'}`}>{intro}</p>}
		</div>);

}