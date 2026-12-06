/**
 * FAQ-Chatbot der öffentlichen Seiten (Hotel, Ferienwohnung, Gasthaus).
 * Je Zeile: [Deutsch (Schlüssel), Englisch, Italienisch, Niederländisch]. Platzhalter: {name}
 */
export const CHATBOT_DICT_ROWS: [string, string, string, string][] = [
	// Themen
	['Parkplätze', 'Parking', 'Parcheggio', 'Parkeren'],
	['Check-in / Check-out', 'Check-in / check-out', 'Check-in / check-out', 'Inchecken / uitchecken'],
	['Preise', 'Prices', 'Prezzi', 'Prijzen'],
	['Kontakt', 'Contact', 'Contatti', 'Contact'],
	['Adresse & Anreise', 'Address & directions', 'Indirizzo e come arrivare', 'Adres & route'],
	['Buchen', 'Book', 'Prenotare', 'Boeken'],
	['Öffnungszeiten', 'Opening hours', 'Orari di apertura', 'Openingstijden'],
	['Tisch reservieren', 'Reserve a table', 'Prenota un tavolo', 'Tafel reserveren'],
	['Speisekarte', 'Menu', 'Menù', 'Menukaart'],

	// Oberfläche
	['Hallo! Ich bin der Assistent von {name}. Wobei kann ich helfen?', 'Hello! I am the assistant of {name}. How can I help you?', 'Ciao! Sono l’assistente di {name}. Come posso aiutarti?', 'Hallo! Ik ben de assistent van {name}. Waarmee kan ik u helpen?'],
	['Assistent · antwortet sofort', 'Assistant · replies instantly', 'Assistente · risponde subito', 'Assistent · antwoordt direct'],
	['Chat schließen', 'Close chat', 'Chiudi chat', 'Chat sluiten'],
	['Fragen an {name}? Chat öffnen', 'Questions for {name}? Open chat', 'Domande per {name}? Apri la chat', 'Vragen aan {name}? Chat openen'],
	['Chatverlauf', 'Chat history', 'Cronologia chat', 'Chatgeschiedenis'],
	['Häufige Themen', 'Common topics', 'Argomenti frequenti', 'Veelgestelde onderwerpen'],
	['Frage eingeben', 'Enter your question', 'Scrivi la tua domanda', 'Vraag invoeren'],
	['Senden', 'Send', 'Invia', 'Verzenden'],
	['Assistent: ', 'Assistant: ', 'Assistente: ', 'Assistent: '],
	['Sie: ', 'You: ', 'Tu: ', 'U: '],
	['z. B. Wann haben Sie geöffnet?', 'e.g. When are you open?', 'es. Quando siete aperti?', 'bijv. Wanneer bent u open?'],
	['z. B. Gibt es Parkplätze?', 'e.g. Is there parking?', 'es. C’è un parcheggio?', 'bijv. Is er parkeergelegenheid?'],

	// Antworten
	['Ja, es gibt Parkplätze direkt vor Ort.', 'Yes, there is parking right on site.', 'Sì, c’è un parcheggio direttamente in loco.', 'Ja, er is parkeergelegenheid ter plaatse.'],
	['Leider gibt es keine eigenen Parkplätze vor Ort.', 'Unfortunately there is no private parking on site.', 'Purtroppo non c’è un parcheggio privato in loco.', 'Helaas is er geen eigen parkeergelegenheid ter plaatse.'],
	['Tipp: {text}', 'Tip: {text}', 'Consiglio: {text}', 'Tip: {text}'],
	['Check-in ist ab {from} Uhr möglich, Check-out bis {to} Uhr.', 'Check-in is possible from {from}, check-out until {to}.', 'Il check-in è possibile dalle {from}, il check-out entro le {to}.', 'Inchecken is mogelijk vanaf {from} uur, uitchecken tot {to} uur.'],
	['Übernachtungen beginnen ab {price} pro Nacht. Den genauen Preis sehen Sie im Buchungsformular.', 'Stays start from {price} per night. You will see the exact price in the booking form.', 'I pernottamenti partono da {price} a notte. Il prezzo esatto è indicato nel modulo di prenotazione.', 'Overnachtingen beginnen vanaf {price} per nacht. De exacte prijs ziet u in het boekingsformulier.'],
	['Telefon: {phone}', 'Phone: {phone}', 'Telefono: {phone}', 'Telefoon: {phone}'],
	['E-Mail: {email}', 'Email: {email}', 'E-mail: {email}', 'E-mail: {email}'],
	['Sie erreichen uns so: {list}. Oder nutzen Sie das Kontaktformular auf dieser Seite.', 'You can reach us here: {list}. Or use the contact form on this page.', 'Puoi contattarci così: {list}. Oppure usa il modulo di contatto in questa pagina.', 'U bereikt ons zo: {list}. Of gebruik het contactformulier op deze pagina.'],
	['Nutzen Sie gern das Kontaktformular auf dieser Seite – wir antworten schnellstmöglich.', 'Feel free to use the contact form on this page – we will reply as soon as possible.', 'Usa pure il modulo di contatto in questa pagina – risponderemo il prima possibile.', 'Gebruik gerust het contactformulier op deze pagina – we antwoorden zo snel mogelijk.'],
	['Sie finden uns hier: {address}.', 'You can find us here: {address}.', 'Ci trovi qui: {address}.', 'U vindt ons hier: {address}.'],
	['Die genaue Adresse finden Sie im Seitenfuß.', 'You will find the exact address in the footer.', 'L’indirizzo esatto si trova a piè di pagina.', 'Het exacte adres vindt u onderaan de pagina.'],
	['Mit Bus & Bahn: {text}', 'By public transport: {text}', 'Con i mezzi pubblici: {text}', 'Met het openbaar vervoer: {text}'],
	['Wählen Sie im Buchungsformular auf dieser Seite Ihre Reisedaten und senden Sie die Anfrage. Wir bestätigen sie zeitnah.', 'Choose your travel dates in the booking form on this page and send the request. We will confirm it shortly.', 'Scegli le date del viaggio nel modulo di prenotazione in questa pagina e invia la richiesta. Te la confermeremo a breve.', 'Kies uw reisdata in het boekingsformulier op deze pagina en verstuur de aanvraag. We bevestigen deze snel.'],
	['Die Öffnungszeiten sind noch nicht hinterlegt. Rufen Sie uns gern an.', 'The opening hours have not been added yet. Feel free to call us.', 'Gli orari di apertura non sono ancora stati inseriti. Chiamaci pure.', 'De openingstijden zijn nog niet ingevoerd. Bel ons gerust.'],
	['Ruhetag', 'Closed', 'Giorno di riposo', 'Rustdag'],
	['Heute geöffnet: {hours} Uhr.', 'Open today: {hours}.', 'Aperto oggi: {hours}.', 'Vandaag open: {hours} uur.'],
	['Heute ist Ruhetag.', 'We are closed today.', 'Oggi è giorno di riposo.', 'Vandaag is het rustdag.'],
	['Unsere Zeiten: {list}.', 'Our hours: {list}.', 'I nostri orari: {list}.', 'Onze tijden: {list}.'],
	['Im Bereich „Tisch reservieren“ wählen Sie Datum, Uhrzeit und Personenzahl (bis {max} Personen). Sie sehen sofort, ob noch Plätze frei sind. Größere Gruppen rufen bitte kurz an.', 'In the “Reserve a table” section, choose the date, time and number of guests (up to {max} people). You will see right away whether seats are still available. Larger groups, please give us a quick call.', 'Nella sezione “Prenota un tavolo” scegli data, ora e numero di persone (fino a {max} persone). Vedrai subito se ci sono ancora posti liberi. Per gruppi più numerosi chiamaci, per favore.', 'In het onderdeel „Tafel reserveren” kiest u datum, tijd en aantal personen (tot {max} personen). U ziet meteen of er nog plaatsen vrij zijn. Grotere groepen bellen ons even.'],
	['Online-Reservierungen sind gerade nicht möglich.', 'Online reservations are currently not possible.', 'Al momento le prenotazioni online non sono possibili.', 'Online reserveren is momenteel niet mogelijk.'],
	['Unsere Speise- und Getränkekarte finden Sie auf dieser Seite im Bereich „Speise- & Getränkekarte“ als PDF zum Ansehen.', 'You will find our food and drinks menu as a PDF in the “Food & drinks menu” section on this page.', 'Il nostro menù di cibi e bevande è disponibile in PDF nella sezione “Menù e carta delle bevande” di questa pagina.', 'Onze menu- en drankenkaart vindt u als pdf in het onderdeel „Menu- & drankenkaart” op deze pagina.'],
	['Die Speisekarte ist online noch nicht hinterlegt.', 'The menu is not available online yet.', 'Il menù non è ancora disponibile online.', 'De menukaart staat nog niet online.'],
	['Das kann ich leider nicht beantworten. Wählen Sie ein Thema unten oder schreiben Sie uns über das Kontaktformular.', 'Sorry, I can’t answer that. Choose a topic below or write to us via the contact form.', 'Purtroppo non so rispondere. Scegli un argomento qui sotto oppure scrivici tramite il modulo di contatto.', 'Dat kan ik helaas niet beantwoorden. Kies hieronder een onderwerp of schrijf ons via het contactformulier.'],
];
