import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { Bot, MessageCircle, Send, X } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/helpers';
import { formatEuro } from '@/lib/format';
import { mediaUrl } from '@/lib/media';
import { parseHours, WEEKDAYS } from '@/lib/restaurant';
import { useHotelI18n } from '@/contexts/HotelI18nContext';
import type { TFn } from '@/lib/i18n';

type Property = Tables<'properties'>;

/** Messages store topics instead of finished text, so the whole chat follows a language switch. */
type ChatMsg =
{from: 'bot';kind: 'greeting' | 'fallback';} |
{from: 'bot';kind: 'topic';topic: string;} |
{from: 'user';kind: 'topic';topic: string;} |
{from: 'user';kind: 'text';text: string;};

interface Topic {
  id: string;
  label: string;
  /** Keywords in German, English, Italian and Dutch */
  keys: string[];
}

const T_PARKING: Topic = { id: 'parking', label: 'Parkplätze', keys: ['park', 'auto', 'stellplatz', 'garage', 'car', 'parcheggi', 'macchina'] };
const T_CONTACT: Topic = { id: 'contact', label: 'Kontakt', keys: ['kontakt', 'telefon', 'anruf', 'mail', 'erreich', 'contact', 'phone', 'call', 'contatt', 'telefono', 'chiama', 'bellen', 'telefoon'] };
const T_ADDRESS: Topic = { id: 'address', label: 'Adresse & Anreise', keys: ['adresse', 'wo ', 'lage', 'weg', 'anfahrt', 'navi', 'bus', 'bahn', 'address', 'where', 'direction', 'train', 'indirizzo', 'dove', 'treno', 'adres', 'waar', 'route', 'trein'] };

const STAY_TOPICS: Topic[] = [
T_PARKING,
{ id: 'checkin', label: 'Check-in / Check-out', keys: ['check', 'anreise', 'abreise', 'ankunft', 'uhr', 'zeit', 'arriv', 'time', 'orari', 'ora', 'aankomst', 'vertrek', 'tijd'] },
{ id: 'price', label: 'Preise', keys: ['preis', 'kost', 'euro', '€', 'nacht', 'teuer', 'price', 'cost', 'night', 'prezz', 'costo', 'notte', 'prijs', 'kosten', 'nacht'] },
T_CONTACT,
T_ADDRESS,
{ id: 'booking', label: 'Buchen', keys: ['buch', 'reserv', 'zimmer', 'frei', 'verfügbar', 'book', 'room', 'availab', 'prenot', 'camera', 'disponib', 'boek', 'kamer', 'beschikbaar'] }];

const RESTAURANT_TOPICS: Topic[] = [
{ id: 'hours', label: 'Öffnungszeiten', keys: ['öffnung', 'offen', 'geöffnet', 'uhr', 'zeit', 'ruhetag', 'heute', 'wann', 'open', 'hour', 'when', 'today', 'closed', 'aper', 'orari', 'quando', 'oggi', 'chius', 'geopend', 'wanneer', 'vandaag', 'tijd', 'rustdag'] },
{ id: 'reserve', label: 'Tisch reservieren', keys: ['reserv', 'tisch', 'platz', 'plätze', 'frei', 'personen', 'gruppe', 'buch', 'table', 'seat', 'book', 'group', 'people', 'prenot', 'tavol', 'posti', 'gruppo', 'persone', 'tafel', 'plaats', 'groep', 'boek'] },
{ id: 'menu', label: 'Speisekarte', keys: ['karte', 'speise', 'essen', 'menü', 'menu', 'getränk', 'gericht', 'vegan', 'vegetar', 'food', 'drink', 'dish', 'cibo', 'bevand', 'piatt', 'eten', 'drank', 'gerecht'] },
T_PARKING,
T_CONTACT,
T_ADDRESS];

function contactLine(p: Property, t: TFn) {
  const parts = [p.phone && t('Telefon: {phone}', { phone: p.phone }), p.email && t('E-Mail: {email}', { email: p.email })].filter(Boolean);
  return parts.length ?
  t('Sie erreichen uns so: {list}. Oder nutzen Sie das Kontaktformular auf dieser Seite.', { list: parts.join(' · ') }) :
  t('Nutzen Sie gern das Kontaktformular auf dieser Seite – wir antworten schnellstmöglich.');
}

function openingHours(p: Property, t: TFn, locale: string) {
  const hours = parseHours(p.opening_hours);
  if (!Object.values(hours).some((l) => l.length)) return t('Die Öffnungszeiten sind noch nicht hinterlegt. Rufen Sie uns gern an.');
  // 7 Jan 2024 was a Sunday – gives localized short weekday names for dow 0–6
  const dayFmt = new Intl.DateTimeFormat(locale, { weekday: 'short' });
  const span = (list: [string, string][]) => list.map(([o, c]) => `${o}–${c}`).join(', ');
  const lines = WEEKDAYS.map((d) => {
    const list = hours[String(d.dow)] ?? [];
    return `${dayFmt.format(new Date(2024, 0, 7 + d.dow))}: ${list.length ? span(list) : t('Ruhetag')}`;
  });
  const today = hours[String(new Date().getDay())] ?? [];
  const todayLine = today.length ? t('Heute geöffnet: {hours} Uhr.', { hours: span(today) }) : t('Heute ist Ruhetag.');
  return `${todayLine} ${t('Unsere Zeiten: {list}.', { list: lines.join(' · ') })}`;
}

