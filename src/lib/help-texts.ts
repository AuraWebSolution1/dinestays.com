export interface HelpText {
	title: string;
	intro: string;
	points?: string[];
}

/** Erklärungen je Buchungsschritt (Checkout). */
export const CHECKOUT_HELP: Record<string, HelpText> = {
	zeitraum: {
		title: 'So wählen Sie Ihren Zeitraum',
		intro: 'Wählen Sie An- und Abreise sowie die Anzahl der Erwachsenen und Kinder. Die Verfügbarkeit wird live beim Gastgeber geprüft.',
		points: [
			'Rot markierte Tage im Kalender sind bereits ausgebucht oder vom Gastgeber gesperrt.',
			'Kinder werden getrennt gezählt – bitte geben Sie das Alter an, damit der Preis korrekt berechnet wird.',
			'Ihre Angaben bleiben gespeichert, auch wenn Sie die Seite kurz verlassen.',
		],
	},
	zimmer: {
		title: 'Zimmer und Tarif auswählen',
		intro: 'Hier sehen Sie alle Zimmer, die für Ihren Zeitraum und Ihre Personenzahl frei sind – mit Gesamtpreis für den Aufenthalt.',
		points: [
			'Tarife unterscheiden sich z. B. in Stornobedingungen oder Leistungen.',
			'Ausgegraute Zimmer sind belegt oder für Ihre Personenzahl zu klein.',
		],
	},
	extras: {
		title: 'Verpflegung und Extras',
		intro: 'Ergänzen Sie Ihren Aufenthalt optional um Frühstück, Halbpension oder buchbare Extras des Hauses.',
		points: [
			'Verpflegungspreise gelten pro Person und Nacht.',
			'Sie können diesen Schritt auch überspringen – Extras lassen sich oft noch vor Ort hinzubuchen.',
		],
	},
	gast: {
		title: 'Ihre Daten',
		intro: 'Für die Buchung benötigen Sie ein kostenloses Gastkonto. Darin finden Sie später Buchungsbestätigung, Check-in-Code und Rechnungen.',
		points: [
			'Ihre Daten werden nur an diesen Gastgeber übermittelt.',
			'Wünsche wie späte Anreise oder Allergien können Sie im Feld „Anmerkungen“ angeben.',
		],
	},
	pruefen: {
		title: 'Prüfen und absenden',
		intro: 'Kontrollieren Sie alle Angaben. Mit dem Absenden stellen Sie eine verbindliche Buchungsanfrage direkt beim Gastgeber.',
		points: [
			'Sie erhalten sofort eine Eingangsbestätigung per E-Mail.',
			'Nach Bestätigung durch den Gastgeber erscheinen QR-Code und PIN für den Online-Check-in in Ihrem Buchungsportal.',
			'Bis zum Anreisetag können Sie die Buchung in Ihrem Konto selbst stornieren – es gelten die Bedingungen des Hauses.',
		],
	},
};

