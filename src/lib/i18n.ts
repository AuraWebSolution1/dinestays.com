import { DICT_ROWS } from '@/lib/i18n-dict';
import { RESTAURANT_DICT_ROWS } from '@/lib/i18n-dict-restaurant';
import { APARTMENT_DICT_ROWS } from '@/lib/i18n-dict-apartment';
import { CHATBOT_DICT_ROWS } from '@/lib/i18n-dict-chatbot';
import { FOOD_DICT_ROWS } from '@/lib/i18n-dict-food';
import { TRANSIT_DICT_ROWS } from '@/lib/i18n-dict-transit';

/** Sprachen der Hotelseiten. Deutsch ist immer die Ausgangssprache. */
export type Lang = 'de' | 'en' | 'it' | 'nl';
export type TargetLang = Exclude<Lang, 'de'>;

export const TARGET_LANGS: TargetLang[] = ['en', 'it', 'nl'];

export const LANGUAGES: Record<Lang, { label: string; german: string; short: string; locale: string }> = {
	de: { label: 'Deutsch', german: 'Deutsch', short: 'DE', locale: 'de-DE' },
	en: { label: 'English', german: 'Englisch', short: 'EN', locale: 'en-GB' },
	it: { label: 'Italiano', german: 'Italienisch', short: 'IT', locale: 'it-IT' },
	nl: { label: 'Nederlands', german: 'Niederländisch', short: 'NL', locale: 'nl-NL' },
};

export const isLang = (v: unknown): v is Lang => typeof v === 'string' && v in LANGUAGES;

export type TVars = Record<string, string | number>;
export type TFn = (key: string, vars?: TVars) => string;

export function interpolate(text: string, vars?: TVars) {
	if (!vars) return text;
	return text.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}

/** German → translation maps, built once from the dictionary rows. */
const DICT: Record<TargetLang, Map<string, string>> = { en: new Map(), it: new Map(), nl: new Map() };
// Chatbot rows first, so existing page translations of shared words keep priority
for (const [de, en, it, nl] of [...CHATBOT_DICT_ROWS, ...DICT_ROWS, ...RESTAURANT_DICT_ROWS, ...APARTMENT_DICT_ROWS, ...FOOD_DICT_ROWS, ...TRANSIT_DICT_ROWS]) {
	DICT.en.set(de, en);
	DICT.it.set(de, it);
	DICT.nl.set(de, nl);
}

/** Translates a fixed UI text. The German text is the key; unknown keys fall back to German. */
export function translate(lang: Lang, key: string, vars?: TVars) {
	const text = lang === 'de' ? key : DICT[lang].get(key) ?? key;
	return interpolate(text, vars);
}

export const germanT: TFn = (key, vars) => interpolate(key, vars);

/** Same hash as the translation edge function: SHA-256, first 12 bytes as hex. */
export async function sourceHash(text: string) {
	const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text.trim()));
	return Array.from(new Uint8Array(buf))
		.slice(0, 12)
		.map((b) => b.toString(16).padStart(2, '0'))
		.join('');
}