function answer(p: Property, topic: string, t: TFn, locale: string): string {
  switch (topic) {
    case 'parking':
      return p.has_parking ?
      `${t('Ja, es gibt Parkplätze direkt vor Ort.')}${p.parking_info ? ` ${p.parking_info}` : ''}` :
      `${t('Leider gibt es keine eigenen Parkplätze vor Ort.')}${p.parking_info ? ` ${t('Tipp: {text}', { text: p.parking_info })}` : ''}`;
    case 'checkin':
      return t('Check-in ist ab {from} Uhr möglich, Check-out bis {to} Uhr.', { from: p.check_in_time ?? '15:00', to: p.check_out_time ?? '11:00' });
    case 'price':
      return t('Übernachtungen beginnen ab {price} pro Nacht. Den genauen Preis sehen Sie im Buchungsformular.', { price: formatEuro(p.price_per_night) });
    case 'contact':
      return contactLine(p, t);
    case 'address':{
        const base = p.address ? t('Sie finden uns hier: {address}.', { address: p.address }) : t('Die genaue Adresse finden Sie im Seitenfuß.');
        return p.public_transport_info ? `${base} ${t('Mit Bus & Bahn: {text}', { text: p.public_transport_info })}` : base;
      }
    case 'booking':
      return t('Wählen Sie im Buchungsformular auf dieser Seite Ihre Reisedaten und senden Sie die Anfrage. Wir bestätigen sie zeitnah.');
    case 'hours':
      return openingHours(p, t, locale);
    case 'reserve':
      return p.reservation_enabled ?
      t('Im Bereich „Tisch reservieren“ wählen Sie Datum, Uhrzeit und Personenzahl (bis {max} Personen). Sie sehen sofort, ob noch Plätze frei sind. Größere Gruppen rufen bitte kurz an.', { max: p.reservation_max_party || 20 }) :
      `${t('Online-Reservierungen sind gerade nicht möglich.')} ${contactLine(p, t)}`;
    case 'menu':
      return p.menu_path || p.drinks_menu_path ?
      t('Unsere Speise- und Getränkekarte finden Sie auf dieser Seite im Bereich „Speise- & Getränkekarte“ als PDF zum Ansehen.') :
      `${t('Die Speisekarte ist online noch nicht hinterlegt.')} ${contactLine(p, t)}`;
    default:
      return '';
  }
}

