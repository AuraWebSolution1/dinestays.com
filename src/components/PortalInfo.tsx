import { BadgeCheck, CalendarCheck, HandCoins, Info, KeyRound, MessageSquare, Zap } from 'lucide-react';
import type { CSSProperties } from 'react';
import { cardCls } from '@/lib/ui';

const benefits = [
{ icon: HandCoins, title: 'Bester Preis, keine Portalgebühr', text: 'Sie buchen direkt beim Gastgeber. Es fallen keine Vermittlungs- oder Servicegebühren an.' },
{ icon: CalendarCheck, title: 'Live-Verfügbarkeit', text: 'Freie Zimmer werden in Echtzeit aus dem Kalender des Hauses angezeigt – keine Überraschungen.' },
{ icon: KeyRound, title: 'Kontaktloser Check-in', text: 'Nach der Bestätigung erhalten Sie QR-Code und PIN für den Online-Check-in direkt in Ihrem Konto.' },
{ icon: BadgeCheck, title: 'Geprüfte Gastgeber', text: 'Jedes Haus wird vor der Veröffentlichung vom Betreiber geprüft – inklusive Steuer- und Impressumsangaben.' }];


const restaurantBenefits = [
{ icon: HandCoins, title: 'Direkt beim Wirt, ohne Gebühr', text: 'Sie reservieren direkt beim Gasthaus. Für Gäste fallen keine Vermittlungs- oder Servicegebühren an.' },
{ icon: CalendarCheck, title: 'Live-Reservierungskalender', text: 'Freie Tische und Uhrzeiten kommen in Echtzeit aus dem Kalender des Hauses – keine Warteschleife am Telefon.' },
{ icon: Zap, title: 'Sofort bestätigt', text: 'Solange Plätze frei sind, ist Ihr Tisch sofort fest reserviert. Die Bestätigung kommt direkt per E-Mail.' },
{ icon: BadgeCheck, title: 'Geprüfte Gasthäuser', text: 'Jedes Gasthaus wird vor der Veröffentlichung vom Betreiber geprüft – inklusive Steuer- und Impressumsangaben.' }];


const cafeBenefits = [
{ icon: HandCoins, title: 'Direkt beim Café, ohne Gebühr', text: 'Sie reservieren direkt beim Café. Für Gäste fallen keine Vermittlungs- oder Servicegebühren an.' },
{ icon: CalendarCheck, title: 'Live-Reservierungskalender', text: 'Freie Tische und Uhrzeiten kommen in Echtzeit aus dem Kalender des Cafés – ideal für Frühstück, Brunch oder Kaffee und Kuchen.' },
{ icon: Zap, title: 'Sofort bestätigt', text: 'Solange Plätze frei sind, ist Ihr Tisch sofort fest reserviert. Die Bestätigung kommt direkt per E-Mail.' },
{ icon: BadgeCheck, title: 'Geprüfte Cafés', text: 'Jedes Café wird vor der Veröffentlichung vom Betreiber geprüft – inklusive Steuer- und Impressumsangaben.' }];

/** Einleitung und Vorteile der Direktbuchung oberhalb der Ergebnisliste. */
export function PortalBenefits({ kind = 'stay' }: {kind?: 'stay' | 'restaurant' | 'cafe';}) {
  const list = kind === 'restaurant' ? restaurantBenefits : kind === 'cafe' ? cafeBenefits : benefits;
  const intro = kind === 'cafe' ?
  'Im Portal finden Sie ausgewählte Cafés – vom Kaffeehaus bis zur Konditorei. Wählen Sie oben Datum, Uhrzeit und Personen und reservieren Sie Ihren Tisch in wenigen Klicks.' :
  kind === 'restaurant' ?
  'Im Portal finden Sie ausgewählte Gasthäuser und Wirtschaften – vom Dorfwirt bis zum Biergarten. Wählen Sie oben Datum, Uhrzeit und Personen und reservieren Sie Ihren Tisch in wenigen Klicks.' :
  'Im Buchungsportal finden Sie ausgewählte Partnerhäuser – von der familiengeführten Pension bis zum Stadthotel. Wählen Sie oben Zeitraum und Personen, um freie Unterkünfte mit Gesamtpreis zu sehen.';
  return (
    <section data-ev-id="ev_7e3d397007" aria-labelledby="portal-benefits" className="mb-8">
			<h2 data-ev-id="ev_91becf3fee" id="portal-benefits" className="font-heading text-xl font-semibold">Warum direkt buchen?</h2>
			<p data-ev-id="ev_d08d6ace4f" className="mt-1 max-w-3xl text-sm leading-relaxed text-muted-foreground text-pretty">
				{intro}
			</p>
			<ul data-ev-id="ev_d372069e8e" className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
				{list.map((b, i) =>
        <li data-ev-id="ev_35bebeb43e" key={b.title} style={{ '--reveal-delay': `${i * 90}ms` } as CSSProperties} className={`${cardCls} reveal flex gap-3 p-4`}>
						<b.icon className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
						<div data-ev-id="ev_20e45121ea">
							<h3 data-ev-id="ev_40a50d4b67" className="font-semibold">{b.title}</h3>
							<p data-ev-id="ev_abc4be7137" className="mt-0.5 text-sm leading-relaxed text-muted-foreground text-pretty">{b.text}</p>
						</div>
					</li>
        )}
			</ul>
		</section>);

}

/** Hinweise zum Ablauf unterhalb der Ergebnisliste. */
export function PortalNotes() {
  const notes = [
  'Preise verstehen sich pro Zimmer und Nacht inklusive gesetzlicher Mehrwertsteuer; Verpflegung und Extras wählen Sie im nächsten Schritt.',
  'Kinder werden getrennt von Erwachsenen angegeben. Bis zu welchem Alter ein Kind als Kind gilt, legt jedes Haus selbst fest.',
  'Ihre Buchung ist zunächst eine verbindliche Anfrage. Der Gastgeber bestätigt sie, Sie werden per E-Mail informiert.',
  'Bis zum Anreisetag können Sie Ihre Buchung im Gastbereich selbst stornieren – es gelten die Stornobedingungen des jeweiligen Hauses.'];

  return (
    <section data-ev-id="ev_346b3ca1c8" aria-labelledby="portal-notes" className={`${cardCls} reveal mt-10 grid gap-6 p-6 md:grid-cols-[1fr_1.4fr]`}>
			<div data-ev-id="ev_e355a0a0ac">
				<h2 data-ev-id="ev_be5e391dcc" id="portal-notes" className="flex items-center gap-2 font-heading text-lg font-semibold">
					<Info className="h-5 w-5 text-primary" aria-hidden="true" /> Gut zu wissen
				</h2>
				<p data-ev-id="ev_fdc20fda12" className="mt-2 text-sm leading-relaxed text-muted-foreground text-pretty">
					Fragen vor der Buchung? Auf jeder Hotelseite können Sie dem Gastgeber direkt eine Nachricht schreiben.
				</p>
				<p data-ev-id="ev_58815081cb" className="mt-3 flex items-center gap-2 text-sm font-medium text-primary">
					<MessageSquare className="h-4 w-4" aria-hidden="true" /> Antwort meist innerhalb eines Tages
				</p>
			</div>
			<ul data-ev-id="ev_12ad08b072" className="flex list-disc flex-col gap-2 pl-5 text-sm leading-relaxed text-ink/80">
				{notes.map((n) =>
        <li data-ev-id="ev_14ce698f5f" key={n} className="text-pretty">{n}</li>
        )}
			</ul>
		</section>);

}