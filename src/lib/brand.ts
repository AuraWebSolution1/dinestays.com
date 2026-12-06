import type { CSSProperties } from 'react';

const HEX = /^#[0-9a-fA-F]{6}$/;

/** CSS variables for a hotel's own brand colours. */
export function brandStyle(p: { brand_color: string; accent_color: string }): CSSProperties {
	return {
		...(HEX.test(p.brand_color) ? { '--color-primary': p.brand_color } : {}),
		...(HEX.test(p.accent_color) ? { '--color-accent': p.accent_color, '--color-ring': p.accent_color } : {}),
	} as CSSProperties;
}
