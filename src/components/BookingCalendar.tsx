import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Info } from 'lucide-react';

const DAY_MS = 86_400_000;
const WEEKDAYS = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
const fmtMonth = new Intl.DateTimeFormat('de-DE', { month: 'long', year: 'numeric' });
const fmtShort = new Intl.DateTimeFormat('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit' });
const fmtLong = new Intl.DateTimeFormat('de-DE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const eur = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const sameDay = (a: Date | null, b: Date | null) => !!a && !!b && a.getTime() === b.getTime();
const nightsBetween = (a: Date, b: Date) => Math.round((b.getTime() - a.getTime()) / DAY_MS);

function isHighSeason(d: Date) {
  const m = d.getMonth();
  const day = d.getDate();
  return m === 11 && day >= 20 || m === 0 && day <= 6 || m === 6 || m === 7;
}

function isBooked(d: Date) {
  const n = d.getFullYear() * 400 + d.getMonth() * 32 + d.getDate();
  return n * 37 % 23 < 4;
}

function nightlyPrice(d: Date) {
  let p = isHighSeason(d) ? 179 : 129;
  const wd = d.getDay();
  if (wd === 5 || wd === 6) p += 20;
  return p;
}

export function BookingCalendar() {
  const today = useMemo(() => startOfDay(new Date()), []);
  const [view, setView] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [checkIn, setCheckIn] = useState<Date | null>(null);
  const [checkOut, setCheckOut] = useState<Date | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const cells = useMemo(() => {
    const offset = (view.getDay() + 6) % 7;
    const count = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
    const list: (Date | null)[] = Array.from({ length: offset }, () => null);
    for (let i = 1; i <= count; i++) list.push(new Date(view.getFullYear(), view.getMonth(), i));
    return list;
  }, [view]);

  const canPrev = view.getTime() > new Date(today.getFullYear(), today.getMonth(), 1).getTime();
  const picking = !!checkIn && !checkOut;

  const summary = useMemo(() => {
    if (!checkIn || !checkOut) return null;
    const nights = nightsBetween(checkIn, checkOut);
    let total = 0;
    for (let i = 0; i < nights; i++) total += nightlyPrice(addDays(checkIn, i));
    return { nights, total };
  }, [checkIn, checkOut]);

  function select(d: Date) {
    setNotice(null);
    if (!checkIn || checkOut || d <= checkIn) {
      setCheckIn(d);
      setCheckOut(null);
      return;
    }
    for (let x = checkIn; x < d; x = addDays(x, 1)) {
      if (isBooked(x)) {
        setNotice('In diesem Zeitraum ist das Zimmer bereits belegt. Bitte wählen Sie einen neuen Anreisetag.');
        setCheckIn(null);
        setCheckOut(null);
        return;
      }
    }
    const min = isHighSeason(checkIn) ? 3 : 2;
    if (nightsBetween(checkIn, d) < min) {
      setNotice(`Mindestaufenthalt ab diesem Anreisetag: ${min} Nächte.`);
      return;
    }
    setCheckOut(d);
  }

  return (
    <div data-ev-id="ev_60133d86ee" className="rounded-xl border border-border bg-card p-5 shadow-xl shadow-ink/5 sm:p-7">
			<div data-ev-id="ev_44768717f1" className="flex items-start justify-between gap-4">
				<div data-ev-id="ev_9ae32b1bb5">
					<p data-ev-id="ev_139f0da9f0" className="text-sm text-muted-foreground">Live-Demo · Doppelzimmer Deluxe</p>
					<h3 data-ev-id="ev_e4b3268831" className="mt-0.5 font-heading text-xl font-bold capitalize text-ink">{fmtMonth.format(view)}</h3>
				</div>
				<div data-ev-id="ev_9e82b5d53b" className="flex gap-1.5">
					<button data-ev-id="ev_e84fc507da"
          type="button"
          onClick={() => setView(new Date(view.getFullYear(), view.getMonth() - 1, 1))}
          disabled={!canPrev}
          aria-label="Vorheriger Monat"
          className="grid h-11 w-11 place-items-center rounded-md border border-border text-ink transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-35">
            
						<ChevronLeft className="h-5 w-5" />
					</button>
					<button data-ev-id="ev_81166b46b5"
          type="button"
          onClick={() => setView(new Date(view.getFullYear(), view.getMonth() + 1, 1))}
          aria-label="Nächster Monat"
          className="grid h-11 w-11 place-items-center rounded-md border border-border text-ink transition hover:bg-muted">
            
						<ChevronRight className="h-5 w-5" />
					</button>
				</div>
			</div>

			<div data-ev-id="ev_4305636ec8" className="mt-6 grid grid-cols-7 gap-1 text-center text-xs font-semibold text-muted-foreground" aria-hidden="true">
				{WEEKDAYS.map((w) =>
        <span data-ev-id="ev_a78a4033cf" key={w} className="py-1">
						{w}
					</span>
        )}
			</div>

			<div data-ev-id="ev_4acc43622c" className="mt-1 grid grid-cols-7 gap-1" role="group" aria-label={`Verfügbarkeit ${fmtMonth.format(view)}`}>
				{cells.map((d, i) => {
          if (!d) return <span data-ev-id="ev_e694ee21a0" key={`e${i}`} />;
          const past = d < today;
          const booked = isBooked(d);
          const high = isHighSeason(d);
          const asCheckout = picking && checkIn !== null && d > checkIn;
          const disabled = past || booked && !asCheckout;
          const isStart = sameDay(d, checkIn);
          const isEnd = sameDay(d, checkOut);
          const inRange = !!checkIn && !!checkOut && d > checkIn && d < checkOut;
          const selected = isStart || isEnd;

          let cls = 'bg-card text-ink hover:border-primary hover:bg-secondary border-border';
          if (past) cls = 'border-transparent bg-transparent text-ink/25';else
          if (selected) cls = 'border-primary bg-primary text-white';else
          if (inRange) cls = 'border-primary/10 bg-primary/10 text-primary';else
          if (booked && !asCheckout) cls = 'border-transparent bg-muted text-ink/35 line-through';else
          if (booked && asCheckout) cls = 'border-dashed border-border bg-muted text-ink hover:border-primary';

          const status = past ? 'vergangen' : booked ? 'belegt' : `${eur.format(nightlyPrice(d))} pro Nacht`;

          return (
            <button data-ev-id="ev_329e464289"
            key={d.toISOString()}
            type="button"
            disabled={disabled}
            onClick={() => select(d)}
            aria-pressed={selected}
            aria-label={`${fmtLong.format(d)}, ${status}${high && !past ? ', Hochsaison' : ''}${isStart ? ', Anreise' : ''}${
            isEnd ? ', Abreise' : ''}`
            }
            className={`relative flex aspect-square min-h-11 flex-col items-center justify-center rounded-md border text-sm font-semibold transition disabled:cursor-not-allowed sm:aspect-[1/0.9] ${cls}`}>
              
							{high && !past && !selected &&
              <span data-ev-id="ev_d8f23377eb" className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" />
              }
							<span data-ev-id="ev_792b5eb99e">{d.getDate()}</span>
							{!past && !booked &&
              <span data-ev-id="ev_551a4c1234" className={`hidden text-[10px] font-medium sm:block ${selected ? 'text-white/80' : 'text-muted-foreground'}`}>
									{nightlyPrice(d)} €
								</span>
              }
						</button>);

        })}
			</div>

			<ul data-ev-id="ev_05e11811cc" className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground">
				<li data-ev-id="ev_bac2fad6e0" className="flex items-center gap-1.5">
					<span data-ev-id="ev_c625e3bf76" className="h-3 w-3 rounded-sm border border-border bg-card" aria-hidden="true" /> Verfügbar
				</li>
				<li data-ev-id="ev_775b8c691b" className="flex items-center gap-1.5">
					<span data-ev-id="ev_0c1ee4fef3" className="h-3 w-3 rounded-sm bg-muted" aria-hidden="true" /> Belegt
				</li>
				<li data-ev-id="ev_30550a4f6c" className="flex items-center gap-1.5">
					<span data-ev-id="ev_50d52f7a5d" className="h-2 w-2 rounded-full bg-accent" aria-hidden="true" /> Hochsaison (mind. 3 Nächte)
				</li>
				<li data-ev-id="ev_6a30cf2399" className="flex items-center gap-1.5">
					<span data-ev-id="ev_b0ee35c15c" className="h-3 w-3 rounded-sm bg-primary" aria-hidden="true" /> Ausgewählt
				</li>
			</ul>

			<div data-ev-id="ev_e92f5a3fe7" className="mt-6 flex flex-col gap-4 border-t border-border pt-6 sm:flex-row sm:items-center sm:justify-between">
				<dl data-ev-id="ev_7815968450" className="grid grid-cols-3 gap-4 text-sm sm:gap-8">
					<div data-ev-id="ev_a7034f64bd">
						<dt data-ev-id="ev_c3a04074bc" className="text-muted-foreground">Anreise</dt>
						<dd data-ev-id="ev_b4e20f1c42" className="mt-0.5 font-semibold text-ink">{checkIn ? fmtShort.format(checkIn) : '–'}</dd>
					</div>
					<div data-ev-id="ev_a88e23435a">
						<dt data-ev-id="ev_b24c1ad590" className="text-muted-foreground">Abreise</dt>
						<dd data-ev-id="ev_a0b6417837" className="mt-0.5 font-semibold text-ink">{checkOut ? fmtShort.format(checkOut) : '–'}</dd>
					</div>
					<div data-ev-id="ev_463f314270">
						<dt data-ev-id="ev_9f721f4257" className="text-muted-foreground">{summary ? `${summary.nights} Nächte` : 'Gesamt'}</dt>
						<dd data-ev-id="ev_9e924bc523" className="mt-0.5 font-heading text-lg font-bold text-ink">{summary ? eur.format(summary.total) : '–'}</dd>
					</div>
				</dl>
				<button data-ev-id="ev_9cdeffe62a"
        type="button"
        disabled={!summary}
        onClick={() => setNotice('Demo: In Ihrer Plattform folgen hier Gästedaten, Zahlung und die automatische Bestätigungs-E-Mail.')}
        className="min-h-11 rounded-md bg-accent px-5 py-3 text-sm font-semibold text-white transition hover:brightness-105 disabled:cursor-not-allowed disabled:bg-ink/15 disabled:text-ink/45">
          
					Weiter zur Buchung
				</button>
			</div>

			<p data-ev-id="ev_61d8a08714" className="mt-4 flex min-h-5 items-start gap-2 text-sm text-muted-foreground" role="status" aria-live="polite">
				{(notice || !checkIn) && <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />}
				{notice ?? (!checkIn ? 'Wählen Sie Ihren Anreisetag und danach den Abreisetag.' : picking ? 'Jetzt den Abreisetag wählen.' : '')}
			</p>
		</div>);

}