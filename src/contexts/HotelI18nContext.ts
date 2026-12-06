import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { LANGUAGES, TARGET_LANGS, germanT, isLang, translate, type Lang, type TFn } from '@/lib/i18n';
import { APARTMENT_TERMS } from '@/lib/i18n-dict-apartment';

export type ContentEntity = 'property' | 'room' | 'rate_plan' | 'offer' | 'place' | 'image' | 'excursion';
export type TcFn = (entity: ContentEntity, id: string, field: string, original: string | null) => string | null;

export interface HotelI18n {
	lang: Lang;
	setLang: (l: Lang) => void;
	/** Languages the visitor can choose (German first). */
	available: Lang[];
	locale: string;
	/** Fixed UI texts */
	t: TFn;
	/** Hotel content (texts written by the hotel) */
	tc: TcFn;
}

const passThrough: TcFn = (_e, _i, _f, original) => original;

const HotelI18nContext = createContext<HotelI18n>({
	lang: 'de',
	setLang: () => {},
	available: ['de'],
	locale: 'de-DE',
	t: germanT,
	tc: passThrough,
});

export const HotelI18nProvider = HotelI18nContext.Provider;

/** Language of the current hotel page. Outside a hotel page it is always German. */
export const useHotelI18n = () => useContext(HotelI18nContext);

const STORAGE_KEY = 'hotel-lang';

function initialLang(available: Lang[]): Lang {
	const fromUrl = new URLSearchParams(window.location.search).get('lang');
	if (isLang(fromUrl) && available.includes(fromUrl)) return fromUrl;
	try {
		const saved = localStorage.getItem(STORAGE_KEY);
		if (isLang(saved) && available.includes(saved)) return saved;
	} catch {
		/* storage blocked */
	}
	const browser = navigator.language?.slice(0, 2).toLowerCase();
	if (isLang(browser) && available.includes(browser)) return browser;
	return 'de';
}

/** Creates the language state for a hotel page; pass the result to <HotelI18nProvider value={…}>. */
export function useHotelI18nState(property: { id: string; languages: string[] | null; business_type?: string | null } | null): HotelI18n {
	const isApartment = property?.business_type === 'apartment';
	const langsKey = (property?.languages ?? []).join(',');
	const available = useMemo<Lang[]>(
		() => ['de', ...TARGET_LANGS.filter((l) => langsKey.split(',').includes(l))],
		[langsKey],
	);
	const [chosen, setChosen] = useState<Lang | null>(null);
	const lang: Lang = chosen && available.includes(chosen) ? chosen : property ? initialLang(available) : 'de';
	const [content, setContent] = useState<Map<string, string>>(() => new Map());
	const propertyId = property?.id ?? '';

	const setLang = useCallback((l: Lang) => {
		setChosen(l);
		try {
			localStorage.setItem(STORAGE_KEY, l);
		} catch {
			/* storage blocked */
		}
	}, []);

	useEffect(() => {
		document.documentElement.lang = lang;
		return () => {
			document.documentElement.lang = 'de';
		};
	}, [lang]);

	useEffect(() => {
		if (!supabase || !propertyId || lang === 'de') {
			setContent(new Map());
			return;
		}
		let active = true;
		supabase
			.from('content_translations')
			.select('entity,entity_id,field,text')
			.eq('property_id', propertyId)
			.eq('lang', lang)
			.then(({ data }) => {
				if (!active) return;
				setContent(new Map((data ?? []).map((r) => [`${r.entity}:${r.entity_id}:${r.field}`, r.text])));
			});
		return () => {
			active = false;
		};
	}, [propertyId, lang]);

	// Ferienwohnungen: Hotel-Begriffe (Zimmer, Hotelseite …) durch Wohnungs-Begriffe ersetzen
	const t = useCallback<TFn>((key, vars) => translate(lang, isApartment ? APARTMENT_TERMS[key] ?? key : key, vars), [lang, isApartment]);
	const tc = useCallback<TcFn>(
		(entity, id, field, original) => {
			if (lang === 'de' || !original?.trim()) return original;
			return content.get(`${entity}:${id}:${field}`) || original;
		},
		[lang, content],
	);

	return useMemo(() => ({ lang, setLang, available, locale: LANGUAGES[lang].locale, t, tc }), [lang, setLang, available, t, tc]);
}
