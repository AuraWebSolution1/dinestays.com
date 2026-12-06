import type { Tables } from '@/integrations/supabase/helpers';
import { mealOptions, mealTotal } from '@/lib/meals';
import { offerTotal, type BookingExtra } from '@/lib/hotel';
import { nightsBetween } from '@/lib/format';
import { toCount } from '@/lib/party';
import type { Stay } from '@/lib/occupancy';

type Property = Tables<'properties'>;

/** Everything the guest picks during checkout. */
export interface CheckoutDraft {
	stay: Stay;
	roomId: string;
	planId: string;
	mealPlan: string;
	extraIds: string[];
	name: string;
	phone: string;
	payment: string;
	notes: string;
	customerType: 'private' | 'business';
	company: string;
	vatId: string;
	street: string;
	zip: string;
	city: string;
	country: string;
}

export interface QuoteInput {
	property: Property;
	rooms: Tables<'rooms'>[];
	plans: Tables<'rate_plans'>[];
	offers: Tables<'offers'>[];
	stay: Stay;
	roomId: string;
	planId: string;
	mealPlan: string;
	extraIds: string[];
	/** Regular-guest discount in percent (member card). */
	loyaltyPercent?: number;
}

/** Price calculation shared by checkout, summary and confirmation. */
export function computeQuote(i: QuoteInput) {
	const room = i.rooms.find((r) => r.id === i.roomId) ?? null;
	const plan = i.plans.find((p) => p.id === i.planId && (!p.room_id || p.room_id === i.roomId)) ?? null;
	const nights = nightsBetween(i.stay.checkIn, i.stay.checkOut);
	const adults = toCount(i.stay.guests, 1);
	const children = i.property.children_allowed ? toCount(i.stay.children) : 0;
	const guestCount = adults + children;
	const nightly = Math.max(0, Number(room ? room.base_price : i.property.price_per_night) + Number(plan?.price_adjustment ?? 0));
	const roomTotal = nights * nightly;
	const extras: BookingExtra[] = i.offers
		.filter((o) => i.extraIds.includes(o.id))
		.map((o) => ({ id: o.id, name: o.name, price: Number(o.price), unit: o.price_unit, total: offerTotal(o, nights, guestCount) }));
	const extrasTotal = extras.reduce((s, x) => s + x.total, 0);
	const meal = mealOptions(i.property).find((m) => m.id === i.mealPlan) ?? null;
	const mealSum = meal ? mealTotal(meal.price, nights, adults, children, i.property.meal_child_percent) : 0;
	const subtotal = Math.round((roomTotal + extrasTotal + mealSum) * 100) / 100;
	const loyaltyPercent = Math.max(0, Math.min(50, Number(i.loyaltyPercent ?? 0)));
	const loyaltyDiscount = Math.round(subtotal * loyaltyPercent) / 100;
	const total = Math.round((subtotal - loyaltyDiscount) * 100) / 100;
	const deposit = i.property.deposit_percent > 0 ? Math.round(total * i.property.deposit_percent) / 100 : 0;
	return { room, plan, nights, adults, children, guestCount, nightly, roomTotal, extras, extrasTotal, meal, mealSum, subtotal, loyaltyPercent, loyaltyDiscount, total, deposit };
}

export type Quote = ReturnType<typeof computeQuote>;

const ISO = /^\d{4}-\d{2}-\d{2}$/;

export function stayToQuery(stay: Stay, roomId = ''): string {
	const p = new URLSearchParams();
	if (stay.checkIn) p.set('anreise', stay.checkIn);
	if (stay.checkOut) p.set('abreise', stay.checkOut);
	p.set('erwachsene', String(toCount(stay.guests, 1)));
	if (toCount(stay.children) > 0) p.set('kinder', String(toCount(stay.children)));
	if (roomId) p.set('zimmer', roomId);
	return p.toString();
}

export function stayFromQuery(p: URLSearchParams): { stay: Stay; roomId: string } | null {
	const checkIn = p.get('anreise') ?? '';
	const checkOut = p.get('abreise') ?? '';
	if (!checkIn && !checkOut && !p.get('erwachsene')) return null;
	return {
		stay: {
			checkIn: ISO.test(checkIn) ? checkIn : '',
			checkOut: ISO.test(checkOut) && checkOut > checkIn ? checkOut : '',
			guests: String(toCount(p.get('erwachsene') ?? '2', 1)),
			children: String(toCount(p.get('kinder') ?? '0')),
		},
		roomId: p.get('zimmer') ?? '',
	};
}

import { propertyPath } from '@/lib/property-paths';
export { propertyPath };

/** Paths of hotel page and checkout – without prefix when the hotel runs on its own domain. */
export function hotelPaths(slug: string, onDomain: boolean, businessType?: string | null) {
	const base = onDomain ? '' : propertyPath(slug, businessType);
	return { hotel: base || '/', checkout: `${base}/buchen`, wellness: `${base}/wellness`, reserved: `${base}/reserviert` };
}
