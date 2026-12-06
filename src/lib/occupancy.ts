import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface Occupancy {
	from: string;
	occupancy: number[];
}

export interface Stay {
	checkIn: string;
	checkOut: string;
	/** Adults */
	guests: string;
	children: string;
}

export type Level = 'low' | 'mid' | 'high' | 'full';

export const LEVELS: Record<Level, { label: string; dot: string; cell: string; text: string }> = {
	low: { label: 'Gut verfügbar', dot: 'bg-emerald-500', cell: 'bg-emerald-50 text-emerald-900 hover:bg-emerald-100', text: 'text-emerald-700' },
	mid: { label: 'Gefragt', dot: 'bg-amber-400', cell: 'bg-amber-50 text-amber-900 hover:bg-amber-100', text: 'text-amber-700' },
	high: { label: 'Fast ausgebucht', dot: 'bg-orange-500', cell: 'bg-orange-100 text-orange-900 hover:bg-orange-200', text: 'text-orange-700' },
	full: { label: 'Ausgebucht', dot: 'bg-red-600', cell: 'bg-red-100 text-red-800 line-through', text: 'text-red-700' },
};

export function levelFor(ratio: number): Level {
	if (ratio >= 1) return 'full';
	if (ratio >= 0.75) return 'high';
	if (ratio >= 0.4) return 'mid';
	return 'low';
}

const DAY = 86_400_000;
const toT = (iso: string) => Date.parse(`${iso}T00:00:00Z`);

export function isoAdd(iso: string, days: number) {
	return new Date(toT(iso) + days * DAY).toISOString().slice(0, 10);
}

export function ratioAt(occ: Occupancy | null, iso: string): number | null {
	if (!occ) return null;
	const i = Math.round((toT(iso) - toT(occ.from)) / DAY);
	return i >= 0 && i < occ.occupancy.length ? occ.occupancy[i] : null;
}

/** Max and average occupancy over the nights from checkIn up to (excluding) checkOut. */
export function rangeRatio(occ: Occupancy | null, checkIn: string, checkOut: string): { max: number; avg: number } | null {
	if (!occ || !checkIn || !checkOut || checkOut <= checkIn) return null;
	const values: number[] = [];
	for (let d = checkIn; d < checkOut; d = isoAdd(d, 1)) {
		const r = ratioAt(occ, d);
		if (r !== null) values.push(r);
		if (values.length > 400) break;
	}
	if (!values.length) return null;
	return { max: Math.max(...values), avg: values.reduce((s, v) => s + v, 0) / values.length };
}

export function useOccupancy(propertyId: string, roomId: string) {
	const [data, setData] = useState<Occupancy | null>(null);
	useEffect(() => {
		if (!supabase || !propertyId) return;
		let active = true;
		supabase.functions
			.invoke<Occupancy>('occupancy', { body: { property_id: propertyId, room_id: roomId || null, days: 366 } })
			.then(({ data: res, error }) => {
				if (!active) return;
				if (error || !res?.occupancy) {
					console.warn('Belegung nicht verfügbar', error);
					return setData(null);
				}
				setData(res);
			});
		return () => {
			active = false;
		};
	}, [propertyId, roomId]);
	return data;
}
