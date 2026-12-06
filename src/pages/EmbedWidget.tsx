import { useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent, type KeyboardEvent } from 'react';
import { useSearchParams } from 'react-router';
import { platformMediaUrl } from '@/lib/hero-images';
import { BedDouble, Coffee, Home, Map as MapIcon, Search, UtensilsCrossed } from 'lucide-react';
import { parseWidgetConfig, SIZE_PX, WIDGET_MESSAGE, withAlpha, type WidgetKind } from '@/lib/embed-widget';
import lobbyImg from '@/assets/generated/hero-lobby.webp';
import apartmentImg from '@/assets/generated/apartment-living.webp';
import restaurantImg from '@/assets/generated/restaurant-hero.webp';
import cafeImg from '@/assets/generated/cafe-hero.webp';

const TEXT = {
  de: {
    tabs: { hotel: 'Hotels', apartment: 'Ferienwohnungen', restaurant: 'Gasthäuser', cafe: 'Cafés' },
    map: 'Karte',
    nav: 'Art der Unterkunft',
    h1: { hotel: 'Hotels finden und direkt buchen', apartment: 'Ferienwohnungen finden und direkt buchen', restaurant: 'Gasthäuser finden und direkt reservieren', cafe: 'Cafés finden und direkt reservieren' },
    highlight: { hotel: 'direkt buchen', apartment: 'direkt buchen', restaurant: 'direkt reservieren', cafe: 'direkt reservieren' },
    intro: {
      hotel: 'Live-Verfügbarkeit aller Partnerhotels. Sie buchen beim Gastgeber selbst – ohne Portalgebühren.',
      apartment: 'Live-Verfügbarkeit aller Ferienwohnungen. Sie buchen beim Gastgeber selbst – ohne Portalgebühren.',
      restaurant: 'Tisch im Gasthaus reservieren – direkt beim Wirt, ohne Umwege.',
      cafe: 'Tisch im Café reservieren – für Frühstück, Kaffee und Kuchen, direkt beim Café.'
    },
    place: { hotel: 'Ort oder Hotel', apartment: 'Ort oder Unterkunft', restaurant: 'Ort oder Gasthaus', cafe: 'Ort oder Café' },
    placeholder: 'z. B. Garmisch',
    checkIn: 'Anreise',
    checkOut: 'Abreise',
    adults: 'Erwachsene',
    children: 'Kinder',
    date: 'Datum',
    time: 'Uhrzeit',
    party: 'Personen',
    search: 'Suchen',
    newTab: '(öffnet in neuem Tab)',
    errDates: 'Die Abreise muss nach der Anreise liegen.'
  },
  en: {
    tabs: { hotel: 'Hotels', apartment: 'Holiday apartments', restaurant: 'Inns', cafe: 'Cafés' },
    map: 'Map',
    nav: 'Type of accommodation',
    h1: { hotel: 'Find hotels and book direct', apartment: 'Find holiday apartments and book direct', restaurant: 'Find inns and reserve direct', cafe: 'Find cafés and reserve direct' },
    highlight: { hotel: 'book direct', apartment: 'book direct', restaurant: 'reserve direct', cafe: 'reserve direct' },
    intro: {
      hotel: 'Live availability of all partner hotels. You book with the host directly – no portal fees.',
      apartment: 'Live availability of all holiday apartments. You book with the host directly – no portal fees.',
      restaurant: 'Reserve a table at the inn – directly with the host.',
      cafe: 'Reserve a table at the café – for breakfast, coffee and cake.'
    },
    place: { hotel: 'Place or hotel', apartment: 'Place or apartment', restaurant: 'Place or inn', cafe: 'Place or café' },
    placeholder: 'e.g. Garmisch',
    checkIn: 'Check-in',
    checkOut: 'Check-out',
    adults: 'Adults',
    children: 'Children',
    date: 'Date',
    time: 'Time',
    party: 'Guests',
    search: 'Search',
    newTab: '(opens in a new tab)',
    errDates: 'Check-out must be after check-in.'
  }
} as const;

