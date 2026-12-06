import { MessagesSquare, Paintbrush, Rocket } from 'lucide-react';
import managerImg from '@/assets/generated/manager.webp';
import { SectionHeading } from '@/components/SectionHeading';

const steps = [
{
  icon: MessagesSquare,
  title: 'Erstgespräch & Konzept',
  text: 'Wir lernen Ihr Haus, Ihre Zimmer und Ihre Ziele kennen und stimmen den Funktionsumfang ab.'
},
{
  icon: Paintbrush,
  title: 'Branding & Einrichtung',
  text: 'Wir übernehmen Ihr Corporate Design, richten Kalender, Preise, Zahlungen und Schnittstellen ein.'
},
{
  icon: Rocket,
  title: 'Livegang & Betreuung',
  text: 'Ihre Plattform geht unter Ihrer Domain online – inklusive Hosting, Updates und persönlichem Support.'
}];


export function ProcessSection() {
  return (
    <section data-ev-id="ev_406c2a41dc" className="bg-muted py-24 lg:py-32">
			<div data-ev-id="ev_e0d02fd408" className="mx-auto grid max-w-7xl gap-14 px-5 lg:grid-cols-2 lg:items-center lg:px-8">
				<div data-ev-id="ev_fa8e81373e">
					<SectionHeading
            eyebrow="Alles aus einer Hand"
            title="Vom Erstgespräch zur fertigen Buchungsplattform"
            highlight="fertigen Buchungsplattform"
            intro="Sie brauchen kein IT-Team. Wir liefern schlüsselfertig und bleiben Ihr fester Ansprechpartner." />
          
					<ol data-ev-id="ev_6df3b15a79" className="relative mt-10 flex flex-col gap-8 border-l border-border pl-8">
						{steps.map((s) =>
            <li data-ev-id="ev_471bf4293f" key={s.title} className="reveal relative">
								<span data-ev-id="ev_02012e1d2c" className="absolute -left-[3.15rem] grid h-9 w-9 place-items-center rounded-md bg-primary text-white ring-4 ring-muted">
									<s.icon className="h-4 w-4" aria-hidden="true" />
								</span>
								<h3 data-ev-id="ev_bbfca50606" className="font-heading text-lg font-semibold text-ink">{s.title}</h3>
								<p data-ev-id="ev_9a4fc9c45f" className="mt-1 leading-relaxed text-muted-foreground text-pretty">{s.text}</p>
							</li>
            )}
					</ol>
				</div>
				<img data-ev-id="ev_a3fed80d0e"
        src={managerImg}
        width={1280}
        height={1024}
        alt="Hotelmanagerin arbeitet am Laptop"
        className="aspect-[5/4] w-full rounded-xl object-cover"
        loading="lazy" />
        
			</div>
		</section>);

}