/**
 * Ferienwohnungen: Hotel-Begriffe der öffentlichen Seiten werden auf Wohnungs-Begriffe umgeschrieben.
 * Schlüssel = deutscher Hotel-Text, Wert = deutscher Ferienwohnungs-Text.
 */
export const APARTMENT_TERMS: Record<string, string> = {
	'Zimmer': 'Wohnung',
	'Alle Zimmer': 'Alle Wohnungen',
	'Zimmer & Preise': 'Apartments & Preise',
	'Zimmer wählen': 'Wohnung wählen',
	'Dieses Zimmer wählen': 'Diese Wohnung wählen',
	'Bitte wählen Sie ein Zimmer.': 'Bitte wählen Sie eine Wohnung.',
	'Dieses Zimmer bietet Platz für maximal {n} Personen (inkl. Kinder).': 'Diese Wohnung bietet Platz für maximal {n} Personen (inkl. Kinder).',
	'Zimmerpreis ohne Zusatzleistungen': 'Wohnungspreis ohne Zusatzleistungen',
	'Für {party} · {nights}. Belegte Zimmer sind ausgegraut.': 'Für {party} · {nights}. Belegte Wohnungen sind ausgegraut.',
	'Zeitraum, Zimmer, Verpflegung, Daten, Übersicht': 'Zeitraum, Wohnung, Verpflegung, Daten, Übersicht',
	'Zur Hotelseite': 'Zur Ferienwohnung',
	'Hotel': 'Ferienwohnung',
	'{name} – Direkt buchen': '{name} – Ferienwohnung direkt buchen',
	'Rechnung, Widerrufsbelehrung und Hotelrichtlinie wurden als PDF an {email} gesendet. QR-Code und PIN für den Check-in finden Sie in Ihrem Buchungsportal.':
		'Rechnung, Widerrufsbelehrung und Hausordnung wurden als PDF an {email} gesendet. QR-Code und PIN für den Check-in finden Sie in Ihrem Buchungsportal.',
	'Schön, dass Sie da sind. Buchen Sie Ihren Aufenthalt im {name} direkt und ohne Umwege.':
		'Schön, dass Sie da sind. Buchen Sie Ihre Ferienwohnung {name} direkt beim Gastgeber – ohne Umwege.',
};

