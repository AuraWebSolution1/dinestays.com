import { Accessibility, Cookie, FileText, ShieldCheck } from 'lucide-react';
import roomImg from '@/assets/generated/room.webp';
import { SectionHeading } from '@/components/SectionHeading';

const items = [
{
  icon: ShieldCheck,
  title: 'DSGVO-konform',
  text: 'Datensparsame Architektur und verschlüsselte Übertragung – Gästedaten sind bei Ihnen sicher.'
},
{
  icon: Cookie,
  title: 'Cookie-Consent integriert',
  text: 'Rechtskonformes Cookie-Consent-Tool, das sich nahtlos in Ihr Design einfügt.'
},
{
  icon: FileText,
  title: 'Vorbereitete Rechtstexte',
  text: 'Impressum, Datenschutzerklärung und AGB sind vorbereitet und schnell angepasst.'
},
{
  icon: Accessibility,
  title: 'Barrierefrei nach BFSG / WCAG',
  text: 'Plattform und Buchungsmaske sind barrierefrei gestaltet – alle Gäste können uneingeschränkt buchen.'
}];


export function ComplianceSection() {
  return (
    <section data-ev-id="ev_72274b8eee" id="rechtssicherheit" className="scroll-mt-16 bg-background py-24 lg:py-32">
			<div data-ev-id="ev_0e10190b68" className="mx-auto grid max-w-7xl gap-14 px-5 lg:grid-cols-12 lg:items-center lg:px-8">
				<div data-ev-id="ev_1b705b4c08" className="relative hidden lg:col-span-5 lg:block">
					<img data-ev-id="ev_f6cb43ef46"
          src={roomImg}
          width={1024}
          height={1280}
          alt="Elegantes Hotelzimmer mit Bergblick"
          className="aspect-[4/5] w-full rounded-xl object-cover"
          loading="lazy" />
          
					<div data-ev-id="ev_3ef9343da0" className="absolute -right-6 bottom-10 rounded-lg bg-primary p-5 text-white shadow-2xl shadow-primary/30">
						<p data-ev-id="ev_50f71a5ae8" className="font-heading text-3xl font-bold">AA</p>
						<p data-ev-id="ev_2b6efc5a7d" className="mt-1 text-sm text-white/75">WCAG 2.1 Konformitätsziel</p>
					</div>
				</div>

				<div data-ev-id="ev_967cb414f0" className="lg:col-span-7">
					<SectionHeading
            eyebrow="Rechtssicherheit & Barrierefreiheit"
            title="Technisch und rechtlich einwandfrei – nach aktuellen Standards"
            highlight="rechtlich einwandfrei"
            intro="Konzentrieren Sie sich auf Ihre Gäste. Um Datenschutz, Cookie-Management und Barrierefreiheit kümmern wir uns." />
          
					<ul data-ev-id="ev_0615d0b5d5" className="mt-10 grid gap-4 sm:grid-cols-2">
						{items.map((i) =>
            <li data-ev-id="ev_d6cca36524" key={i.title} className="reveal rounded-lg border border-border p-6 transition hover:border-primary/40 hover:shadow-lg hover:shadow-ink/5">
								<span data-ev-id="ev_c48d10a5d4" className="grid h-11 w-11 place-items-center rounded-md bg-secondary text-primary">
									<i.icon className="h-5 w-5" aria-hidden="true" />
								</span>
								<h3 data-ev-id="ev_51760b6087" className="mt-4 font-heading text-lg font-semibold text-ink">{i.title}</h3>
								<p data-ev-id="ev_627efb84b3" className="mt-1.5 leading-relaxed text-muted-foreground text-pretty">{i.text}</p>
							</li>
            )}
					</ul>
				</div>
			</div>
		</section>);

}