import { useState } from 'react';
import { Globe, Lock, MapPin, Navigation, Palette, PenLine } from 'lucide-react';
import roomImg from '@/assets/generated/room.webp';
import guesthouseImg from '@/assets/generated/guesthouse.webp';
import { SectionHeading } from '@/components/SectionHeading';

const brands = [
{
  id: 'alpenglanz',
  name: 'Hotel Alpenglanz',
  tagline: 'Ankommen in den Bergen',
  primary: '#0E3B43',
  accent: '#E86A4F',
  font: "'Schibsted Grotesk', sans-serif",
  domain: 'alpenglanz.dinestays.de'
},
{
  id: 'seehaus',
  name: 'Seehaus Lindner',
  tagline: 'Ihr Logenplatz am See',
  primary: '#1D3557',
  accent: '#D9A441',
  font: "Georgia, 'Times New Roman', serif",
  domain: 'www.seehaus-lindner.de'
},
{
  id: 'olivia',
  name: 'Villa Olivia',
  tagline: 'Ferienwohnungen mit Herz',
  primary: '#3F5232',
  accent: '#C9734A',
  font: "'Inter', sans-serif",
  domain: 'villa-olivia.de'
}];


const features = [
{
  icon: Palette,
  title: '100 % White-Label & Customizing',
  text: 'Vollständige Anpassung von Farben, Schriften, Logos und Bildwelten an Ihr Corporate Design.'
},
{
  icon: Globe,
  title: 'Individuelle Subdomains & Hosting',
  text: 'Schnelles, zuverlässiges Hosting mit sofortiger Bereitstellung unter Ihrer Wunsch-Subdomain oder eigenen Domain.'
},
{
  icon: PenLine,
  title: 'Flexible Text- & Inhaltsverwaltung',
  text: 'Texte, Zimmerbeschreibungen und Angebote lassen sich unkompliziert pflegen und aktualisieren.'
},
{
  icon: MapPin,
  title: 'Standort- & GPS-Integration',
  text: 'Interaktive Karten- und GPS-Anbindung für eine einfache Anreiseplanung Ihrer Gäste.'
}];


