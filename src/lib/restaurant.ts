import type { Json } from '@/integrations/supabase/types';
import { supabase } from '@/integrations/supabase/client';
import { functionError } from '@/lib/notify';

/** Opening hours per JS weekday (0 = Sunday): list of [open, close] in "HH:MM". */
export type OpeningHours = Record<string, [string, string][]>;

export const WEEKDAYS: { dow: number; label: string; short: string }[] = [
	{ dow: 1, label: 'Montag', short: 'Mo' },
	{ dow: 2, label: 'Dienstag', short: 'Di' },
	{ dow: 3, label: 'Mittwoch', short: 'Mi' },
	{ dow: 4, label: 'Donnerstag', short: 'Do' },
	{ dow: 5, label: 'Freitag', short: 'Fr' },
	{ dow: 6, label: 'Samstag', short: 'Sa' },
	{ dow: 0, label: 'Sonntag', short: 'So' },
];

const TIME = /^\d{2}:\d{2}$/;

export function parseHours(v: Json | null | undefined): OpeningHours {
	const out: OpeningHours = {};
	if (!v || typeof v !== 'object' || Array.isArray(v)) return out;
	for (const [k, list] of Object.entries(v)) {
		if (!Array.isArray(list)) continue;
		out[k] = list.filter((w): w is [string, string] => Array.isArray(w) && TIME.test(String(w[0])) && TIME.test(String(w[1]))).map(([o, c]) => [String(o), String(c)]);
	}
	return out;
}

export const isValidTime = (s: string) => TIME.test(s);

/** Local date as YYYY-MM-DD. */
export function isoDate(d = new Date()) {
	return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function addDays(iso: string, n: number) {
	const d = new Date(`${iso}T12:00:00`);
	d.setDate(d.getDate() + n);
	return isoDate(d);
}

export const RES_STATUS: Record<string, { label: string; className: string }> = {
	confirmed: { label: 'Bestätigt', className: 'bg-primary/10 text-primary ring-primary/30' },
	completed: { label: 'Erschienen', className: 'bg-emerald-50 text-emerald-800 ring-emerald-300' },
	no_show: { label: 'Nicht erschienen', className: 'bg-red-50 text-red-700 ring-red-300' },
	cancelled: { label: 'Storniert', className: 'bg-muted text-muted-foreground ring-border' },
};

export interface Slot {
	time: string;
	available: boolean;
	/** Free seats at this time. */
	seats?: number;
}

export const toMinutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));

type SeatRow = { start_time: string; party_size: number; status: string };
const counts = (r: SeatRow) => r.status === 'confirmed' || r.status === 'completed';

/** Seats taken at a given start time (reservations overlapping the stay duration). */
export function seatsUsedAt(rows: SeatRow[], time: string, dur: number) {
	const t = toMinutes(time);
	return rows.filter((r) => counts(r) && toMinutes(r.start_time) < t + dur && t < toMinutes(r.start_time) + dur).reduce((s, r) => s + r.party_size, 0);
}

/** Highest seat usage of a day. */
export function peakSeats(rows: SeatRow[], dur: number) {
	return rows.filter(counts).reduce((max, r) => Math.max(max, seatsUsedAt(rows, r.start_time, dur)), 0);
}

export type SeatLevel = 'low' | 'mid' | 'full';
/** Traffic light level: green > 50 % free, yellow some free, red none. */
export function seatLevel(free: number, total: number): SeatLevel {
	if (free <= 0 || total <= 0) return 'full';
	return free / total > 0.5 ? 'low' : 'mid';
}

/** Closed for reservations on this date (no opening hours or blocked day). */
export function isClosedDay(p: { opening_hours: Json | null; reservation_closed_dates: string[] | null }, iso: string) {
	if ((p.reservation_closed_dates ?? []).includes(iso)) return true;
	const dow = new Date(`${iso}T12:00:00`).getDay();
	return !(parseHours(p.opening_hours)[String(dow)]?.length);
}

/** Availability of one day for the reservation calendar. */
export interface DayInfo {
	date: string;
	closed: boolean;
	reason: string | null;
	free: number;
	total: number;
	seatsFree?: number;
	seats?: number;
}

/** Calls the reservation server function. */
export async function callReservations<T>(body: Record<string, unknown>): Promise<{ data?: T; error?: string }> {
	if (!supabase) return { error: 'Die Datenbank ist nicht verbunden.' };
	const { data, error } = await supabase.functions.invoke('table-reservations', { body });
	if (error) return { error: await functionError(error, 'Der Reservierungsdienst ist gerade nicht erreichbar.') };
	return { data: data as T };
}
