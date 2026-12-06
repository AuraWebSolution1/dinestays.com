import { CalendarDays, Check, MailCheck, MonitorSmartphone } from 'lucide-react';
import mobileImg from '@/assets/generated/mobile-booking.webp';
import { SectionHeading } from '@/components/SectionHeading';
import { BookingCalendar } from '@/components/BookingCalendar';

const points = [
{
  icon: CalendarDays,
  title: 'Echtzeit-Buchungskalender',
  text: 'Verfügbarkeiten, Saisonpreise und Mindestaufenthalte übersichtlich auf einen Blick.'
},
{
  icon: MonitorSmartphone,
  title: 'Nahtlose Buchungsmaske',
  text: 'Intuitiv auf Desktop, Tablet und Smartphone – für maximale Abschlussraten.'
},
{
  icon: MailCheck,
  title: 'Automatisierte E-Mails',
  text: 'Bestätigungen, Stornierungen und Gästeinfos über den eigenen Mailserver – im Branding Ihres Hotels.'
}];


export function BookingSection() {
  return (
    <section data-ev-id="ev_e0c1a96722" id="buchung" className="scroll-mt-16 bg-muted py-24 lg:py-32">
			<div data-ev-id="ev_7ee40bacc8" className="mx-auto max-w-7xl px-5 lg:px-8">
				<SectionHeading
          eyebrow="Buchungssystem & Kalender"
          title="Mehr Direktbuchungen – ohne hohe Provisionen an Drittportale"
          highlight="Mehr Direktbuchungen"
          intro="Ihr Buchungssystem arbeitet rund um die Uhr. Testen Sie den Kalender: Saisonpreise, belegte Tage und Mindestaufenthalte werden live berücksichtigt." />
        

				<div data-ev-id="ev_3ee8692d52" className="mt-14 grid gap-8 lg:grid-cols-12">
					<div data-ev-id="ev_2ce64a0544" className="lg:col-span-7">
						<BookingCalendar />
					</div>

					<div data-ev-id="ev_2e59cdc6fd" className="flex flex-col gap-8 lg:col-span-5">
						<ul data-ev-id="ev_131af78cfd" className="flex flex-col gap-6">
							{points.map((p) =>
              <li data-ev-id="ev_7e65ff6c6b" key={p.title} className="flex gap-4">
									<span data-ev-id="ev_2efecf5eaf" className="grid h-11 w-11 shrink-0 place-items-center rounded-md bg-card text-primary shadow-sm ring-1 ring-border">
										<p.icon className="h-5 w-5" aria-hidden="true" />
									</span>
									<div data-ev-id="ev_e7b89bdedd">
										<h3 data-ev-id="ev_a3f69a7b22" className="font-heading text-lg font-semibold text-ink">{p.title}</h3>
										<p data-ev-id="ev_34c262fc2b" className="mt-1 leading-relaxed text-muted-foreground text-pretty">{p.text}</p>
									</div>
								</li>
              )}
						</ul>

						<div data-ev-id="ev_d5e251d5e3" className="relative mt-auto">
							<img data-ev-id="ev_e5b38bd606"
              src={mobileImg}
              width={1280}
              height={1024}
              alt="Gast bucht per Smartphone auf einer Hotelterrasse"
              className="h-72 w-full rounded-xl object-cover"
              loading="lazy" />
              
							<div data-ev-id="ev_6fe4da74f9" className="absolute -bottom-6 right-4 w-[min(18rem,85%)] overflow-hidden rounded-lg border border-border bg-card shadow-2xl shadow-black/40">
								<div data-ev-id="ev_0122d3d41a" className="flex items-center justify-between bg-primary px-4 py-2.5 text-white">
									<span data-ev-id="ev_f20779a5a5" className="font-heading text-sm font-bold">Hotel Alpenglanz</span>
									<MailCheck className="h-4 w-4 text-accent" aria-hidden="true" />
								</div>
								<div data-ev-id="ev_201972efa5" className="p-4 text-sm">
									<p data-ev-id="ev_ac78a3d549" className="font-semibold text-ink">Ihre Buchung ist bestätigt</p>
									<p data-ev-id="ev_18c603cf4d" className="mt-1 text-muted-foreground">Liebe Frau Berger, wir freuen uns auf Ihren Besuch vom 18. bis 21. Dezember.</p>
									<p data-ev-id="ev_327b67007c" className="mt-3 flex items-center gap-1.5 text-xs font-medium text-emerald-400">
										<Check className="h-3.5 w-3.5" aria-hidden="true" /> Anzahlung erhalten · Anreiseinfos anbei
									</p>
								</div>
							</div>
						</div>
					</div>
				</div>
			</div>
		</section>);

}