/** Hilfetexte im Gastbereich. */
export const GUEST_HELP: Record<string, HelpText> = {
	buchungen: {
		title: 'So nutzen Sie Ihr Buchungsportal',
		intro: 'Hier sehen Sie alle Reisen, die Sie über diese Plattform gebucht haben – bevorstehende oben, vergangene und stornierte darunter.',
		points: [
			'Ist eine Buchung bestätigt, erscheinen QR-Code und PIN. Damit checken Sie vor Ort ohne Rezeption ein und aus.',
			'Bis zum Anreisetag können Sie eine Buchung selbst stornieren und optional einen Grund angeben.',
			'„Angefragt“ bedeutet: Der Gastgeber hat Ihre Anfrage erhalten und bestätigt sie in Kürze.',
		],
	},
	verlauf: {
		title: 'Ihr Buchungsverlauf',
		intro: 'Alle Aufenthalte in Hotels und Ferienwohnungen sowie Ihre Tischreservierungen in Gasthäusern – chronologisch nach Jahren sortiert.',
		points: [
			'Mit den Filtern zeigen Sie nur Hotels, Ferienwohnungen oder Gasthäuser an.',
			'Über „Erneut buchen“ bzw. „Wieder reservieren“ gelangen Sie direkt zur Seite des Gastgebers.',
			'Stornierte Einträge bleiben zur Übersicht sichtbar, zählen aber nicht in Ihre Reisebilanz.',
		],
	},
	kundenkarte: {
		title: 'Ihre digitalen Kundenkarten',
		intro: 'Nach Ihrem ersten abgeschlossenen Aufenthalt oder Restaurantbesuch erhalten Sie bei teilnehmenden Gastgebern automatisch eine Mitgliedskarte.',
		points: [
			'Jeder Check-out bzw. jede abgeschlossene Reservierung zählt als Besuch.',
			'Ist der Stammgast-Rabatt aktiv, wird er bei Online-Buchungen automatisch abgezogen.',
			'Im Gasthaus zeigen Sie die Karte mit QR-Code einfach beim Bezahlen vor.',
		],
	},
	rechnungen: {
		title: 'Ihre Rechnungen',
		intro: 'Rechnungen stellt der jeweilige Gastgeber aus. Sobald eine Rechnung hochgeladen ist, können Sie sie hier jederzeit öffnen und herunterladen.',
		points: ['Fragen zur Rechnung klären Sie am schnellsten über den Bereich „Nachrichten“ direkt mit dem Gastgeber.'],
	},
	nachrichten: {
		title: 'Nachrichten an Gastgeber',
		intro: 'Schreiben Sie direkt mit Ihren Gastgebern – etwa zu Anreisezeit, Parkplatz oder besonderen Wünschen.',
		points: ['Bei neuen Antworten erhalten Sie zusätzlich eine E-Mail.', 'Ein Punkt neben dem Hotelnamen zeigt eine ungelesene Antwort an.'],
	},
};

