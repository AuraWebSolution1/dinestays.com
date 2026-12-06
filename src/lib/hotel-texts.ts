import { BookOpenText, Navigation, ScrollText } from 'lucide-react';

export type HotelTextKey = 'about_text' | 'arrival_text' | 'house_rules';

export const HOTEL_TEXT_FIELDS: { key: HotelTextKey; label: string; hint: string; placeholder: string; max: number; icon: typeof BookOpenText }[] = [
	{
		key: 'about_text',
		label: 'Über uns',
		hint: 'Wer sind Sie, was macht Ihr Haus besonders?',
		placeholder: 'Seit 1987 führen wir unser Haus als Familienbetrieb …',
		max: 5000,
		icon: BookOpenText,
	},
	{
		key: 'arrival_text',
		label: 'Anreise',
		hint: 'Wegbeschreibung, Parken, Schlüsselübergabe, späte Anreise.',
		placeholder: 'Mit dem Auto: Ausfahrt … Parkplätze finden Sie direkt hinter dem Haus …',
		max: 3000,
		icon: Navigation,
	},
	{
		key: 'house_rules',
		label: 'Hausregeln',
		hint: 'Ruhezeiten, Haustiere, Rauchen, sonstige Regeln.',
		placeholder: 'Nachtruhe ab 22 Uhr. Haustiere auf Anfrage. Rauchen nur auf dem Balkon …',
		max: 3000,
		icon: ScrollText,
	},
];
