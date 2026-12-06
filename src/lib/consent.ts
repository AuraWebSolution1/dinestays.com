import { useEffect, useState } from 'react';

/** Cookie / external-content consent, stored only in the visitor's browser. */
export interface Consent {
	/** External services: OpenStreetMap maps and Open-Meteo live weather */
	external: boolean;
	decidedAt: string;
	version: number;
}

const KEY = 'aura-cookie-consent';
const VERSION = 1;
const CHANGE = 'aura-consent-change';
const OPEN = 'aura-consent-open';

export function readConsent(): Consent | null {
	try {
		const raw = localStorage.getItem(KEY);
		if (!raw) return null;
		const c = JSON.parse(raw) as Consent;
		return c.version === VERSION ? c : null;
	} catch {
		return null;
	}
}

export function saveConsent(external: boolean) {
	const c: Consent = { external, decidedAt: new Date().toISOString(), version: VERSION };
	try {
		localStorage.setItem(KEY, JSON.stringify(c));
	} catch {
		/* storage blocked */
	}
	window.dispatchEvent(new CustomEvent(CHANGE));
}

/** Re-open the cookie banner (footer link „Cookie-Einstellungen“). */
export function openCookieSettings() {
	window.dispatchEvent(new CustomEvent(OPEN));
}

export function onCookieSettingsOpen(fn: () => void) {
	window.addEventListener(OPEN, fn);
	return () => window.removeEventListener(OPEN, fn);
}

export function useConsent() {
	const [consent, setConsent] = useState<Consent | null>(() => readConsent());
	useEffect(() => {
		const sync = () => setConsent(readConsent());
		window.addEventListener(CHANGE, sync);
		window.addEventListener('storage', sync);
		return () => {
			window.removeEventListener(CHANGE, sync);
			window.removeEventListener('storage', sync);
		};
	}, []);
	return consent;
}

export type ConsentLang = 'de' | 'en' | 'it' | 'nl';

export function consentLang(): ConsentLang {
	const l = (document.documentElement.lang || navigator.language || 'de').slice(0, 2).toLowerCase();
	return l === 'en' || l === 'it' || l === 'nl' ? l : 'de';
}

