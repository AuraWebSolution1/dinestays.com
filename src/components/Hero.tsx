import { useEffect, useState, type CSSProperties } from 'react';
import { AnimatedWords } from '@/components/AnimatedWords';
import auraImg from '@/assets/generated/hero-aura-dashboard.webp';
import heroImg from '@/assets/generated/hero-lobby.webp';
import slideExterior from '@/assets/generated/hero-slide-exterior.webp';
import slideRoom from '@/assets/generated/hero-slide-room.webp';
import { ArrowRight, CalendarCheck, ChevronLeft, ChevronRight, Code2, MailCheck, Pause, Play, Plug, ShieldCheck } from 'lucide-react';

const slides = [
{ src: auraImg, alt: 'Laptop und Smartphone mit Hotel-Buchungsdashboard vor violettem Polarlicht', caption: 'Buchungsplattform & Dashboard' },
{ src: heroImg, alt: 'Moderne Boutique-Hotel-Lobby mit Rezeption und Tablet', caption: 'Rezeption & Verwaltung' },
{ src: slideExterior, alt: 'Boutique-Hotel bei Abendlicht mit einladendem Eingang', caption: 'Hotels & Pensionen' },
{ src: slideRoom, alt: 'Helles, elegantes Hotelzimmer mit Bergblick', caption: 'Zimmer im eigenen Design' }];

const INTERVAL = 6000;

const trust = [
{ icon: Code2, label: '100 % White-Label im eigenen Design', color: 'text-[#2dd4bf]' },
{ icon: ShieldCheck, label: 'DSGVO & WCAG im Blick', color: 'text-[#a78bfa]' },
{ icon: Plug, label: '0 % Provision · API-Anbindungen', color: 'text-[#e879b9]' }];

