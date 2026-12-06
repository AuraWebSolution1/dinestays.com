export type CardDesign = 'brand' | 'classic' | 'gold' | 'dark' | 'nature';

export const CARD_DESIGNS: { id: CardDesign; label: string; from: string; to: string }[] = [
	{ id: 'brand', label: 'Markenfarbe', from: '', to: '' },
	{ id: 'classic', label: 'Klassisch Blau', from: '#1e3a5f', to: '#0f2238' },
	{ id: 'gold', label: 'Gold', from: '#b8913a', to: '#7a5c1c' },
	{ id: 'dark', label: 'Schwarz', from: '#262a33', to: '#0b0d12' },
	{ id: 'nature', label: 'Natur', from: '#3f7a5c', to: '#1f4434' },
];

const HEX = /^#[0-9a-fA-F]{6}$/;

/** Darken a hex colour by a factor (0–1). */
function darken(hex: string, f: number) {
	const n = parseInt(hex.slice(1), 16);
	const c = (v: number) => Math.max(0, Math.round(v * (1 - f)))
		.toString(16)
		.padStart(2, '0');
	return `#${c((n >> 16) & 255)}${c((n >> 8) & 255)}${c(n & 255)}`;
}

export function cardBackground(design: string, brandColor: string) {
	const d = CARD_DESIGNS.find((x) => x.id === design) ?? CARD_DESIGNS[0];
	if (d.id === 'brand') {
		const base = HEX.test(brandColor) ? brandColor : '#0e3b43';
		return `linear-gradient(135deg, ${base}, ${darken(base, 0.45)})`;
	}
	return `linear-gradient(135deg, ${d.from}, ${d.to})`;
}

/** Remaining visits until the regular-guest discount becomes active. */
export function visitsMissing(visits: number, minVisits: number) {
	return Math.max(0, minVisits - visits);
}
