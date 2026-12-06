import type { CSSProperties } from 'react';

/**
 * Überschrift, deren Wörter nacheinander einblenden, sobald sie sichtbar wird.
 * Optional läuft durch einen hervorgehobenen Textteil ein Farbverlauf.
 */
export function AnimatedWords({
  text,
  highlight,
  highlightClass = 'text-gradient-flow',
  step = 70





}: {text: string;highlight?: string;highlightClass?: string;step?: number;}) {
  const pos = highlight ? text.indexOf(highlight) : -1;
  const parts: {str: string;hl: boolean;}[] =
  pos >= 0 && highlight ?
  [
  { str: text.slice(0, pos), hl: false },
  { str: highlight, hl: true },
  { str: text.slice(pos + highlight.length), hl: false }] :

  [{ str: text, hl: false }];
  const words = parts.flatMap((p) =>
  p.str.
  split(/\s+/).
  filter(Boolean).
  map((w) => ({ w, hl: p.hl }))
  );

  return (
    <span data-ev-id="ev_41e0cf404d" className="reveal reveal-words">
			<span data-ev-id="ev_6467b5e3e1" className="sr-only">{text}</span>
			<span data-ev-id="ev_3162715549" aria-hidden="true">
				{words.map((x, i) =>
        <span data-ev-id="ev_4ac2d553b7" key={i}>
						<span data-ev-id="ev_0597c5e821" className={`word ${x.hl ? highlightClass : ''}`} style={{ '--d': `${i * step}ms` } as CSSProperties}>
							{x.w}
						</span>
						{i < words.length - 1 ? ' ' : ''}
					</span>
        )}
			</span>
		</span>);

}