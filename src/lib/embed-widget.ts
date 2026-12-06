/** Settings of the embeddable booking mask (iframe). Everything lives in the URL so the code works on any website. */
export type WidgetKind = 'hotel' | 'apartment' | 'restaurant' | 'cafe';
export type WidgetBackground = 'image' | 'custom' | 'color' | 'none';

/** Live domain used in copied embed codes – never the preview/editor address. */
export const LIVE_ORIGIN = 'https://dinestays.com';

/** Uploaded widget backgrounds live in the platform-media bucket under widget/. */
const BG_PATH = /^widget\/[a-z0-9-]{8,64}\.(jpg|png|webp)$/;
export type WidgetSize = 's' | 'm' | 'l';
export type WidgetLang = 'de' | 'en';

export interface WidgetConfig {
	tabs: WidgetKind[];
	map: boolean;
	start: WidgetKind;
	accent: string;
	textColor: string;
	tabBg: string;
	tabOpacity: number;
	background: WidgetBackground;
	bgColor: string;
	/** Storage path of an uploaded background (background = 'custom'). */
	bgImage: string;
	radius: number;
	size: WidgetSize;
	heading: boolean;
	lang: WidgetLang;
	newTab: boolean;
}

export const WIDGET_KINDS: WidgetKind[] = ['hotel', 'apartment', 'restaurant', 'cafe'];

export const DEFAULT_WIDGET: WidgetConfig = {
	tabs: ['hotel', 'apartment', 'restaurant', 'cafe'],
	map: true,
	start: 'hotel',
	accent: '#e86a4f',
	textColor: '#ffffff',
	tabBg: '#ffffff',
	tabOpacity: 15,
	background: 'image',
	bgColor: '#0e3b43',
	bgImage: '',
	radius: 12,
	size: 'm',
	heading: true,
	lang: 'de',
	newTab: true,
};

export const SIZE_PX: Record<WidgetSize, number> = { s: 14, m: 16, l: 18 };

const hex = (v: string | null, fallback: string) => {
	const s = (v ?? '').replace(/^#/, '');
	return /^[0-9a-f]{6}$/i.test(s) ? `#${s.toLowerCase()}` : fallback;
};
const clamp = (v: string | null, min: number, max: number, fallback: number) => {
	const n = Number(v);
	return v !== null && v !== '' && Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : fallback;
};

export function parseWidgetConfig(p: URLSearchParams): WidgetConfig {
	const d = DEFAULT_WIDGET;
	const tabsRaw = p.get('tabs');
	const tabs = tabsRaw === null ? d.tabs : WIDGET_KINDS.filter((k) => tabsRaw.split(',').includes(k));
	const list = tabs.length ? tabs : d.tabs;
	const start = p.get('start') as WidgetKind;
	const bg = p.get('bg');
	const size = p.get('size');
	const bgImgRaw = p.get('bgimg') ?? '';
	const bgImage = BG_PATH.test(bgImgRaw) ? bgImgRaw : '';
	return {
		tabs: list,
		map: p.get('map') === null ? d.map : p.get('map') === '1',
		start: list.includes(start) ? start : list[0],
		accent: hex(p.get('accent'), d.accent),
		textColor: hex(p.get('text'), d.textColor),
		tabBg: hex(p.get('tabbg'), d.tabBg),
		tabOpacity: clamp(p.get('tabop'), 0, 100, d.tabOpacity),
		background: bg === 'custom' ? bgImage ? 'custom' : 'image' : bg === 'color' || bg === 'none' || bg === 'image' ? bg : d.background,
		bgColor: hex(p.get('bgc'), d.bgColor),
		bgImage,
		radius: clamp(p.get('radius'), 0, 28, d.radius),
		size: size === 's' || size === 'l' || size === 'm' ? size : d.size,
		heading: p.get('heading') === null ? d.heading : p.get('heading') === '1',
		lang: p.get('lang') === 'en' ? 'en' : 'de',
		newTab: p.get('open') !== 'same',
	};
}

export function widgetQuery(c: WidgetConfig): string {
	const q = new URLSearchParams();
	q.set('tabs', c.tabs.join(','));
	q.set('map', c.map ? '1' : '0');
	q.set('start', c.tabs.includes(c.start) ? c.start : c.tabs[0]);
	q.set('accent', c.accent.replace('#', ''));
	q.set('text', c.textColor.replace('#', ''));
	q.set('tabbg', c.tabBg.replace('#', ''));
	q.set('tabop', String(c.tabOpacity));
	const custom = c.background === 'custom' && BG_PATH.test(c.bgImage);
	q.set('bg', c.background === 'custom' && !custom ? 'image' : c.background);
	if (custom) q.set('bgimg', c.bgImage);
	if (c.background === 'color') q.set('bgc', c.bgColor.replace('#', ''));
	q.set('radius', String(c.radius));
	q.set('size', c.size);
	q.set('heading', c.heading ? '1' : '0');
	q.set('lang', c.lang);
	q.set('open', c.newTab ? 'new' : 'same');
	return q.toString();
}

/** Hex color + opacity (0–100) → 8-digit hex. */
export const withAlpha = (color: string, opacity: number) =>
	`${color}${Math.round((opacity / 100) * 255).toString(16).padStart(2, '0')}`;

export const WIDGET_MESSAGE = 'auraweb-widget-height';