const ICONS = { hotel: BedDouble, apartment: Home, restaurant: UtensilsCrossed, cafe: Coffee };
const PATHS: Record<WidgetKind, string> = { hotel: '/hotels', apartment: '/ferienwohnungen', restaurant: '/gasthaeuser', cafe: '/cafes' };
const IMAGES: Record<WidgetKind, string> = { hotel: lobbyImg, apartment: apartmentImg, restaurant: restaurantImg, cafe: cafeImg };

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const inputCls =
'mt-1.5 block min-h-12 w-full rounded-md border border-border bg-white px-3 text-base text-ink placeholder:text-muted-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-1';
const labelCls = 'block text-sm font-medium text-ink';

/** Embeddable booking mask for external websites – no header, no cookies, no external requests. */
export default function EmbedWidget() {
  const [params] = useSearchParams();
  const cfg = useMemo(() => parseWidgetConfig(params), [params]);
  const tx = TEXT[cfg.lang];
  const [kind, setKind] = useState<WidgetKind>(cfg.start);
  const [place, setPlace] = useState('');
  const [stay, setStay] = useState({ from: '', to: '', adults: '2', children: '0' });
  const [table, setTable] = useState({ date: '', time: '', party: '2' });
  const [error, setError] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const isTable = kind === 'restaurant' || kind === 'cafe';

  useEffect(() => setKind(cfg.start), [cfg.start]);

  // Iframe document: own font scale, optional transparent background, page language
  useEffect(() => {
    const html = document.documentElement;
    const prev = { size: html.style.fontSize, bg: document.body.style.background, lang: html.lang };
    html.style.fontSize = `${SIZE_PX[cfg.size]}px`;
    document.body.style.background = 'transparent';
    html.lang = cfg.lang;
    document.title = cfg.lang === 'en' ? 'Booking search' : 'Buchungsmaske';
    return () => {
      html.style.fontSize = prev.size;
      document.body.style.background = prev.bg;
      html.lang = prev.lang;
    };
  }, [cfg.size, cfg.lang]);

  // Report the height so the host page can size the iframe automatically
  useEffect(() => {
    const el = rootRef.current;
    if (!el || window.parent === window) return;
    const send = () => window.parent.postMessage({ type: WIDGET_MESSAGE, height: Math.ceil(el.getBoundingClientRect().height) }, '*');
    const ro = new ResizeObserver(send);
    ro.observe(el);
    send();
    return () => ro.disconnect();
  }, []);

  const open = (path: string) => {
    const a = document.createElement('a');
    a.href = `${window.location.origin}${path}`;
    a.target = cfg.newTab ? '_blank' : '_top';
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  function submit(e: FormEvent) {
    e.preventDefault();
    const q = new URLSearchParams();
    if (place.trim()) q.set('ort', place.trim());
    if (isTable) {
      if (table.date) q.set('datum', table.date);
      if (table.time) q.set('zeit', table.time);
      if (table.party) q.set('personen', table.party);
    } else {
      if (stay.from && stay.to && stay.to <= stay.from) return setError(tx.errDates);
      if (stay.from) q.set('from', stay.from);
      if (stay.to) q.set('to', stay.to);
      if (stay.adults) q.set('adults', stay.adults);
      if (stay.children && stay.children !== '0') q.set('children', stay.children);
    }
    setError(null);
    if (cfg.lang !== 'de') q.set('lang', cfg.lang);
    const s = q.toString();
    open(`${PATHS[kind]}${s ? `?${s}` : ''}`);
  }

  function onTabKey(e: KeyboardEvent, i: number) {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft' && e.key !== 'Home' && e.key !== 'End') return;
    e.preventDefault();
    const n = cfg.tabs.length;
    const next = e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : (i + (e.key === 'ArrowRight' ? 1 : -1) + n) % n;
    setKind(cfg.tabs[next]);
    tabRefs.current[next]?.focus();
  }

  const r = cfg.radius;
  const inner = Math.max(0, r - 4);
  const h1 = tx.h1[kind];
  const hl = tx.highlight[kind];
  const [before] = h1.split(hl);
  const ringStyle = { '--tw-ring-color': cfg.accent } as CSSProperties;
  const customBg = cfg.background === 'custom' ? platformMediaUrl(cfg.bgImage) : null;
  const onImage = cfg.background === 'image' || !!customBg;

  return (
    <div data-ev-id="ev_f85745c03e"
    ref={rootRef}
    className="relative isolate overflow-hidden font-sans antialiased"
    style={{ borderRadius: r, backgroundColor: cfg.background === 'color' ? cfg.bgColor : 'transparent' }}>
			{onImage &&
      <>
					<img data-ev-id="ev_636a54cf51" src={customBg ?? IMAGES[kind]} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover" />
					<div data-ev-id="ev_ee5a2f44e0" className="absolute inset-0 -z-10 bg-gradient-to-b from-black/60 via-black/45 to-black/70" aria-hidden="true" />
				</>
      }
			<div data-ev-id="ev_0efa836f71" className={cfg.background === 'none' ? 'p-1' : 'p-4 sm:p-6'}>
				<div data-ev-id="ev_c10a5dbe88"
        role="tablist"
        aria-label={tx.nav}
        className="inline-flex max-w-full gap-1 overflow-x-auto p-1 backdrop-blur"
        style={{ borderRadius: r, backgroundColor: withAlpha(cfg.tabBg, cfg.tabOpacity) }}>
					{cfg.tabs.map((k, i) => {
            const on = k === kind;
            const Icon = ICONS[k];
            return (
              <button data-ev-id="ev_df8971eea2"
              key={k}
              ref={(el) => {
                tabRefs.current[i] = el;
              }}
              type="button"
              role="tab"
              aria-selected={on}
              aria-controls="widget-form"
              tabIndex={on ? 0 : -1}
              onClick={() => setKind(k)}
              onKeyDown={(e) => onTabKey(e, i)}
              className={`inline-flex min-h-11 shrink-0 items-center gap-2 px-4 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 ${on ? 'bg-white text-ink shadow-sm' : 'hover:bg-white/20'}`}
              style={{ ...ringStyle, borderRadius: inner, color: on ? undefined : cfg.textColor }}>
								<Icon className="h-4 w-4" aria-hidden="true" />
								{tx.tabs[k]}
							</button>);

          })}
					{cfg.map &&
          <a data-ev-id="ev_ebeea8ab01"
          href={`${window.location.origin}/karte${cfg.lang !== 'de' ? `?lang=${cfg.lang}` : ''}`}
          target={cfg.newTab ? '_blank' : '_top'}
          rel="noopener"
          className="inline-flex min-h-11 shrink-0 items-center gap-2 px-4 text-sm font-semibold transition hover:bg-white/20 focus:outline-none focus-visible:ring-2"
          style={{ ...ringStyle, borderRadius: inner, color: cfg.textColor }}>
							<MapIcon className="h-4 w-4" aria-hidden="true" />
							{tx.map}
							{cfg.newTab && <span data-ev-id="ev_2c4200bc89" className="sr-only"> {tx.newTab}</span>}
						</a>
          }
				</div>

				{cfg.heading &&
        <div data-ev-id="ev_cb7476e94a" className="mt-6">
						<h1 data-ev-id="ev_e79786994e" className="max-w-2xl font-heading text-3xl font-bold tracking-tight text-balance sm:text-5xl" style={{ color: cfg.textColor }}>
							{before}
							<span data-ev-id="ev_0a2589b70f" style={{ color: cfg.accent }}>{hl}</span>
						</h1>
						<p data-ev-id="ev_5621fe9032" className="mt-3 max-w-xl text-pretty opacity-90" style={{ color: cfg.textColor }}>
							{tx.intro[kind]}
						</p>
					</div>
        }

				<form data-ev-id="ev_0f601afe38"
        id="widget-form"
        onSubmit={submit}
        aria-label={`${tx.tabs[kind]} – ${tx.search}`}
        className={`mt-6 grid gap-3 bg-white p-4 sm:grid-cols-2 sm:p-5 lg:items-end ${onImage ? 'shadow-2xl shadow-black/30' : 'border border-border'} ${isTable ? 'lg:grid-cols-[1.4fr_1fr_0.8fr_0.7fr_auto]' : 'lg:grid-cols-[1.4fr_1fr_1fr_0.7fr_0.7fr_auto]'}`}
        style={{ borderRadius: r }}>
					<label data-ev-id="ev_10f4bc3e27" className={labelCls}>
						{tx.place[kind]}
						<input data-ev-id="ev_0afc69b851" value={place} onChange={(e) => setPlace(e.target.value)} placeholder={tx.placeholder} className={inputCls} style={{ ...ringStyle, borderRadius: inner }} />
					</label>
					{isTable ?
          <>
							<label data-ev-id="ev_bc2c2b3cac" className={labelCls}>
								{tx.date}
								<input data-ev-id="ev_faf8de58f3" type="date" min={today()} value={table.date} onChange={(e) => setTable((t) => ({ ...t, date: e.target.value }))} className={inputCls} style={{ ...ringStyle, borderRadius: inner }} />
							</label>
							<label data-ev-id="ev_507c8b65aa" className={labelCls}>
								{tx.time}
								<input data-ev-id="ev_d0db316faa" type="time" step={900} value={table.time} onChange={(e) => setTable((t) => ({ ...t, time: e.target.value }))} className={inputCls} style={{ ...ringStyle, borderRadius: inner }} />
							</label>
							<label data-ev-id="ev_a656a40a04" className={labelCls}>
								{tx.party}
								<input data-ev-id="ev_6f7673e6bc" type="number" min={1} max={20} value={table.party} onChange={(e) => setTable((t) => ({ ...t, party: e.target.value }))} className={inputCls} style={{ ...ringStyle, borderRadius: inner }} />
							</label>
						</> :

          <>
							<label data-ev-id="ev_1fcf2da896" className={labelCls}>
								{tx.checkIn}
								<input data-ev-id="ev_ab9bc1155e"
              type="date"
              min={today()}
              value={stay.from}
              onChange={(e) => setStay((s) => ({ ...s, from: e.target.value, to: s.to && s.to <= e.target.value ? '' : s.to }))}
              className={inputCls}
              style={{ ...ringStyle, borderRadius: inner }} />
              
							</label>
							<label data-ev-id="ev_ae8fc3ea6e" className={labelCls}>
								{tx.checkOut}
								<input data-ev-id="ev_0dc37a9cf0" type="date" min={stay.from || today()} value={stay.to} onChange={(e) => setStay((s) => ({ ...s, to: e.target.value }))} className={inputCls} style={{ ...ringStyle, borderRadius: inner }} />
							</label>
							<label data-ev-id="ev_3384c0aabc" className={labelCls}>
								{tx.adults}
								<input data-ev-id="ev_7c936d7dfd" type="number" min={1} max={20} value={stay.adults} onChange={(e) => setStay((s) => ({ ...s, adults: e.target.value }))} className={inputCls} style={{ ...ringStyle, borderRadius: inner }} />
							</label>
							<label data-ev-id="ev_1bf3b77227" className={labelCls}>
								{tx.children}
								<input data-ev-id="ev_7a9b2dc100" type="number" min={0} max={20} value={stay.children} onChange={(e) => setStay((s) => ({ ...s, children: e.target.value }))} className={inputCls} style={{ ...ringStyle, borderRadius: inner }} />
							</label>
						</>
          }
					<button data-ev-id="ev_fe9356255d"
          type="submit"
          className="inline-flex min-h-12 w-full items-center justify-center gap-2 px-6 text-base font-semibold text-white transition hover:brightness-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 sm:col-span-2 lg:col-span-1"
          style={{ ...ringStyle, backgroundColor: cfg.accent, borderRadius: inner }}>
						<Search className="h-4 w-4" aria-hidden="true" /> {tx.search}
						{cfg.newTab && <span data-ev-id="ev_fb4639ecb8" className="sr-only"> {tx.newTab}</span>}
					</button>
					<p data-ev-id="ev_345c325e7b" role="alert" aria-live="polite" className={error ? 'text-sm font-medium text-red-700 sm:col-span-2 lg:col-span-full' : 'sr-only'}>
						{error ?? ''}
					</p>
				</form>
			</div>
		</div>);

}