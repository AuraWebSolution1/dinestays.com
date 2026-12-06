import { ChevronDown } from 'lucide-react';
import { SectionHeading } from '@/components/SectionHeading';

const faqs = [
{
  q: 'Für welche Unterkünfte eignet sich die Plattform?',
  a: 'Für Hotels, Pensionen, Ferienwohnungen und private Gastgeber – vom einzelnen Apartment bis zum Haus mit vielen Zimmerkategorien.'
},
{
  q: 'Kann ich meine eigene Domain verwenden?',
  a: 'Ja. Ihre Plattform ist sofort unter einer Wunsch-Subdomain erreichbar und kann jederzeit auf Ihre eigene Domain umgestellt werden.'
},
{
  q: 'Fallen Provisionen auf Buchungen an?',
  a: 'Direktbuchungen über Ihre Plattform laufen ohne Provisionen an Drittportale. So bleibt mehr Umsatz bei Ihnen.'
},
{
  q: 'Lässt sich das System mit meinem Channel-Manager oder PMS verbinden?',
  a: 'Ja, über die offene API-Konfiguration verknüpfen wir die Plattform mit bestehenden Channel-Managern, PMS-Systemen und externen Tools.'
},
{
  q: 'Wer kümmert sich um Datenschutz und Barrierefreiheit?',
  a: 'Wir. Cookie-Consent, vorbereitete Rechtstexte und eine barrierefreie Umsetzung nach BFSG / WCAG sind fester Bestandteil der Plattform.'
},
{
  q: 'Kann ich Texte und Angebote selbst ändern?',
  a: 'Ja. Texte, Zimmerbeschreibungen und Angebote pflegen Sie unkompliziert selbst – ganz ohne Programmierkenntnisse.'
}];


export function FaqSection() {
  return (
    <section data-ev-id="ev_9d7c60b0a5" id="faq" className="scroll-mt-16 bg-background py-24 lg:py-32">
			<div data-ev-id="ev_a4b09105fd" className="mx-auto max-w-3xl px-5 lg:px-8">
				<SectionHeading center eyebrow="Häufige Fragen" title="Gut zu wissen" />
				<div data-ev-id="ev_2394fe0d3a" className="mt-12 flex flex-col divide-y divide-border border-y border-border">
					{faqs.map((f) =>
          <details data-ev-id="ev_43f6c452ed" key={f.q} className="group py-1">
							<summary data-ev-id="ev_98c42fb814" className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-4 font-heading text-lg font-semibold text-ink [&::-webkit-details-marker]:hidden">
								{f.q}
								<ChevronDown className="h-5 w-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden="true" />
							</summary>
							<p data-ev-id="ev_5e95815cb0" className="pb-5 pr-8 leading-relaxed text-muted-foreground text-pretty">{f.a}</p>
						</details>
          )}
				</div>
			</div>
		</section>);

}