import { germanT, type TFn } from '@/lib/i18n';
import { Bus, Camera, HeartPulse, MapPin, ShoppingBag, ShoppingCart, Trees, UtensilsCrossed } from 'lucide-react';

export interface PlaceCategory {
	id: string;
	label: string;
	icon: typeof MapPin;
	color: string;
	/** OpenStreetMap tags used for the „nearby“ search */
	osm: [string, string][];
}

export const PLACE_CATEGORIES: PlaceCategory[] = [
	{ id: 'supermarket', label: 'Supermarkt', icon: ShoppingCart, color: '#15803d', osm: [['shop', 'supermarket'], ['shop', 'convenience']] },
	{ id: 'shopping', label: 'Einkaufen', icon: ShoppingBag, color: '#7e22ce', osm: [['shop', 'mall'], ['shop', 'bakery'], ['shop', 'department_store'], ['shop', 'clothes']] },
	{ id: 'sight', label: 'Sehenswürdigkeit', icon: Camera, color: '#c2410c', osm: [['tourism', 'attraction'], ['tourism', 'museum'], ['tourism', 'viewpoint'], ['historic', 'castle'], ['historic', 'monument']] },
	{ id: 'restaurant', label: 'Restaurant & Café', icon: UtensilsCrossed, color: '#b45309', osm: [['amenity', 'restaurant'], ['amenity', 'cafe']] },
	{ id: 'transport', label: 'Bus & Bahn', icon: Bus, color: '#1d4ed8', osm: [['railway', 'station'], ['railway', 'halt'], ['highway', 'bus_stop']] },
	{ id: 'nature', label: 'Natur & Freizeit', icon: Trees, color: '#047857', osm: [['leisure', 'park'], ['natural', 'beach'], ['leisure', 'swimming_pool'], ['natural', 'peak']] },
	{ id: 'health', label: 'Apotheke & Arzt', icon: HeartPulse, color: '#b91c1c', osm: [['amenity', 'pharmacy'], ['amenity', 'doctors'], ['amenity', 'hospital']] },
	{ id: 'other', label: 'Sonstiges', icon: MapPin, color: '#475569', osm: [] },
];

export const categoryOf = (id: string) => PLACE_CATEGORIES.find((c) => c.id === id) ?? PLACE_CATEGORIES[PLACE_CATEGORIES.length - 1];

/** Straight-line distance in km */
export function distanceKm(aLat: number, aLng: number, bLat: number, bLng: number) {
	const R = 6371;
	const dLat = ((bLat - aLat) * Math.PI) / 180;
	const dLng = ((bLng - aLng) * Math.PI) / 180;
	const h = Math.sin(dLat / 2) ** 2 + Math.cos((aLat * Math.PI) / 180) * Math.cos((bLat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
	return 2 * R * Math.asin(Math.sqrt(h));
}

export function formatDistance(km: number, locale = 'de-DE') {
	if (km < 1) return `${Math.max(10, Math.round((km * 1000) / 10) * 10)} m`;
	return `${km.toLocaleString(locale, { maximumFractionDigits: km < 10 ? 1 : 0 })} km`;
}

/** Rough travel time hint like on booking portals */
export function travelHint(km: number, t: TFn = germanT) {
	if (km <= 2.5) return t('ca. {n} Min. zu Fuß', { n: Math.max(1, Math.round((km * 1.25 * 60) / 4.8)) });
	return t('ca. {n} Min. mit dem Auto', { n: Math.max(2, Math.round((km * 1.3 * 60) / 45)) });
}

export interface GeoResult {
	label: string;
	lat: number;
	lng: number;
}

/** Address search via OpenStreetMap Nominatim */
export async function geocode(query: string): Promise<GeoResult[]> {
	const res = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&accept-language=de&q=${encodeURIComponent(query)}`);
	if (!res.ok) throw new Error('Adresssuche nicht verfügbar.');
	const list = (await res.json()) as { display_name: string; lat: string; lon: string }[];
	return list.map((r) => ({ label: r.display_name, lat: Number(r.lat), lng: Number(r.lon) }));
}

export interface NearbyResult extends GeoResult {
	id: string;
	km: number;
}

/** Finds named places of a category around a point (OpenStreetMap Overpass) */
export async function searchNearby(category: PlaceCategory, lat: number, lng: number, radius = 3000): Promise<NearbyResult[]> {
	if (!category.osm.length) return [];
	const parts = category.osm.map(([k, v]) => `nwr["${k}"="${v}"]["name"](around:${radius},${lat},${lng});`).join('');
	const query = `[out:json][timeout:20];(${parts});out center 60;`;
	const res = await fetch('https://overpass-api.de/api/interpreter', { method: 'POST', body: `data=${encodeURIComponent(query)}`, headers: { 'Content-Type': 'application/x-www-form-urlencoded' } });
	if (!res.ok) throw new Error('Umgebungssuche ist gerade nicht verfügbar. Bitte später erneut versuchen.');
	const json = (await res.json()) as { elements: { type: string; id: number; lat?: number; lon?: number; center?: { lat: number; lon: number }; tags?: Record<string, string> }[] };
	const seen = new Set<string>();
	return json.elements
		.map((e) => {
			const pLat = e.lat ?? e.center?.lat;
			const pLng = e.lon ?? e.center?.lon;
			if (pLat == null || pLng == null || !e.tags?.name) return null;
			const street = [e.tags['addr:street'], e.tags['addr:housenumber']].filter(Boolean).join(' ');
			return { id: `${e.type}${e.id}`, label: street ? `${e.tags.name}, ${street}` : e.tags.name, lat: pLat, lng: pLng, km: distanceKm(lat, lng, pLat, pLng), name: e.tags.name };
		})
		.filter((r): r is NearbyResult & { name: string } => !!r && !seen.has(r.name) && !!seen.add(r.name))
		.sort((a, b) => a.km - b.km)
		.slice(0, 12);
}

export const routeUrl = (lat: number, lng: number) => `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