/** Übersetzungen der Ferienwohnungs-Texte: [Deutsch, English, Italiano, Nederlands]. */
export const APARTMENT_DICT_ROWS: [string, string, string, string][] = [
	['Wohnung', 'Apartment', 'Appartamento', 'Appartement'],
	['Alle Wohnungen', 'All apartments', 'Tutti gli appartamenti', 'Alle appartementen'],
	['Apartments & Preise', 'Apartments & prices', 'Appartamenti e prezzi', 'Appartementen & prijzen'],
	['Wohnung wählen', 'Choose apartment', 'Scegli l’appartamento', 'Kies appartement'],
	['Diese Wohnung wählen', 'Choose this apartment', 'Scegli questo appartamento', 'Kies dit appartement'],
	['Bitte wählen Sie eine Wohnung.', 'Please choose an apartment.', 'Scegli un appartamento.', 'Kies een appartement.'],
	['Diese Wohnung bietet Platz für maximal {n} Personen (inkl. Kinder).', 'This apartment sleeps up to {n} people (incl. children).', 'Questo appartamento ospita al massimo {n} persone (bambini inclusi).', 'Dit appartement biedt plaats aan maximaal {n} personen (incl. kinderen).'],
	['Wohnungspreis ohne Zusatzleistungen', 'Apartment price without extras', 'Prezzo dell’appartamento senza servizi extra', 'Appartementprijs zonder extra’s'],
	['Für {party} · {nights}. Belegte Wohnungen sind ausgegraut.', 'For {party} · {nights}. Booked apartments are greyed out.', 'Per {party} · {nights}. Gli appartamenti occupati sono in grigio.', 'Voor {party} · {nights}. Bezette appartementen zijn grijs.'],
	['Zeitraum, Wohnung, Verpflegung, Daten, Übersicht', 'Dates, apartment, meals, details, summary', 'Periodo, appartamento, pasti, dati, riepilogo', 'Periode, appartement, maaltijden, gegevens, overzicht'],
	['Zur Ferienwohnung', 'Back to the apartment', 'Torna all’appartamento', 'Naar het vakantieappartement'],
	['Ferienwohnung', 'Holiday apartment', 'Casa vacanze', 'Vakantieappartement'],
	['{name} – Ferienwohnung direkt buchen', '{name} – Book the holiday apartment directly', '{name} – Prenota la casa vacanze direttamente', '{name} – Vakantieappartement direct boeken'],
	['Rechnung, Widerrufsbelehrung und Hausordnung wurden als PDF an {email} gesendet. QR-Code und PIN für den Check-in finden Sie in Ihrem Buchungsportal.', 'Invoice, cancellation policy and house rules have been sent as PDF to {email}. You will find the QR code and PIN for check-in in your booking portal.', 'Fattura, informativa sul recesso e regolamento della casa sono stati inviati in PDF a {email}. QR code e PIN per il check-in sono nel tuo portale prenotazioni.', 'Factuur, herroepingsrecht en huisregels zijn als pdf naar {email} gestuurd. QR-code en pincode voor het inchecken vindt u in uw boekingsportaal.'],
	['Schön, dass Sie da sind. Buchen Sie Ihre Ferienwohnung {name} direkt beim Gastgeber – ohne Umwege.', 'Lovely to have you here. Book your holiday apartment {name} directly with the host – no detours.', 'Benvenuti! Prenota la tua casa vacanze {name} direttamente dal proprietario, senza intermediari.', 'Fijn dat u er bent. Boek uw vakantieappartement {name} direct bij de gastheer – zonder omwegen.'],
	// Startseiten-Ansprache
	['Ihr Zuhause auf Zeit', 'Your home away from home', 'La tua casa lontano da casa', 'Uw thuis voor even'],
	['Ankommen, Koffer abstellen, wohlfühlen: In {name} haben Sie Platz, Ruhe und alles, was Sie für entspannte Ferien brauchen.', 'Arrive, drop your bags, feel at home: at {name} you have space, peace and everything you need for a relaxing holiday.', 'Arriva, posa le valigie e sentiti a casa: da {name} hai spazio, tranquillità e tutto ciò che serve per una vacanza rilassante.', 'Aankomen, koffers neerzetten, thuiskomen: in {name} heeft u ruimte, rust en alles voor een ontspannen vakantie.'],
	['Eigene Küche', 'Your own kitchen', 'Cucina privata', 'Eigen keuken'],
	['Kochen, wann und was Sie möchten.', 'Cook whenever and whatever you like.', 'Cucina quando e cosa vuoi.', 'Koken wanneer en wat u wilt.'],
	['Viel Platz', 'Plenty of space', 'Tanto spazio', 'Veel ruimte'],
	['Wohnen statt nur übernachten.', 'Live in it, don’t just sleep in it.', 'Abitare, non solo pernottare.', 'Wonen in plaats van alleen overnachten.'],
	['Direkt beim Gastgeber', 'Directly with the host', 'Direttamente dal proprietario', 'Direct bij de gastheer'],
	['Ohne Portalgebühren, persönlich betreut.', 'No portal fees, personal service.', 'Senza commissioni, assistenza personale.', 'Zonder portaalkosten, persoonlijk contact.'],
	['Ferienwohnung jetzt buchen', 'Book the apartment now', 'Prenota ora la casa vacanze', 'Boek het appartement nu'],
	['Apartments ansehen', 'View apartments', 'Vedi gli appartamenti', 'Appartementen bekijken'],
];
