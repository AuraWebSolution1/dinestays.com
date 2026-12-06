import { supabase } from '@/integrations/supabase/client';

export interface RoomAvailability {
	id: string;
	available: boolean;
	reason: string | null;
}

export interface PropertyAvailability {
	property_id: string;
	available: boolean;
	reason: string | null;
	free_rooms: number;
	min_price: number | null;
	rooms: RoomAvailability[];
}

import { germanT, type TFn } from '@/lib/i18n';

export const REASON_TEXT: Record<string, string> = {
	blocked: 'Vom Gastgeber gesperrt',
	booked: 'Im Zeitraum belegt',
	capacity: 'Zu wenig Platz für Ihre Reisegruppe',
	children: 'Keine Kinder erlaubt',
};

export const reasonText = (r: string | null | undefined, t: TFn = germanT) => t((r && REASON_TEXT[r]) || 'Nicht verfügbar');

/** Live availability for a stay – all hotels, or a single one incl. per-room status. */
export async function searchAvailability(q: {
	checkIn: string;
	checkOut: string;
	adults: number;
	children: number;
	propertyId?: string;
}): Promise<{ results: PropertyAvailability[]; error: string | null }> {
	if (!supabase) return { results: [], error: 'Keine Verbindung zum Server.' };
	const { data, error } = await supabase.functions.invoke<{ results: PropertyAvailability[] }>('availability', {
		body: { check_in: q.checkIn, check_out: q.checkOut, adults: q.adults, children: q.children, property_id: q.propertyId ?? null },
	});
	if (error || !data) return { results: [], error: 'Die Verfügbarkeit konnte gerade nicht geprüft werden. Bitte versuchen Sie es erneut.' };
	return { results: data.results ?? [], error: null };
}