/** Hilfetexte im Unternehmensbereich – je Reiter. */
export const COMPANY_HELP: Record<string, HelpText> = {
	galerie: {
		title: 'So nutzen Sie die Bildergalerie',
		intro: 'Bis zu 5 Bilder zeigen Interessenten im Buchungsportal, wie Ihre Zimmer, Wohnungen oder Ihre Gaststube aussehen.',
		points: [
			'Bilder hochladen, mit den Pfeilen sortieren und speichern.',
			'Im Portal öffnet ein Klick auf Ihr Kachelbild die Galerie zum Durchblättern.',
			'Entfernte Bilder werden nach dem Speichern endgültig gelöscht.',
		],
	},
	allergene: {
		title: 'So geben Sie Lebensmittelinformationen an',
		intro: 'Nach EU-Lebensmittelinformationsverordnung (LMIV) müssen Gäste über die 14 Hauptallergene informiert werden. Zusätzlich können Sie kennzeichnungspflichtige Zusatzstoffe angeben.',
		points: [
			'Legen Sie jedes Gericht an und haken Sie die enthaltenen Allergene und Zusatzstoffe an.',
			'Gäste sehen die Liste mit Buchstaben/Zahlen und einer Legende in ihrer Sprache auf Ihrer Gasthaus-Seite.',
			'Ausgeblendete Gerichte bleiben gespeichert, erscheinen aber nicht öffentlich.',
		],
	},
	kundenkarte: {
		title: 'So funktioniert die digitale Kundenkarte',
		intro: 'Belohnen Sie Stammgäste mit einem festen Rabatt. Karten und Besuche werden automatisch beim Check-out bzw. bei abgeschlossener Reservierung vergeben.',
		points: [
			'Legen Sie fest, ab wie vielen Besuchen der Rabatt gilt und wie hoch er ist.',
			'Wählen Sie ein Kartendesign – die Vorschau zeigt, wie Gäste die Karte sehen.',
			'Mit der Suche in der Mitgliederliste prüfen Sie vorgezeigte Kundennummern.',
		],
	},
	freigabe: {
		title: 'Warum Steuerdaten und Freigabe?',
		intro: 'Ihre Hotelseite wird erst öffentlich und buchbar, wenn Ihre Steuerdaten vollständig sind und der Betreiber die Seite freigegeben hat.',
		points: [
			'Steuernummer ist Pflicht. Zusätzlich USt-IdNr. – oder Sie kreuzen „Kleinunternehmer (§ 19 UStG)“ an.',
			'Die USt-IdNr. wird automatisch über VIES geprüft, die Steuernummer auf ihr Format.',
			'Über das Ergebnis der Prüfung werden Sie per E-Mail informiert.',
			'Ändern Sie Steuerdaten nach der Freigabe, wird die Seite bis zur erneuten Prüfung offline genommen.',
		],
	},
	buchungen: {
		title: 'Buchungen verwalten',
		intro: 'Alle Anfragen Ihrer Gäste landen hier. Bestätigen Sie neue Anfragen zügig – erst dann erhält der Gast QR-Code und PIN für den Check-in.',
		points: [
			'Stornieren Sie Buchungen mit Angabe eines Grundes – der Gast wird automatisch per E-Mail informiert.',
			'Gäste können bis zum Anreisetag selbst stornieren; Sie sehen das sofort hier.',
		],
	},
	sperrtage: {
		title: 'Sperrtage',
		intro: 'Sperren Sie Tage für Betriebsferien, Renovierungen oder Eigenbelegung. Gesperrte Tage sind auf Ihrer Seite nicht buchbar.',
	},
	zimmer: {
		title: 'Zimmer und Preise',
		intro: 'Legen Sie Zimmerkategorien mit Preis pro Nacht, maximaler Belegung und Anzahl an. Die Live-Verfügbarkeit berechnet sich daraus automatisch.',
		points: ['Tarife (z. B. „Flex“ oder „Spar“) ergänzen den Grundpreis um Auf- oder Abschläge.', 'Inaktive Zimmer werden Gästen nicht angezeigt.'],
	},
	leistungen: {
		title: 'Leistungen des Hauses',
		intro: 'WLAN, Verpflegung, Parken und Online-Check-in steuern, was Gäste auf Ihrer Seite sehen und in der Buchung wählen können.',
		points: ['Verpflegungspreise gelten pro Person und Nacht.', 'Ist der Online-Check-in aktiv, erhalten Gäste nach Bestätigung QR-Code und PIN.'],
	},
	angebote: {
		title: 'Angebote und Extras',
		intro: 'Pauschalen und Zusatzleistungen (z. B. Wellness, Fahrradverleih) erscheinen auf Ihrer Seite und sind im Buchungsschritt „Extras“ wählbar.',
	},
	rechnungen: {
		title: 'Rechnungen',
		intro: 'Laden Sie Rechnungen als PDF zu einer Buchung hoch. Der Gast findet sie anschließend sofort in seinem Buchungsportal.',
	},
	nachrichten: {
		title: 'Nachrichten',
		intro: 'Hier beantworten Sie Fragen Ihrer Gäste. Gäste werden bei Ihrer Antwort automatisch per E-Mail benachrichtigt.',
	},
	design: {
		title: 'Design und Slider',
		intro: 'Logo, Farben und Slider-Bilder bestimmen den Auftritt Ihrer Hotelseite und der Buchungsmaske.',
		points: [
			'Ihr Logo ersetzt im Kopfbereich automatisch das Plattform-Logo.',
			'Slider-Bilder erscheinen groß auf Ihrer Hotelseite und als flacher Streifen in der Buchungsmaske.',
			'Empfohlen: Querformat, mindestens 1920 × 1080 Pixel.',
		],
	},
	lage: {
		title: 'Lage und Karte',
		intro: 'Zeigen Sie Gästen, wo Ihr Haus liegt und was es in der Umgebung gibt – Sehenswürdigkeiten, Restaurants oder Bahnhof.',
	},
	startseite: {
		title: 'Partner-Vorstellung',
		intro: 'Mit Bild und Kurztext stellen Sie Ihr Haus auf der Plattform und im Buchungsportal vor.',
	},
	ausfluege: {
		title: 'Top 10 Ausflugsziele',
		intro: 'Empfehlen Sie Ihren Gästen bis zu 10 Ausflugsziele mit Bild und Beschreibung. Sie erscheinen auf Ihrer Hotelseite und werden automatisch mitübersetzt.',
	},
	support: {
		title: 'Hilfe & Support',
		intro: 'Schritt-für-Schritt-Anleitungen für die wichtigsten Aufgaben. Kommen Sie nicht weiter, erstellen Sie ein Ticket – das DineStays-Team antwortet hier.',
	},
	zahlungen: {
		title: 'Zahlungsarten',
		intro: 'Wählen Sie, welche Zahlungsarten Gäste bei der Buchung angeben können. Die Abrechnung erfolgt direkt zwischen Ihnen und dem Gast.',
	},
	email: {
		title: 'E-Mail-Branding',
		intro: 'Alle E-Mails an Ihre Gäste werden zentral und zuverlässig über die Plattform versendet – mit Ihrem Namen, Logo und Ihrer Antwortadresse.',
		points: ['Antworten der Gäste gehen direkt an Ihre hinterlegte Adresse.'],
	},
	domain: {
		title: 'Eigene Domain',
		intro: 'Verbinden Sie Ihre eigene Domain (z. B. www.ihr-hotel.de). Wir zeigen Ihnen die nötigen DNS-Einträge; nach der Prüfung ist Ihre Seite darüber erreichbar.',
	},
	seo: {
		title: 'Suchmaschinen (SEO)',
		intro: 'Titel und Beschreibung bestimmen, wie Ihre Seite in Google erscheint. Vor der Freigabe ist Ihre Seite grundsätzlich nicht auffindbar.',
	},
	social: {
		title: 'Social Media',
		intro: 'Hinterlegte Profile werden im Footer Ihrer Hotelseite verlinkt.',
	},
	rechtliches: {
		title: 'Rechtstexte',
		intro: 'Impressum ist in Deutschland Pflicht. AGB und Reiserichtlinien müssen Gäste vor der Buchung akzeptieren. Ausgefüllte Texte werden automatisch im Footer verlinkt.',
	},
	texte: {
		title: 'Texte für Ihre Hotelseite',
		intro: 'Erzählen Sie Gästen mehr über Ihr Haus. Ausgefüllte Abschnitte erscheinen automatisch auf Ihrer Hotelseite, leere werden ausgeblendet.',
		points: [
			'„Über uns“: Geschichte, Gastgeber, was Ihr Haus besonders macht.',
			'„Anreise“: Wegbeschreibung, Parken, Schlüsselübergabe, späte Anreise.',
			'„Hausregeln“: Ruhezeiten, Haustiere, Rauchen, Check-in/-out-Zeiten.',
			'Absätze werden übernommen – nutzen Sie Leerzeilen zur Gliederung.',
		],
	},
	sicherheit: {
		title: 'Zwei-Faktor-Anmeldung',
		intro: 'Optional: Schützen Sie Ihr Konto zusätzlich mit einem Code aus einer Authenticator-App. Die Aktivierung ist freiwillig.',
	},
	einstellungen: {
		title: 'Stammdaten',
		intro: 'Name, Adresse, Kontakt, Zeiten, Kinderregelung sowie Transfer und ÖPNV. Diese Angaben erscheinen auf Ihrer Hotelseite und werden vom Chatbot genutzt.',
	},
};