/** Guest-facing FAQ chatbot – hotels, holiday apartments and inns, in the language chosen on the page. */
export function FaqChatbot({ property }: {property: Property;}) {
  const { t, locale } = useHotelI18n();
  const isRestaurant = property.business_type === 'restaurant' || property.business_type === 'cafe';
  const topics = isRestaurant ? RESTAURANT_TOPICS : STAY_TOPICS;
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [msgs, setMsgs] = useState<ChatMsg[]>([{ from: 'bot', kind: 'greeting' }]);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const logo = mediaUrl(property.logo_path);
  // Shadow tinted with the business's brand colour (falls back to the theme colour)
  const brandShadow = { boxShadow: '0 20px 50px -12px color-mix(in srgb, var(--color-primary) 45%, transparent)' };

  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [msgs, open]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  function close() {
    setOpen(false);
    toggleRef.current?.focus();
  }

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === 'Escape') close();
  }

  function pickTopic(topic: string) {
    setMsgs((m) => [...m, { from: 'user', kind: 'topic', topic }, { from: 'bot', kind: 'topic', topic }]);
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    const q = input.trim();
    if (!q) return;
    const lower = q.toLowerCase();
    const hit = topics.find((x) => x.keys.some((k) => lower.includes(k)));
    setMsgs((m) => [...m, { from: 'user', kind: 'text', text: q }, hit ? { from: 'bot', kind: 'topic', topic: hit.id } : { from: 'bot', kind: 'fallback' }]);
    setInput('');
  }

  function textOf(m: ChatMsg) {
    if (m.from === 'user') return m.kind === 'text' ? m.text : t(topics.find((x) => x.id === m.topic)?.label ?? m.topic);
    if (m.kind === 'greeting') return t('Hallo! Ich bin der Assistent von {name}. Wobei kann ich helfen?', { name: property.name });
    if (m.kind === 'fallback') return t('Das kann ich leider nicht beantworten. Wählen Sie ein Thema unten oder schreiben Sie uns über das Kontaktformular.');
    if (m.kind !== 'topic') return '';
    return answer(property, m.topic, t, locale);
  }

  return (
    <div data-ev-id="ev_ce621455c6" className="fixed right-4 bottom-4 z-50 flex flex-col items-end gap-3 sm:right-6 sm:bottom-6">
			{open &&
      <div data-ev-id="ev_617f859e3e"
      id="faq-chatbot"
      role="dialog"
      aria-labelledby="faq-chatbot-title"
      onKeyDown={onKeyDown}
      style={brandShadow}
      className="flex h-[32rem] max-h-[calc(100vh-7rem)] w-[calc(100vw-2rem)] max-w-sm flex-col overflow-hidden rounded-xl border border-border bg-white font-sans">
        
					<div data-ev-id="ev_e43d59eb06" className="flex items-center justify-between gap-3 bg-primary px-4 py-3 text-white">
						<div data-ev-id="ev_chat_brand" className="flex min-w-0 items-center gap-3">
							<span data-ev-id="ev_chat_avatar" className="grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-full bg-white text-primary">
								{logo ? <img data-ev-id="ev_chat_logo" src={logo} alt="" className="h-full w-full object-contain p-1" /> : <Bot className="h-5 w-5" aria-hidden="true" />}
							</span>
							<div data-ev-id="ev_chat_titles" className="min-w-0">
								<h2 data-ev-id="ev_0b47daf9e1" id="faq-chatbot-title" className="truncate font-heading text-base font-semibold">{property.name}</h2>
								<p data-ev-id="ev_chat_sub" className="text-xs text-white/85">{t('Assistent · antwortet sofort')}</p>
							</div>
						</div>
						<button data-ev-id="ev_7c910c8934" type="button" onClick={close} aria-label={t('Chat schließen')} className="grid h-11 w-11 shrink-0 place-items-center rounded-md hover:bg-white/10">
							<X className="h-5 w-5" aria-hidden="true" />
						</button>
					</div>
					<div data-ev-id="ev_4dcb9d39b0" ref={listRef} className="flex flex-1 flex-col gap-2.5 overflow-y-auto p-4" role="log" aria-live="polite" aria-label={t('Chatverlauf')}>
						{msgs.map((m, i) =>
          <p data-ev-id="ev_9525cbef12"
          key={i}
          className={`max-w-[85%] rounded-lg px-3.5 py-2 text-sm leading-relaxed ${
          m.from === 'bot' ? 'self-start bg-primary/10 text-ink' : 'self-end bg-primary text-white'}`
          }>
            <span data-ev-id="ev_chat_sender" className="sr-only">{m.from === 'bot' ? t('Assistent: ') : t('Sie: ')}</span>
								{textOf(m)}
							</p>
          )}
					</div>
					<div data-ev-id="ev_20057e1ac1" role="group" aria-label={t('Häufige Themen')} className="flex flex-wrap gap-1.5 border-t border-border px-4 pt-3">
						{topics.map((tp) =>
          <button data-ev-id="ev_2e377536ee"
          key={tp.id}
          type="button"
          onClick={() => pickTopic(tp.id)}
          className="min-h-9 rounded-md border border-primary/30 px-2.5 py-1.5 text-xs font-medium text-primary transition hover:bg-primary hover:text-white">
            
								{t(tp.label)}
							</button>
          )}
					</div>
					<form data-ev-id="ev_d9dc313823" onSubmit={submit} className="flex gap-2 p-3">
						<label data-ev-id="ev_47d9098973" htmlFor="chat-input" className="sr-only">
							{t('Frage eingeben')}
						</label>
						<input data-ev-id="ev_409c0316cb"
          ref={inputRef}
          id="chat-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={isRestaurant ? t('z. B. Wann haben Sie geöffnet?') : t('z. B. Gibt es Parkplätze?')}
          className="min-w-0 flex-1 rounded-md border border-input px-3 py-2 text-sm focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none" />
          
						<button data-ev-id="ev_866f3ccc7c" type="submit" aria-label={t('Senden')} className="grid h-11 w-11 place-items-center rounded-md bg-accent text-white hover:brightness-105">
							<Send className="h-4 w-4" aria-hidden="true" />
						</button>
					</form>
				</div>
      }
			<button data-ev-id="ev_6a09ff1ccc"
      ref={toggleRef}
      type="button"
      onClick={() => open ? close() : setOpen(true)}
      aria-expanded={open}
      aria-controls="faq-chatbot"
      aria-label={open ? t('Chat schließen') : t('Fragen an {name}? Chat öffnen', { name: property.name })}
      style={brandShadow}
      className="grid h-14 w-14 place-items-center rounded-full bg-accent text-white ring-4 ring-white transition hover:scale-105">
        
				{open ? <X className="h-6 w-6" aria-hidden="true" /> : <MessageCircle className="h-6 w-6" aria-hidden="true" />}
			</button>
		</div>);

}