export const CONSENT_TEXT: Record<ConsentLang, Record<string, string>> = {
	de: {
		title: 'Cookies & externe Inhalte',
		intro: 'Wir verwenden nur technisch notwendige Speicherungen (Anmeldung, Sprache, Ihre Auswahl). Zwei Funktionen kommen von externen Diensten und werden erst geladen, wenn Sie zustimmen:',
		mapsTitle: 'Karten',
		mapsText: 'zeigen die Lage der Unterkunft und Orte in der Umgebung (OpenStreetMap).',
		weatherTitle: 'Live-Wetter',
		weatherText: 'zeigt das aktuelle Wetter und die Vorhersage am Urlaubsort (Open-Meteo).',
		ipNote: 'Erst nach Ihrer Zustimmung wird Ihre IP-Adresse an diese Dienste übertragen. Ohne Zustimmung sehen Sie an dieser Stelle einen Platzhalter, alles andere funktioniert normal. Sie können Ihre Wahl jederzeit über „Cookie-Einstellungen“ im Seitenfuß ändern.',
		gateMap: 'Hier erscheint eine Karte mit der Lage und Orten in der Umgebung.',
		gateWeather: 'Hier erscheint das Live-Wetter mit Vorhersage für den Ort.',
		gateNote: 'Wird erst nach Ihrer Zustimmung geladen.',
		necessary: 'Notwendig',
		necessaryText: 'Anmeldung, Spracheinstellung, Buchungsvorgang. Immer aktiv.',
		external: 'Externe Inhalte',
		externalText: 'Karten (OpenStreetMap) und Live-Wetter (Open-Meteo).',
		always: 'Immer aktiv',
		acceptAll: 'Alle akzeptieren',
		necessaryOnly: 'Nur notwendige',
		save: 'Auswahl speichern',
		settings: 'Einstellungen',
		privacy: 'Mehr in der Datenschutzerklärung im Seitenfuß.',
		blocked: 'Dieser Inhalt wird von einem externen Dienst geladen.',
		load: 'Inhalt laden',
		link: 'Cookie-Einstellungen',
	},
	en: {
		title: 'Cookies & external content',
		intro: 'We only use technically necessary storage (login, language, your choice). Two features come from external services and are only loaded once you agree:',
		mapsTitle: 'Maps',
		mapsText: 'show where the accommodation is and places nearby (OpenStreetMap).',
		weatherTitle: 'Live weather',
		weatherText: 'shows the current weather and forecast at your destination (Open-Meteo).',
		ipNote: 'Only after your consent is your IP address transmitted to these services. Without consent you see a placeholder instead; everything else works normally. You can change your choice at any time via “Cookie settings” in the footer.',
		gateMap: 'A map with the location and nearby places appears here.',
		gateWeather: 'Live weather with a forecast for this location appears here.',
		gateNote: 'Only loaded after your consent.',
		necessary: 'Necessary',
		necessaryText: 'Login, language setting, booking process. Always active.',
		external: 'External content',
		externalText: 'Maps (OpenStreetMap) and live weather (Open-Meteo).',
		always: 'Always active',
		acceptAll: 'Accept all',
		necessaryOnly: 'Necessary only',
		save: 'Save selection',
		settings: 'Settings',
		privacy: 'More in the privacy policy in the footer.',
		blocked: 'This content is loaded from an external service.',
		load: 'Load content',
		link: 'Cookie settings',
	},
	it: {
		title: 'Cookie e contenuti esterni',
		intro: 'Utilizziamo solo memorizzazioni tecnicamente necessarie (accesso, lingua, la tua scelta). Due funzioni provengono da servizi esterni e vengono caricate solo con il tuo consenso:',
		mapsTitle: 'Mappe',
		mapsText: 'mostrano la posizione della struttura e i luoghi nei dintorni (OpenStreetMap).',
		weatherTitle: 'Meteo in tempo reale',
		weatherText: 'mostra il meteo attuale e le previsioni nella località (Open-Meteo).',
		ipNote: 'Solo dopo il tuo consenso il tuo indirizzo IP viene trasmesso a questi servizi. Senza consenso vedi un segnaposto, tutto il resto funziona normalmente. Puoi modificare la scelta in qualsiasi momento tramite „Impostazioni cookie“ a piè di pagina.',
		gateMap: 'Qui appare una mappa con la posizione e i luoghi nei dintorni.',
		gateWeather: 'Qui appare il meteo in tempo reale con le previsioni per la località.',
		gateNote: 'Caricato solo dopo il tuo consenso.',
		necessary: 'Necessari',
		necessaryText: 'Accesso, lingua, processo di prenotazione. Sempre attivi.',
		external: 'Contenuti esterni',
		externalText: 'Mappe (OpenStreetMap) e meteo in tempo reale (Open-Meteo).',
		always: 'Sempre attivi',
		acceptAll: 'Accetta tutti',
		necessaryOnly: 'Solo necessari',
		save: 'Salva selezione',
		settings: 'Impostazioni',
		privacy: 'Maggiori informazioni nell’informativa sulla privacy a piè di pagina.',
		blocked: 'Questo contenuto viene caricato da un servizio esterno.',
		load: 'Carica contenuto',
		link: 'Impostazioni cookie',
	},
	nl: {
		title: 'Cookies & externe inhoud',
		intro: 'Wij gebruiken alleen technisch noodzakelijke opslag (inloggen, taal, uw keuze). Twee functies komen van externe diensten en worden pas geladen als u toestemming geeft:',
		mapsTitle: 'Kaarten',
		mapsText: 'tonen de ligging van de accommodatie en plekken in de buurt (OpenStreetMap).',
		weatherTitle: 'Live weer',
		weatherText: 'toont het actuele weer en de verwachting op de bestemming (Open-Meteo).',
		ipNote: 'Pas na uw toestemming wordt uw IP-adres aan deze diensten doorgegeven. Zonder toestemming ziet u een plaatshouder, al het andere werkt normaal. U kunt uw keuze altijd wijzigen via „Cookie-instellingen“ onderaan de pagina.',
		gateMap: 'Hier verschijnt een kaart met de ligging en plekken in de buurt.',
		gateWeather: 'Hier verschijnt het live weer met verwachting voor deze plaats.',
		gateNote: 'Wordt pas na uw toestemming geladen.',
		necessary: 'Noodzakelijk',
		necessaryText: 'Inloggen, taalinstelling, boekingsproces. Altijd actief.',
		external: 'Externe inhoud',
		externalText: 'Kaarten (OpenStreetMap) en live weer (Open-Meteo).',
		always: 'Altijd actief',
		acceptAll: 'Alles accepteren',
		necessaryOnly: 'Alleen noodzakelijk',
		save: 'Keuze opslaan',
		settings: 'Instellingen',
		privacy: 'Meer in de privacyverklaring onderaan de pagina.',
		blocked: 'Deze inhoud wordt geladen van een externe dienst.',
		load: 'Inhoud laden',
		link: 'Cookie-instellingen',
	},
};