export function BrandingSection() {
  const [active, setActive] = useState(brands[0]);

  return (
    <section data-ev-id="ev_8af961e5a1" id="leistungen" className="scroll-mt-16 bg-background py-24 lg:py-32">
			<div data-ev-id="ev_0264d9246e" className="mx-auto max-w-7xl px-5 lg:px-8">
				<SectionHeading
          eyebrow="Landingpage & Branding"
          title="Schlüsselfertige Landingpage – perfekt auf Ihre Marke abgestimmt"
          highlight="Ihre Marke abgestimmt"
          intro="Jede Unterkunft erhält eine hochkonvertierende, moderne Landingpage, die sofort einsatzbereit ist. Probieren Sie es aus: Ein Klick, und die Seite trägt ein anderes Corporate Design." />
        

				<div data-ev-id="ev_78f70cb0df" className="mt-14 grid gap-12 lg:grid-cols-12 lg:items-start">
					<div data-ev-id="ev_99e16519e6" className="lg:col-span-7">
						<div data-ev-id="ev_f52b27162d" role="radiogroup" aria-label="Beispiel-Branding auswählen" className="mb-5 flex flex-wrap gap-2">
							{brands.map((b) => {
                const checked = b.id === active.id;
                return (
                  <button data-ev-id="ev_c823bdbfdf"
                  key={b.id}
                  type="button"
                  role="radio"
                  aria-checked={checked}
                  onClick={() => setActive(b)}
                  className={`flex min-h-11 items-center gap-2.5 rounded-md border px-3.5 py-2 text-sm font-medium transition ${
                  checked ? 'border-primary bg-primary text-white' : 'border-border bg-card text-ink hover:border-primary/50'}`
                  }>
                    
										<span data-ev-id="ev_c916530d26" className="flex" aria-hidden="true">
											<span data-ev-id="ev_d5299a3216" className="h-4 w-4 rounded-full ring-2 ring-white" style={{ background: b.primary }} />
											<span data-ev-id="ev_13e50da052" className="-ml-1.5 h-4 w-4 rounded-full ring-2 ring-white" style={{ background: b.accent }} />
										</span>
										{b.name}
									</button>);

              })}
						</div>

						<div data-ev-id="ev_08245e38c5" className="overflow-hidden rounded-xl border border-border bg-card shadow-xl shadow-black/30" aria-live="polite">
							<div data-ev-id="ev_99baa85800" className="flex items-center gap-3 border-b border-border bg-muted px-4 py-2.5">
								<span data-ev-id="ev_fff6cf7e02" className="flex gap-1.5" aria-hidden="true">
									<span data-ev-id="ev_b53ff97468" className="h-2.5 w-2.5 rounded-full bg-ink/15" />
									<span data-ev-id="ev_5a78e19c83" className="h-2.5 w-2.5 rounded-full bg-ink/15" />
									<span data-ev-id="ev_8d1cfa3276" className="h-2.5 w-2.5 rounded-full bg-ink/15" />
								</span>
								<span data-ev-id="ev_3bff2af98e" className="flex flex-1 items-center gap-1.5 truncate rounded bg-card px-3 py-1 text-xs text-muted-foreground">
									<Lock className="h-3 w-3 shrink-0" aria-hidden="true" />
									{active.domain}
								</span>
							</div>

							<div data-ev-id="ev_daa91c75db" className="relative">
								<img data-ev-id="ev_c80069bee8"
                src={roomImg}
                width={1024}
                height={1280}
                alt="Elegantes Hotelzimmer mit Bergblick"
                className="h-72 w-full object-cover sm:h-80"
                loading="lazy" />
                
								<div data-ev-id="ev_bd34c26cf5"
                className="absolute inset-0 transition-colors duration-500"
                style={{ background: `linear-gradient(90deg, ${active.primary}F2 0%, ${active.primary}B3 45%, ${active.primary}00 100%)` }} />
                
								<div data-ev-id="ev_c741e8a0d8" className="absolute inset-0 flex flex-col justify-between p-6 text-white sm:p-8">
									<div data-ev-id="ev_2159524515" className="flex items-center justify-between">
										<span data-ev-id="ev_3720324528" className="text-lg font-bold" style={{ fontFamily: active.font }}>
											{active.name}
										</span>
										<span data-ev-id="ev_c00bfd52bf" className="hidden gap-5 text-sm text-white/80 sm:flex" aria-hidden="true">
											<span data-ev-id="ev_51603475e7">Zimmer</span>
											<span data-ev-id="ev_d285d27431">Angebote</span>
											<span data-ev-id="ev_3876cbd3dd">Anreise</span>
										</span>
									</div>
									<div data-ev-id="ev_df8f2d7a81" className="max-w-xs">
										<p data-ev-id="ev_fa3e2ad646" className="text-3xl font-bold leading-tight sm:text-4xl" style={{ fontFamily: active.font }}>
											{active.tagline}
										</p>
										<span data-ev-id="ev_7884a13307"
                    className="mt-5 inline-block rounded-md px-5 py-2.5 text-sm font-semibold text-white transition-colors duration-500"
                    style={{ background: active.accent }}>
                      
											Verfügbarkeit prüfen
										</span>
									</div>
								</div>
							</div>

							<div data-ev-id="ev_3e32c0ec86" className="grid grid-cols-3 divide-x divide-border text-sm">
								{[
                ['Einzelzimmer', '89 €'],
                ['Doppelzimmer', '129 €'],
                ['Suite', '219 €']].
                map(([room, price]) =>
                <div data-ev-id="ev_3e8ef04213" key={room} className="px-4 py-4">
										<p data-ev-id="ev_a5a34bfe34" className="text-muted-foreground">{room}</p>
										<p data-ev-id="ev_1fae6fc369" className="mt-0.5 font-semibold" style={{ color: active.accent }}>
											ab {price}
										</p>
									</div>
                )}
							</div>
						</div>
					</div>

					<ul data-ev-id="ev_f38306f13e" className="flex flex-col gap-8 lg:col-span-5 lg:pt-16">
						{features.map((f) =>
            <li data-ev-id="ev_95e4cfd5ac" key={f.title} className="flex gap-4">
								<span data-ev-id="ev_9e7e485d31" className="grid h-11 w-11 shrink-0 place-items-center rounded-md bg-secondary text-primary">
									<f.icon className="h-5 w-5" aria-hidden="true" />
								</span>
								<div data-ev-id="ev_dca59d1c0c">
									<h3 data-ev-id="ev_948ee2cad7" className="font-heading text-lg font-semibold text-ink">{f.title}</h3>
									<p data-ev-id="ev_1ab78df0f5" className="mt-1.5 leading-relaxed text-muted-foreground text-pretty">{f.text}</p>
								</div>
							</li>
            )}
					</ul>
				</div>

				<div data-ev-id="ev_c63a42ead5" className="relative mt-20 overflow-hidden rounded-xl">
					<img data-ev-id="ev_bc5d159db9"
          src={guesthouseImg}
          width={1536}
          height={1024}
          alt="Moderne Ferienunterkunft in einem Bergdorf am Abend"
          className="h-[26rem] w-full object-cover sm:h-[30rem]"
          loading="lazy" />
          
					<div data-ev-id="ev_ce4d76cc6e" className="absolute inset-0 bg-gradient-to-t from-night/90 via-night/40 to-transparent" />
					<div data-ev-id="ev_31560f7488" className="absolute inset-x-0 bottom-0 flex flex-col gap-6 p-6 sm:p-10 lg:flex-row lg:items-end lg:justify-between">
						<div data-ev-id="ev_09013b6433" className="max-w-lg text-white">
							<h3 data-ev-id="ev_3d3259027b" className="font-heading text-2xl font-bold text-balance sm:text-3xl">Gäste finden Sie – auf direktem Weg.</h3>
							<p data-ev-id="ev_f4c87656fe" className="mt-2 text-white/75 text-pretty">
								Interaktive Karte, Routenplanung per GPS und Anreiseinfos direkt auf Ihrer Seite und in jeder Buchungsbestätigung.
							</p>
						</div>
						<div data-ev-id="ev_1cf270dd0e" className="flex w-full max-w-sm items-center gap-4 rounded-lg border border-border bg-card p-4 text-ink shadow-xl">
							<span data-ev-id="ev_45855bdc60" className="grid h-11 w-11 shrink-0 place-items-center rounded-md bg-accent text-white">
								<Navigation className="h-5 w-5" aria-hidden="true" />
							</span>
							<div data-ev-id="ev_7b6dec16ca" className="min-w-0">
								<p data-ev-id="ev_b408552d5a" className="text-sm font-semibold">Route zu Villa Olivia</p>
								<p data-ev-id="ev_12757f0797" className="truncate text-xs text-muted-foreground">47.4210° N, 10.9850° E · 12 Min. vom Bahnhof</p>
							</div>
						</div>
					</div>
				</div>
			</div>
		</section>);

}