import { germanT, type TFn } from '@/lib/i18n';

/** Human readable travel party, e.g. "2 Erwachsene · 1 Kind". */
export function partyLabel(adults: number, children = 0, t: TFn = germanT): string {
	const a = t(adults === 1 ? '{n} Erwachsener' : '{n} Erwachsene', { n: adults });
	return children > 0 ? `${a} · ${t(children === 1 ? '{n} Kind' : '{n} Kinder', { n: children })}` : a;
}

export const toCount = (v: string, min = 0) => Math.max(min, Math.floor(Number(v)) || min);
