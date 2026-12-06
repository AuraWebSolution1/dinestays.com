const dateFmt = new Intl.DateTimeFormat('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
const dateTimeFmt = new Intl.DateTimeFormat('de-DE', {
	day: '2-digit',
	month: '2-digit',
	year: 'numeric',
	hour: '2-digit',
	minute: '2-digit',
});
const currencyFmt = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' });

const parseDate = (s: string) => new Date(s.length === 10 ? `${s}T00:00:00` : s);

export const formatDate = (s: string) => dateFmt.format(parseDate(s));
export const formatDateTime = (s: string) => dateTimeFmt.format(parseDate(s));

export function formatEuro(n: number | string | null | undefined) {
	if (n === null || n === undefined || n === '') return '–';
	return currencyFmt.format(Number(n));
}

export function nightsBetween(a: string, b: string) {
	if (!a || !b) return 0;
	const n = Math.round((parseDate(b).getTime() - parseDate(a).getTime()) / 86_400_000);
	return n > 0 ? n : 0;
}

export const toISODate = (d: Date) =>
	`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const todayISO = () => toISODate(new Date());

export const BOOKING_STATUS: Record<string, { label: string; className: string }> = {
	pending: { label: 'Angefragt', className: 'bg-amber-50 text-amber-800 ring-amber-200' },
	confirmed: { label: 'Bestätigt', className: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
	cancelled: { label: 'Storniert', className: 'bg-red-50 text-red-700 ring-red-200' },
};

export function slugify(s: string) {
	return s
		.toLowerCase()
		.replace(/ß/g, 'ss')
		.replace(/ä/g, 'ae')
		.replace(/ö/g, 'oe')
		.replace(/ü/g, 'ue')
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '')
		.slice(0, 60);
}

/** City from a free-text address such as "Hauptstr. 1, 82467 Garmisch-Partenkirchen". */
export function cityFromAddress(address?: string | null) {
	if (!address) return '';
	const m = address.match(/\b\d{4,5}\s+([^,\n]+)/);
	if (m) return m[1].trim();
	const parts = address.split(',').map((s) => s.trim()).filter(Boolean);
	return parts.length > 1 ? parts[parts.length - 1].replace(/^\d+\s*/, '') : '';
}

/** SEO-friendly address: name + city, e.g. "gasthof-post-garmisch-partenkirchen". */
export function seoSlug(name: string, address?: string | null) {
	const base = slugify(name);
	const city = slugify(cityFromAddress(address));
	if (!city || base.includes(city)) return base;
	return `${base.slice(0, Math.max(10, 59 - city.length)).replace(/-+$/, '')}-${city}`.slice(0, 80);
}
