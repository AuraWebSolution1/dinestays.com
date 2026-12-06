import { BadgeCheck, CalendarCheck, Globe, KeyRound, LayoutDashboard, Mail, Palette, ShieldCheck, UserPlus, Wallet } from 'lucide-react';
import type { CSSProperties } from 'react';
import { SectionHeading } from '@/components/SectionHeading';

const features = [
{
  icon: CalendarCheck,
  title: 'Live-Verfügbarkeit & Buchungsmaske',
  text: 'Gäste wählen Zeitraum, Erwachsene und Kinder getrennt, Zimmer, Verpflegung und Extras – mit sofort berechnetem Gesamtpreis. Doppelbuchungen sind ausgeschlossen.'
},
{
  icon: KeyRound,
  title: 'Online-Check-in & -out per QR-Code',
  text: 'Nach Bestätigung erhält jeder Gast einen QR-Code und eine PIN. So funktioniert die Anreise auch ohne besetzte Rezeption – ideal für Pensionen und Ferienwohnungen.'
},
{
  icon: Palette,
  title: 'Ihr eigenes Branding',
  text: 'Logo, Farben, Slider-Bilder und Texte pflegen Sie selbst. Gäste sehen Ihr Haus – nicht unsere Plattform.'
},
{
  icon: Globe,
  title: 'Eigene Domain',
  text: 'Verbinden Sie Ihre Wunschdomain. Ihre Hotelseite und die Buchung laufen dann vollständig unter Ihrer Adresse.'
},
{
  icon: Mail,
  title: 'Zuverlässiger E-Mail-Versand',
  text: 'Buchungsbestätigungen, Stornos und Nachrichten werden zentral und zustellsicher versendet – mit Ihrem Namen und Ihrer Antwortadresse.'
},
{
  icon: Wallet,
  title: 'Keine Provision pro Buchung',
  text: 'Gäste buchen direkt bei Ihnen. Sie zahlen keine Vermittlungsgebühr und behalten den vollen Übernachtungspreis.'
},
{
  icon: LayoutDashboard,
  title: 'Alles in einem Unternehmensbereich',
  text: 'Buchungen, Sperrtage, Zimmer, Preise, Angebote, Rechnungen und Gästenachrichten verwalten Sie zentral – auch vom Smartphone.'
},
{
  icon: ShieldCheck,
  title: 'Rechtssicher aufgestellt',
  text: 'Impressum, AGB und Reiserichtlinien pflegen Sie selbst; sie werden automatisch verlinkt und vor der Buchung bestätigt.'
}];


const steps = [
{ icon: UserPlus, title: 'Kostenlos registrieren', text: 'Unternehmenskonto anlegen und Stammdaten Ihres Hauses eintragen – Adresse, Zeiten, Kinderregelung, Transfer und ÖPNV.' },
{ icon: Palette, title: 'Seite gestalten', text: 'Logo und Farben hochladen, Slider-Bilder auswählen, Zimmer, Preise und Verpflegung anlegen sowie Texte wie „Über uns“ und Hausregeln schreiben.' },
{ icon: BadgeCheck, title: 'Steuerdaten hinterlegen & einreichen', text: 'Steuernummer und USt-IdNr. (oder Kleinunternehmer-Hinweis) eintragen. Die USt-IdNr. wird automatisch geprüft, danach reichen Sie Ihre Seite ein.' },
{ icon: ShieldCheck, title: 'Prüfung durch den Betreiber', text: 'Wir prüfen Ihre Angaben manuell. Über Freigabe oder Rückfragen werden Sie per E-Mail informiert – bis dahin ist Ihre Seite nicht öffentlich.' },
{ icon: CalendarCheck, title: 'Live gehen & Buchungen erhalten', text: 'Nach der Freigabe ist Ihre Seite öffentlich, im Buchungsportal sichtbar und Gäste können direkt bei Ihnen buchen.' }];


export function PlatformGuideSection() {
  return (
    <section data-ev-id="ev_4201af11aa" id="funktionen" className="scroll-mt-16 bg-background py-24 lg:py-32" aria-labelledby="guide-title">
			<div data-ev-id="ev_b325c6f3ec" className="mx-auto max-w-7xl px-5 lg:px-8">
				<SectionHeading
          eyebrow="Funktionen im Überblick"
          title="Alles, was Ihr Haus für die Direktbuchung braucht"
          highlight="Direktbuchung braucht"
          intro="Die Plattform ist für kleine und mittlere Häuser gemacht – vom Gasthof bis zum Boutique-Hotel. Sie richten alles selbst ein, ohne Programmierkenntnisse und ohne Wartezeit." />
        
				<ul data-ev-id="ev_3c9be55dec" className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
					{features.map((f, i) =>
          <li data-ev-id="ev_ff08cd0501" key={f.title} style={{ '--reveal-delay': `${i % 4 * 90}ms` } as CSSProperties} className="reveal rounded-lg border border-border p-6 transition hover:border-primary/40">
							<span data-ev-id="ev_7b5f8b34da" className="grid h-11 w-11 place-items-center rounded-md bg-secondary text-primary">
								<f.icon className="h-5 w-5" aria-hidden="true" />
							</span>
							<h3 data-ev-id="ev_0ac516c6e6" className="mt-4 font-heading text-lg font-semibold text-ink">{f.title}</h3>
							<p data-ev-id="ev_114789e8fd" className="mt-1.5 text-sm leading-relaxed text-muted-foreground text-pretty">{f.text}</p>
						</li>
          )}
				</ul>

				<div data-ev-id="ev_868fffb099" className="mt-24 grid gap-12 lg:grid-cols-[1fr_1.4fr] lg:items-start">
					<SectionHeading
            eyebrow="So funktioniert es"
            title="In fünf Schritten zur eigenen Buchungsseite"
            highlight="eigenen Buchungsseite"
            intro="Sie behalten jederzeit die Kontrolle. Jede Hotelseite wird vor der Veröffentlichung geprüft – das schützt Gäste und sorgt für eine vertrauenswürdige Plattform." />
          
					<ol data-ev-id="ev_a4ddd56923" className="flex flex-col gap-4">
						{steps.map((s, i) =>
            <li data-ev-id="ev_9880ed7b39" key={s.title} style={{ '--reveal-delay': `${i * 90}ms` } as CSSProperties} className="reveal flex gap-4 rounded-lg border border-border p-5">
								<span data-ev-id="ev_74d5fcd111" className="grid h-10 w-10 shrink-0 place-items-center rounded-md bg-primary text-white">
									<s.icon className="h-5 w-5" aria-hidden="true" />
								</span>
								<div data-ev-id="ev_e854c40f1b">
									<h3 data-ev-id="ev_ee369026f4" className="font-heading text-lg font-semibold text-ink">
										<span data-ev-id="ev_ce0a1e7cc3" className="sr-only">Schritt {i + 1}: </span>
										{s.title}
									</h3>
									<p data-ev-id="ev_7413ffa4d0" className="mt-1 leading-relaxed text-muted-foreground text-pretty">{s.text}</p>
								</div>
							</li>
            )}
					</ol>
				</div>
			</div>
		</section>);

}