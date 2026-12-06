import type { Tables } from '@/integrations/supabase/helpers';
import type { TcFn } from '@/contexts/HotelI18nContext';
import type { HelpText } from '@/lib/help-texts';
import type { TFn } from '@/lib/i18n';

type Property = Tables<'properties'>;

/** Hotel texts on the property that can be translated (same list as the translation function). */
export const PROPERTY_TEXT_FIELDS = [
	'tagline', 'description', 'about_text', 'arrival_text', 'house_rules', 'booking_headline', 'booking_info_text', 'booking_cta_label',
	'directions_info', 'parking_info', 'transfer_info', 'public_transport_info', 'wifi_info', 'seo_title', 'seo_description',
	'legal_imprint', 'legal_privacy', 'legal_terms', 'legal_travel_policy', 'legal_withdrawal',
] as const satisfies readonly (keyof Property)[];

export type PropertyTextField = (typeof PROPERTY_TEXT_FIELDS)[number];

export function localizeProperty(p: Property, tc: TcFn): Property {
	const out = { ...p };
	for (const f of PROPERTY_TEXT_FIELDS) out[f] = tc('property', p.id, f, p[f]);
	return out;
}

export function localizeHotel<
	T extends {
		property: Property;
		rooms: Tables<'rooms'>[];
		plans: Tables<'rate_plans'>[];
		offers: Tables<'offers'>[];
		slides: Tables<'property_images'>[];
		places?: Tables<'property_places'>[];
		excursions?: Tables<'property_excursions'>[];
	},
>(data: T, tc: TcFn): T {
	return {
		...data,
		property: localizeProperty(data.property, tc),
		rooms: data.rooms.map((r) => ({ ...r, name: tc('room', r.id, 'name', r.name) ?? r.name, description: tc('room', r.id, 'description', r.description) })),
		plans: data.plans.map((p) => ({ ...p, name: tc('rate_plan', p.id, 'name', p.name) ?? p.name, description: tc('rate_plan', p.id, 'description', p.description) })),
		offers: data.offers.map((o) => ({ ...o, name: tc('offer', o.id, 'name', o.name) ?? o.name, description: tc('offer', o.id, 'description', o.description) })),
		slides: data.slides.map((s) => ({ ...s, title: tc('image', s.id, 'title', s.title), subtitle: tc('image', s.id, 'subtitle', s.subtitle) })),
		...(data.places ? { places: data.places.map((p) => ({ ...p, description: tc('place', p.id, 'description', p.description) })) } : {}),
		...(data.excursions
			? { excursions: data.excursions.map((x) => ({ ...x, title: tc('excursion', x.id, 'title', x.title) ?? x.title, description: tc('excursion', x.id, 'description', x.description) })) }
			: {}),
	};
}

export const translateHelp = (h: HelpText | undefined, t: TFn): HelpText | undefined =>
	h ? { title: t(h.title), intro: t(h.intro), points: h.points?.map((p) => t(p)) } : undefined;

/** "2 Nächte" in the current language */
export const nightsLabel = (n: number, t: TFn) => `${n} ${t(n === 1 ? 'Nacht' : 'Nächte')}`;
