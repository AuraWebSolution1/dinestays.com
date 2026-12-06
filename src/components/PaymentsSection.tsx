import { Boxes, CreditCard, Landmark, Plug, ServerCog, Wallet } from 'lucide-react';
import { SectionHeading } from '@/components/SectionHeading';

const providers = [
{ icon: CreditCard, name: 'Kreditkarte' },
{ icon: Wallet, name: 'PayPal' },
{ icon: Wallet, name: 'Klarna' },
{ icon: Landmark, name: 'SEPA-Lastschrift' }];


const integrations = [
{ icon: Boxes, title: 'Channel-Manager', text: 'Verfügbarkeiten und Preise synchron über alle Kanäle.' },
{ icon: ServerCog, title: 'PMS-Systeme', text: 'Buchungen fließen direkt in Ihr Property Management System.' },
{ icon: Plug, title: 'Externe Tools', text: 'Buchhaltung, CRM, Newsletter – per offener API verknüpft.' }];


export function PaymentsSection() {
  return (
    <section data-ev-id="ev_06240a5a01" id="schnittstellen" className="scroll-mt-16 bg-night py-24 text-white lg:py-32">
			<div data-ev-id="ev_9aaca205db" className="mx-auto max-w-7xl px-5 lg:px-8">
				<SectionHeading
          light
          eyebrow="Zahlungen & Schnittstellen"
          title="Maximale Flexibilität durch moderne API-Architektur"
          highlight="moderne API-Architektur"
          intro="Sofortige Online-Zahlungen und Anzahlungen, nahtlos verbunden mit den Systemen, die Sie bereits nutzen." />
        

				<div data-ev-id="ev_ce8352f44d" className="mt-14 grid gap-8 lg:grid-cols-2">
					<div data-ev-id="ev_b197266df9" className="flex flex-col gap-6 rounded-xl border border-white/10 bg-white/[0.04] p-6 sm:p-8">
						<div data-ev-id="ev_4ecd7c3d28">
							<h3 data-ev-id="ev_0f26ad03d9" className="font-heading text-xl font-semibold">Sichere Zahlungs-APIs</h3>
							<p data-ev-id="ev_a422b4e90d" className="mt-2 leading-relaxed text-white/65 text-pretty">
								Direkte Anbindung gängiger Zahlungsanbieter – Ihre Gäste zahlen sofort online oder leisten eine Anzahlung, ganz wie
								Sie es festlegen.
							</p>
						</div>
						<ul data-ev-id="ev_614ada111a" className="grid grid-cols-2 gap-3">
							{providers.map((p) =>
              <li data-ev-id="ev_9553b3cbff" key={p.name} className="flex items-center gap-3 rounded-md border border-white/10 bg-white/[0.04] px-4 py-3.5">
									<p.icon className="h-5 w-5 text-accent" aria-hidden="true" />
									<span data-ev-id="ev_80abb57bff" className="text-sm font-medium">{p.name}</span>
								</li>
              )}
						</ul>
						<div data-ev-id="ev_55698246d6" className="mt-auto rounded-lg border border-white/10 bg-card p-5 text-ink">
							<div data-ev-id="ev_eeaf0b2107" className="flex items-center justify-between text-sm">
								<span data-ev-id="ev_d7be3385c3" className="text-muted-foreground">Gesamtpreis (3 Nächte)</span>
								<span data-ev-id="ev_8b6913e66c" className="font-semibold">537,00 €</span>
							</div>
							<div data-ev-id="ev_d648f12942" className="mt-2 flex items-center justify-between text-sm">
								<span data-ev-id="ev_6894603b00" className="text-muted-foreground">Anzahlung heute (30 %)</span>
								<span data-ev-id="ev_986c6e1a4a" className="font-heading text-lg font-bold text-primary">161,10 €</span>
							</div>
							<div data-ev-id="ev_fbe17d2bc7" className="mt-4 h-1.5 overflow-hidden rounded-full bg-muted">
								<div data-ev-id="ev_545a796743" className="h-full w-[30%] rounded-full bg-accent" />
							</div>
							<p data-ev-id="ev_f9227c99d9" className="mt-2 text-xs text-muted-foreground">Restbetrag automatisch 7 Tage vor Anreise</p>
						</div>
					</div>

					<div data-ev-id="ev_51ceb8dcc1" className="flex flex-col gap-6">
						<div data-ev-id="ev_fd1cb2ade3" className="overflow-hidden rounded-xl border border-white/10 bg-[#06050a]">
							<div data-ev-id="ev_a69dfbc3e5" className="flex items-center justify-between border-b border-white/10 px-5 py-3 text-xs text-white/50">
								<span data-ev-id="ev_de9d77feff">Offene REST-API</span>
								<span data-ev-id="ev_2b39ba8537" className="rounded bg-emerald-400/15 px-2 py-0.5 font-medium text-emerald-300">201 Created</span>
							</div>
							<pre data-ev-id="ev_103937ad9f" className="overflow-x-auto p-5 font-mono text-[13px] leading-relaxed text-white/80" aria-label="Beispiel einer API-Anfrage">
								<code data-ev-id="ev_d500a25368">
									<span data-ev-id="ev_4618779f16" className="text-accent">POST</span> /v1/properties/alpenglanz/bookings{'\n'}
									{'{'}
									{'\n'}
									{'  '}
									<span data-ev-id="ev_978aa1837b" className="text-sky-300">"room"</span>: <span data-ev-id="ev_c960319c01" className="text-emerald-300">"doppelzimmer-deluxe"</span>,{'\n'}
									{'  '}
									<span data-ev-id="ev_3557628549" className="text-sky-300">"arrival"</span>: <span data-ev-id="ev_a33ed654f7" className="text-emerald-300">"2026-12-18"</span>,{'\n'}
									{'  '}
									<span data-ev-id="ev_0d4192e80f" className="text-sky-300">"departure"</span>: <span data-ev-id="ev_c7d308d35e" className="text-emerald-300">"2026-12-21"</span>,{'\n'}
									{'  '}
									<span data-ev-id="ev_daa37fbe0a" className="text-sky-300">"payment"</span>: <span data-ev-id="ev_748862d01f" className="text-emerald-300">"paypal"</span>,{'\n'}
									{'  '}
									<span data-ev-id="ev_1e18ef8f4a" className="text-sky-300">"sync"</span>: [<span data-ev-id="ev_e9904b75d4" className="text-emerald-300">"channel-manager"</span>,{' '}
									<span data-ev-id="ev_82402d8bcc" className="text-emerald-300">"pms"</span>]{'\n'}
									{'}'}
								</code>
							</pre>
						</div>

						<ul data-ev-id="ev_bcc0259706" className="grid gap-4 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
							{integrations.map((i) =>
              <li data-ev-id="ev_11fe5c885e" key={i.title} className="rounded-lg border border-white/10 bg-white/[0.04] p-5">
									<i.icon className="h-5 w-5 text-accent" aria-hidden="true" />
									<h3 data-ev-id="ev_13ee9a9219" className="mt-3 font-heading font-semibold">{i.title}</h3>
									<p data-ev-id="ev_4e180e4054" className="mt-1 text-sm leading-relaxed text-white/60">{i.text}</p>
								</li>
              )}
						</ul>
					</div>
				</div>
			</div>
		</section>);

}