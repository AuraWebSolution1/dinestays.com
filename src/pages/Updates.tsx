import { Link } from 'react-router';
import { Bug, Sparkles, TrendingUp } from 'lucide-react';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { RELEASES, type ChangeType } from '@/lib/changelog';
import { formatDate } from '@/lib/format';
import { useDocumentTitle } from '@/hooks/use-document-title';

const TYPE: Record<ChangeType, {label: string;icon: typeof Bug;cls: string;}> = {
  neu: { label: 'Neu', icon: Sparkles, cls: 'bg-accent/10 text-accent' },
  verbessert: { label: 'Verbessert', icon: TrendingUp, cls: 'bg-secondary text-primary' },
  behoben: { label: 'Behoben', icon: Bug, cls: 'bg-emerald-50 text-emerald-800' }
};

export default function Updates() {
  useDocumentTitle('Updates & Verbesserungen – DineStays');
  return (
    <div data-ev-id="ev_839eb8ce22" className="min-h-screen bg-white font-sans text-ink antialiased">
			<Header />
			<main data-ev-id="ev_de48a94844" className="mx-auto max-w-3xl px-5 py-16 lg:py-24">
				<p data-ev-id="ev_0e34b0ff77" className="text-sm font-semibold text-accent">Änderungsprotokoll</p>
				<h1 data-ev-id="ev_05fce8898a" className="mt-3 font-heading text-4xl font-bold tracking-tight text-balance sm:text-5xl">
					<span data-ev-id="ev_298d7d4dcd" className="text-gradient-flow">Updates</span> & Verbesserungen
				</h1>
				<p data-ev-id="ev_fe7d42be45" className="mt-4 text-lg text-muted-foreground text-pretty">
					Neue Funktionen, Verbesserungen und Fehlerbehebungen der DineStays-Plattform – transparent für alle Hotels und Gäste.
				</p>
				<ol data-ev-id="ev_cb16779e41" className="mt-14 flex flex-col gap-12 border-l-2 border-border pl-6 sm:pl-8">
					{RELEASES.map((r) =>
          <li data-ev-id="ev_5fdd9e2d03" key={r.version} className="relative">
							<span data-ev-id="ev_9ff88a49a2" className="absolute -left-[2.1rem] top-1.5 h-4 w-4 rounded-full border-4 border-white bg-accent ring-2 ring-accent/30 sm:-left-[2.6rem]" aria-hidden="true" />
							<p data-ev-id="ev_681ca44a7e" className="text-sm text-muted-foreground">
								<time data-ev-id="ev_29721994aa" dateTime={r.date}>{formatDate(r.date)}</time> · Version {r.version}
							</p>
							<h2 data-ev-id="ev_0453610c6f" className="mt-1 font-heading text-2xl font-bold">{r.title}</h2>
							<ul data-ev-id="ev_423fcb7cc2" className="mt-4 flex flex-col gap-2.5">
								{r.changes.map((c) => {
                const t = TYPE[c.type];
                return (
                  <li data-ev-id="ev_f1f6443b30" key={c.text} className="flex items-start gap-3">
											<span data-ev-id="ev_6cda2f11a5" className={`inline-flex w-28 shrink-0 items-center gap-1.5 rounded px-2 py-0.5 text-xs font-semibold ${t.cls}`}>
												<t.icon className="h-3.5 w-3.5" aria-hidden="true" /> {t.label}
											</span>
											<span data-ev-id="ev_b54da9722f" className="text-ink/85">{c.text}</span>
										</li>);

              })}
							</ul>
						</li>
          )}
				</ol>
				<Link data-ev-id="ev_98b6d21432" to="/" className="mt-16 inline-block font-semibold text-primary hover:underline">
					← Zur Startseite
				</Link>
			</main>
			<Footer />
		</div>);

}