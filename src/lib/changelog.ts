export type ChangeType = 'neu' | 'verbessert' | 'behoben';

export interface Release {
	version: string;
	date: string;
	title: string;
	changes: { type: ChangeType; text: string }[];
}

/** Öffentliches Änderungsprotokoll – neueste Version zuerst. */
export const RELEASES: Release[] = [
	{
		version: '1.2.0',
		date: '2026-11-26',
		title: 'Zimmer, Preispläne & Sicherheit',
		changes: [
			{ type: 'neu', text: 'Zimmer und Kategorien mit eigenen Bildern, Kapazität und Preisen verwalten' },
			{ type: 'neu', text: 'Preispläne (z. B. Flex mit Frühstück, Spartarif) pro Zimmer oder für alle Zimmer' },
			{ type: 'neu', text: 'Angebote & Extras wie Spa, Kulinarik und Erlebnisse – direkt mitbuchbar' },
			{ type: 'neu', text: 'Hero-Slider und Buchungsmaske auf der Hotelseite selbst anpassbar' },
			{ type: 'neu', text: 'Zahlungsarten einzeln zu- und abschaltbar, optionale Anzahlung' },
			{ type: 'neu', text: 'E-Mail-Branding: Absendername, Farben, Logo und Fußzeile für automatische E-Mails' },
			{ type: 'neu', text: 'Zwei-Faktor-Anmeldung mit Sicherheitscode per E-Mail für Gäste und Unternehmen' },
			{ type: 'neu', text: 'Interne Notizen zu Buchungen – nur für das Unternehmen sichtbar' },
			{ type: 'verbessert', text: 'Markenfarben und Logo werden automatisch auf die Hotelseite übertragen' },
			{ type: 'verbessert', text: 'Preisübersicht in der Buchungsmaske mit Extras und Anzahlung' },
		],
	},
	{
		version: '1.1.0',
		date: '2026-11-19',
		title: 'Getrennte Bereiche für Unternehmen und Gäste',
		changes: [
			{ type: 'neu', text: 'Eigene Logins und Dashboards für Unternehmen und Gäste' },
			{ type: 'neu', text: 'Rechnungs-Upload (PDF, PNG, JPG) mit Download im Gastbereich' },
			{ type: 'neu', text: 'Nachrichten zwischen Gast und Unterkunft' },
			{ type: 'neu', text: 'FAQ-Chatbot, vom Unternehmen ein- und ausschaltbar' },
			{ type: 'behoben', text: 'Weiterleitung nach dem Login führt zuverlässig ins richtige Dashboard' },
		],
	},
	{
		version: '1.0.0',
		date: '2026-11-10',
		title: 'Start der Plattform',
		changes: [
			{ type: 'neu', text: 'White-Label-Hotelseiten mit Direktbuchung' },
			{ type: 'neu', text: 'Barrierearme, DSGVO-orientierte Oberfläche auf Deutsch' },
		],
	},
];