export function Hero() {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(() => typeof window === 'undefined' || !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [hover, setHover] = useState(false);

  useEffect(() => {
    if (!playing || hover) return;
    const t = window.setTimeout(() => setIndex((i) => (i + 1) % slides.length), INTERVAL);
    return () => window.clearTimeout(t);
  }, [index, playing, hover]);

  const go = (d: number) => setIndex((i) => (i + d + slides.length) % slides.length);
  return (
    <section data-ev-id="ev_01cfd70141" id="top" className="relative overflow-hidden text-white">
			<div data-ev-id="ev_1de0a581f7" className="pointer-events-none absolute -right-32 top-10 h-[34rem] w-[34rem] rounded-full bg-[#8b5cf6]/20 blur-[120px]" aria-hidden="true" />
			<div data-ev-id="ev_989f81df44" className="pointer-events-none absolute -left-40 bottom-0 h-[26rem] w-[26rem] rounded-full bg-[#d6539f]/10 blur-[120px]" aria-hidden="true" />

			<div data-ev-id="ev_1acb1cdd5c" className="relative mx-auto grid max-w-7xl gap-16 px-5 pb-28 pt-16 lg:grid-cols-12 lg:items-center lg:gap-12 lg:px-8 lg:pb-36 lg:pt-28">
				<div data-ev-id="ev_12ff4cb0cc" className="flex flex-col gap-8 lg:col-span-6">
					<p data-ev-id="ev_099a615983" className="inline-flex w-fit items-center gap-2.5 rounded-full border border-white/10 bg-white/[0.03] px-4 py-2 text-sm text-white/80">
						<span data-ev-id="ev_73f95bad91" className="h-2 w-2 rounded-full bg-[#2dd4bf]" aria-hidden="true" />
						White-Label-Plattform für Hotels & Unterkünfte
					</p>
					<h1 data-ev-id="ev_3c95af9e9f" className="font-heading text-[2.75rem] font-extrabold leading-[1.02] tracking-tight text-balance sm:text-6xl lg:text-7xl">
						<AnimatedWords text="Ihre Website. Ihre Direktbuchung. Ihre Marke." highlight="Ihre Marke." highlightClass="text-gradient-flow-light" step={110} />
					</h1>
					<p data-ev-id="ev_bde3a2c872" style={{ '--reveal-delay': '500ms' } as CSSProperties} className="reveal max-w-xl text-lg leading-relaxed text-white/65 text-pretty">
						Mit DineStays erhalten Hotels, Ferienwohnungen und Gastgeber eine schlüsselfertige digitale Infrastruktur – vom
						modernen Webauftritt bis zur vollautomatisierten Direktbuchung. Alles aus einer Hand, rechtssicher und im Corporate Design
						Ihres Hauses.
					</p>
					<div data-ev-id="ev_294afc48eb" className="flex flex-col gap-3 sm:flex-row">
						<a data-ev-id="ev_593f871513" href="#kontakt" className="btn-aura group inline-flex items-center justify-center gap-2 rounded-2xl px-7 py-4 text-base font-semibold">
							Kostenlose Demo anfragen
							<ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
						</a>
						<a data-ev-id="ev_c2d883c98b" href="#buchung" className="inline-flex items-center justify-center rounded-2xl border border-white/10 bg-white/[0.03] px-7 py-4 text-base font-semibold text-white transition hover:border-white/25 hover:bg-white/[0.06]">
							Buchungskalender testen
						</a>
					</div>
					<ul data-ev-id="ev_2d066483d7" className="flex flex-wrap gap-x-8 gap-y-3 pt-2 text-sm text-white/60">
						{trust.map(({ icon: Icon, label, color }) =>
            <li data-ev-id="ev_7d9d6e34a1" key={label} className="flex items-center gap-2">
								<Icon className={`h-4 w-4 ${color}`} aria-hidden="true" /> {label}
							</li>
            )}
					</ul>
				</div>

				<div data-ev-id="ev_89cc9810f2" className="relative lg:col-span-6">
					<div data-ev-id="ev_70c10c4ebc" className="rounded-3xl bg-gradient-to-br from-[#2dd4bf]/50 via-[#8b5cf6]/30 to-[#d6539f]/70 p-px shadow-2xl shadow-[#8b5cf6]/20">
						<div data-ev-id="ev_b4bedee96d"
            className="relative overflow-hidden rounded-[calc(1.5rem-1px)] bg-[#0a0910]"
            role="region"
            aria-roledescription="Karussell"
            aria-label="Bilder aus der Praxis"
            onMouseEnter={() => setHover(true)}
            onMouseLeave={() => setHover(false)}
            onFocus={() => setHover(true)}
            onBlur={() => setHover(false)}>
							<div data-ev-id="ev_7ee42ada72" className="relative aspect-[3/2]">
								{slides.map((s, i) =>
                <img data-ev-id="ev_7d827f0abf"
                key={s.src}
                src={s.src}
                alt={s.alt}
                aria-hidden={i !== index}
                width={1536}
                height={1024}
                loading={i === 0 ? 'eager' : 'lazy'}
                fetchPriority={i === 0 ? 'high' : 'auto'}
                className={`absolute inset-0 h-full w-full object-cover transition-all duration-1000 ease-out motion-reduce:transition-none ${
                i === index ? 'scale-100 opacity-100' : 'scale-105 opacity-0'}`
                } />
                )}
								<div data-ev-id="ev_34740b2e54" className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/70 to-transparent" aria-hidden="true" />
							</div>

							<div data-ev-id="ev_668cdad053" className="absolute inset-x-0 bottom-0 flex items-center justify-end gap-3 p-4 sm:justify-between">
								<p data-ev-id="ev_b8c585af19" className="hidden text-sm font-semibold text-white sm:block" aria-live="polite">
									<span data-ev-id="ev_1810c3e24c" className="sr-only">Bild {index + 1} von {slides.length}: </span>{slides[index].caption}
								</p>
								<div data-ev-id="ev_307d93f052" className="flex items-center gap-1">
									<button data-ev-id="ev_b5e64f7e4c" type="button" onClick={() => go(-1)} aria-label="Vorheriges Bild" className="grid h-9 w-9 place-items-center rounded-xl bg-white/10 text-white backdrop-blur transition hover:bg-white/25">
										<ChevronLeft className="h-5 w-5" aria-hidden="true" />
									</button>
									<button data-ev-id="ev_b9ca57090c" type="button" onClick={() => setPlaying((p) => !p)} aria-label={playing ? 'Automatischen Wechsel anhalten' : 'Automatischen Wechsel starten'} className="grid h-9 w-9 place-items-center rounded-xl bg-white/10 text-white backdrop-blur transition hover:bg-white/25">
										{playing ? <Pause className="h-4 w-4" aria-hidden="true" /> : <Play className="h-4 w-4" aria-hidden="true" />}
									</button>
									<button data-ev-id="ev_3200de03c1" type="button" onClick={() => go(1)} aria-label="Nächstes Bild" className="grid h-9 w-9 place-items-center rounded-xl bg-white/10 text-white backdrop-blur transition hover:bg-white/25">
										<ChevronRight className="h-5 w-5" aria-hidden="true" />
									</button>
								</div>
							</div>

							<div data-ev-id="ev_c9a481b280" className="absolute inset-x-4 top-4 flex gap-1.5" aria-hidden="true">
								{slides.map((s, i) =>
                <button data-ev-id="ev_a8dfa4c108" key={s.src} type="button" tabIndex={-1} onClick={() => setIndex(i)} className="h-1 flex-1 overflow-hidden rounded-full bg-white/20">
										<span data-ev-id="ev_775aeecaf9"
                  className={`block h-full bg-gradient-to-r from-[#a78bfa] to-[#e879b9] ${i <= index ? 'w-full' : 'w-0'}`}
                  style={i === index && playing && !hover ? { animation: `hero-progress ${INTERVAL}ms linear` } : undefined} />
									</button>
                )}
							</div>
							<style data-ev-id="ev_1c3c89b3af">{`@keyframes hero-progress{from{width:0}to{width:100%}}`}</style>
						</div>
					</div>

					<div data-ev-id="ev_6048ebc83b" className="absolute -bottom-14 left-3 w-[min(19rem,88%)] rounded-2xl border border-white/10 bg-card/95 p-5 text-ink shadow-2xl shadow-black/50 backdrop-blur sm:left-6 lg:-left-8">
						<p data-ev-id="ev_a836616506" className="text-xs font-medium text-muted-foreground">Hotel Alpenglanz · Direktbuchung</p>
						<p data-ev-id="ev_08d7066f9c" className="mt-1 font-heading text-lg font-bold">Doppelzimmer Deluxe</p>
						<div data-ev-id="ev_38ade34926" className="mt-4 grid grid-cols-2 gap-2 text-sm">
							<div data-ev-id="ev_bad98f4da9" className="rounded-xl border border-border px-3 py-2">
								<p data-ev-id="ev_119477d1ad" className="text-xs text-muted-foreground">Anreise</p>
								<p data-ev-id="ev_04758c80e9" className="font-semibold">Fr, 18.12.</p>
							</div>
							<div data-ev-id="ev_cd6f27d32b" className="rounded-xl border border-border px-3 py-2">
								<p data-ev-id="ev_676ed139ee" className="text-xs text-muted-foreground">Abreise</p>
								<p data-ev-id="ev_771c993e94" className="font-semibold">Mo, 21.12.</p>
							</div>
						</div>
						<div data-ev-id="ev_29ea33dadb" className="mt-4 flex items-end justify-between">
							<span data-ev-id="ev_fdb31e7fe2" className="text-sm text-muted-foreground">3 Nächte</span>
							<span data-ev-id="ev_c94e8b2df3" className="font-heading text-xl font-bold">537 €</span>
						</div>
						<div data-ev-id="ev_1444a5944a" className="btn-aura mt-3 rounded-xl py-2.5 text-center text-sm font-semibold">Jetzt direkt buchen</div>
					</div>

					<div data-ev-id="ev_f2fb4a7831" className="absolute -right-2 -top-6 hidden items-center gap-3 rounded-2xl border border-white/10 bg-card/95 px-4 py-3 text-ink shadow-xl shadow-black/40 backdrop-blur sm:flex lg:-right-6">
						<span data-ev-id="ev_d5bff2b4c2" className="grid h-10 w-10 place-items-center rounded-xl bg-[#2dd4bf]/15 text-[#2dd4bf]">
							<CalendarCheck className="h-5 w-5" aria-hidden="true" />
						</span>
						<div data-ev-id="ev_e5324fa35d">
							<p data-ev-id="ev_f820168dda" className="text-sm font-semibold">Buchung bestätigt</p>
							<p data-ev-id="ev_7f87c0b651" className="flex items-center gap-1 text-xs text-muted-foreground">
								<MailCheck className="h-3.5 w-3.5" aria-hidden="true" /> E-Mail im Hotel-Design versendet
							</p>
						</div>
					</div>
				</div>
			</div>
		</section>);

}