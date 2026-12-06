import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { partyLabel } from '@/lib/party';
import { mealLabel } from '@/lib/meals';
import { GuestCheckinCard } from '@/components/GuestCheckinCard';
import { CalendarClock, CalendarDays, Download, FileText, MessageSquare, Search } from 'lucide-react';
import { GuestReservations } from '@/components/guest/GuestReservations';
import type { Tables } from '@/integrations/supabase/helpers';
import { supabase } from '@/integrations/supabase/client';
import { notify } from '@/lib/notify';
import { useAuth } from '@/contexts/AuthContext';
import { AppShell, type ShellTab } from '@/components/AppShell';
import { HelpBox } from '@/components/HelpBox';
import { GUEST_HELP } from '@/lib/help-texts';
import { MessageThread } from '@/components/MessageThread';
import { ErrorNote, Spinner, StatusBadge } from '@/components/ui-bits';
import { btnGhost, btnPrimary, cardCls } from '@/lib/ui';
import { formatDate, formatDateTime, formatEuro, nightsBetween } from '@/lib/format';
import { openInvoice } from '@/lib/invoices';
import { useDocumentTitle } from '@/hooks/use-document-title';

type Tab = 'buchungen' | 'verlauf' | 'reservierungen' | 'kundenkarte' | 'rechnungen' | 'nachrichten';
import { GuestHistory } from '@/components/guest/GuestHistory';
import { History } from 'lucide-react';
import { propertyPath } from '@/lib/property-paths';
import { GuestLoyaltyCards } from '@/components/guest/GuestLoyaltyCards';
import { BadgePercent } from 'lucide-react';
import { BookingReview } from '@/components/guest/BookingReview';

type PropertyRef = {id: string;name: string;slug: string;checkin_enabled?: boolean;business_type?: string | null;cover_path?: string | null;address?: string | null;};
type Booking = Tables<'bookings'> & {properties: PropertyRef | null;};
type Invoice = Tables<'invoices'>;
type Message = Tables<'messages'>;

export default function GuestDashboard() {
  useDocumentTitle('Mein Buchungsportal – DineStays');
  const { user } = useAuth();
  const [tab, setTab] = useState<Tab>('buchungen');
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [properties, setProperties] = useState<PropertyRef[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const userId = user?.id;
  const load = useCallback(async () => {
    if (!supabase || !userId) return;
    const [b, i, m] = await Promise.all([
    supabase.from('bookings').select('*, properties(id, name, slug, checkin_enabled, business_type, cover_path, address)').order('check_in', { ascending: false }),
    supabase.from('invoices').select('*').order('created_at', { ascending: false }),
    supabase.from('messages').select('*').eq('guest_id', userId).order('created_at', { ascending: true })]
    );
    const err = b.error ?? i.error ?? m.error;
    if (err) setError(err.message);
    const bookingRows = (b.data ?? []) as Booking[];
    setBookings(bookingRows);
    setInvoices(i.data ?? []);
    setMessages(m.data ?? []);

    const ids = new Set<string>([...bookingRows.map((x) => x.property_id), ...(m.data ?? []).map((x) => x.property_id)]);
    if (ids.size) {
      const { data } = await supabase.from('properties').select('id, name, slug').in('id', [...ids]);
      setProperties(data ?? []);
    }
    setLoading(false);
  }, [userId]);

  useEffect(() => {
    load();
  }, [load]);

  const propMap = useMemo(() => new Map(properties.map((p) => [p.id, p])), [properties]);
  const bookingMap = useMemo(() => new Map(bookings.map((b) => [b.id, b])), [bookings]);

  const tabs: ShellTab<Tab>[] = [
  { id: 'buchungen', label: 'Meine Buchungen', icon: CalendarDays },
  { id: 'verlauf', label: 'Verlauf', icon: History },
  { id: 'reservierungen', label: 'Tischreservierungen', icon: CalendarClock },
  { id: 'kundenkarte', label: 'Kundenkarten', icon: BadgePercent },
  { id: 'rechnungen', label: 'Rechnungen', icon: FileText, badge: invoices.length || undefined },
  { id: 'nachrichten', label: 'Nachrichten', icon: MessageSquare }];


  const name = (user?.user_metadata?.full_name as string | undefined)?.split(' ')[0];

  return (
    <AppShell<Tab>
      areaLabel="Gast"
      title={name ? `Hallo ${name}` : 'Mein Buchungsportal'}
      subtitle="Ihre Reisen, Check-in-Codes, Rechnungen und Nachrichten an Gastgeber."
      tabs={tabs}
      active={tab}
      onTab={setTab}>
      
			<HelpBox key={tab} help={GUEST_HELP[tab]} className="mb-6" />
      <ErrorNote message={error} />
			{loading ?
      <div data-ev-id="ev_c3ab8bc4d5" className="flex justify-center p-10">
					<Spinner />
				</div> :

      <>
					{tab === 'buchungen' && <BookingList bookings={bookings} onChanged={load} />}
					{tab === 'verlauf' && <GuestHistory bookings={bookings} />}
					{tab === 'reservierungen' && <GuestReservations />}
					{tab === 'kundenkarte' && <GuestLoyaltyCards />}
					{tab === 'rechnungen' && <InvoiceList invoices={invoices} bookingMap={bookingMap} propMap={propMap} onError={setError} />}
					{tab === 'nachrichten' &&
        <GuestMessages
          messages={messages}
          properties={properties}
          onSent={(m) => setMessages((list) => [...list, m])} />

        }
				</>
      }
		</AppShell>);

}

function EmptyHint({ text }: {text: string;}) {
  return (
    <div data-ev-id="ev_06424104ad" className={`${cardCls} flex flex-col items-center gap-4 p-10 text-center text-muted-foreground`}>
			<p data-ev-id="ev_ae4361e18c">{text}</p>
			<Link data-ev-id="ev_bc822cfb66" to="/hotels" className={btnPrimary}>
				<Search className="h-4 w-4" aria-hidden="true" /> Unterkünfte entdecken
			</Link>
		</div>);

}

function BookingList({ bookings, onChanged }: {bookings: Booking[];onChanged: () => void;}) {
  if (!bookings.length) return <EmptyHint text="Sie haben noch keine Buchungen." />;
  const today = new Date().toISOString().slice(0, 10);
  const upcoming = bookings.filter((b) => b.status !== 'cancelled' && b.check_out >= today).sort((a, b) => a.check_in.localeCompare(b.check_in));
  const past = bookings.filter((b) => !upcoming.includes(b));
  return (
    <div data-ev-id="ev_2bda8a1fb8" className="flex flex-col gap-8">
      <div data-ev-id="ev_6013db12ee" className={`${cardCls} flex flex-wrap items-center justify-between gap-3 p-5`}>
        <div data-ev-id="ev_2bf47289a0">
          <p data-ev-id="ev_aab5dcd732" className="font-heading text-lg font-semibold">Neue Reise planen?</p>
          <p data-ev-id="ev_b75b12824c" className="text-sm text-muted-foreground">Freie Unterkünfte für Ihren Zeitraum im Buchungsportal finden.</p>
        </div>
        <Link data-ev-id="ev_68899b91a1" to="/hotels" className={btnPrimary}>
          <Search className="h-4 w-4" aria-hidden="true" /> Unterkunft suchen
        </Link>
      </div>
      <section data-ev-id="ev_ad0d65c3d9" className="flex flex-col gap-4" aria-labelledby="upcoming-title">
        <h2 data-ev-id="ev_177414c6e1" id="upcoming-title" className="font-heading text-xl font-semibold">Bevorstehende Reisen</h2>
        {upcoming.length ?
        <BookingCards bookings={upcoming} onChanged={onChanged} /> :
        <p data-ev-id="ev_bb4e641624" className={`${cardCls} p-6 text-sm text-muted-foreground`}>Keine bevorstehenden Reisen.</p>}
      </section>
      {past.length > 0 &&
      <section data-ev-id="ev_4d620d15c3" className="flex flex-col gap-4" aria-labelledby="past-title">
          <h2 data-ev-id="ev_452f02f5fd" id="past-title" className="font-heading text-xl font-semibold">Vergangene & stornierte Buchungen</h2>
          <BookingCards bookings={past} onChanged={onChanged} />
        </section>
      }
    </div>);

}

function BookingCards({ bookings, onChanged }: {bookings: Booking[];onChanged: () => void;}) {
  const today = new Date().toISOString().slice(0, 10);
  return (
    <ul data-ev-id="ev_9225483c51" className="grid gap-4 md:grid-cols-2">
			{bookings.map((b) =>
      <li data-ev-id="ev_393ecb6fef" key={b.id} className={`${cardCls} flex flex-col gap-3 p-5`}>
					<div data-ev-id="ev_4f31127e49" className="flex items-start justify-between gap-3">
						<div data-ev-id="ev_822c507c1d">
							{b.properties ?
            <Link data-ev-id="ev_54a8f201bc" to={propertyPath(b.properties.slug, b.properties.business_type)} className="font-heading text-lg font-semibold hover:text-primary">
									{b.properties.name}
								</Link> :

            <span data-ev-id="ev_b6259fe693" className="font-heading text-lg font-semibold">Unterkunft</span>
            }
							<p data-ev-id="ev_e6b43eb5c4" className="text-sm text-muted-foreground">
								{formatDate(b.check_in)} – {formatDate(b.check_out)} · {nightsBetween(b.check_in, b.check_out)} Nächte · {partyLabel(b.guests, b.children)}
							</p>
						</div>
						<StatusBadge status={b.status} />
					</div>
					<p data-ev-id="ev_3f43d41980" className="font-heading text-xl font-bold">{formatEuro(b.total_price)}</p>
					{b.meal_plan && <p data-ev-id="ev_41837b1625" className="text-sm text-muted-foreground">Verpflegung: {mealLabel(b.meal_plan)}</p>}
					{b.status === 'cancelled' && b.cancellation_reason && <p data-ev-id="ev_9efe4a2352" className="text-sm text-muted-foreground">Stornogrund: {b.cancellation_reason}</p>}
					{b.status === 'confirmed' && b.properties?.checkin_enabled !== false &&
        <GuestCheckinCard token={b.checkin_token} pin={b.checkin_pin} checkedInAt={b.checked_in_at} checkedOutAt={b.checked_out_at} />
        }
					{b.status !== 'cancelled' && b.check_in > today && <CancelBooking booking={b} onDone={onChanged} />}
					{b.status === 'confirmed' && b.check_out <= today && <BookingReview booking={b} />}
				</li>
      )}
		</ul>);

}

function CancelBooking({ booking, onDone }: {booking: Booking;onDone: () => void;}) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function cancel() {
    if (!supabase) return;
    setBusy(true);
    setError(null);
    const { error: err } = await supabase.
    from('bookings').
    update({ status: 'cancelled', cancellation_reason: reason.trim() || 'Storniert durch den Gast' }).
    eq('id', booking.id);
    setBusy(false);
    if (err) return setError('Die Stornierung ist fehlgeschlagen. Bitte kontaktieren Sie den Gastgeber.');
    notify('booking_status', booking.id);
    onDone();
  }

  if (!open) {
    return (
      <button data-ev-id="ev_54634e78b5" type="button" onClick={() => setOpen(true)} className="self-start text-sm font-medium text-red-700 hover:underline">
        Buchung stornieren
      </button>);
  }
  return (
    <div data-ev-id="ev_42879a918b" className="flex flex-col gap-3 rounded-md border border-red-200 bg-red-50 p-4">
      <p data-ev-id="ev_e57129fda5" className="text-sm text-red-900">
        Möchten Sie diese Buchung wirklich stornieren? Es gelten die Stornobedingungen von {booking.properties?.name ?? 'der Unterkunft'}. Sie erhalten eine Stornobestätigung per E-Mail.
      </p>
      <label data-ev-id="ev_b9fbe9866c" className="text-sm font-medium text-ink">
        Grund (optional)
        <input data-ev-id="ev_51e50a0b42" value={reason} maxLength={500} onChange={(e) => setReason(e.target.value)} className="mt-1.5 w-full rounded-md border border-input bg-white px-3 py-2" />
      </label>
      <ErrorNote message={error} />
      <div data-ev-id="ev_65041661f4" className="flex flex-wrap gap-2">
        <button data-ev-id="ev_a79ef2850d" type="button" disabled={busy} onClick={cancel} className="inline-flex min-h-10 items-center rounded-md bg-red-700 px-4 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-60">
          {busy ? 'Wird storniert …' : 'Ja, stornieren'}
        </button>
        <button data-ev-id="ev_fb30daad8a" type="button" onClick={() => setOpen(false)} className={btnGhost}>
          Abbrechen
        </button>
      </div>
    </div>);

}

interface InvoiceListProps {
  invoices: Invoice[];
  bookingMap: Map<string, Booking>;
  propMap: Map<string, PropertyRef>;
  onError: (e: string | null) => void;
}

function InvoiceList({ invoices, bookingMap, propMap, onError }: InvoiceListProps) {
  if (!invoices.length) return <div data-ev-id="ev_b48c8a7a8d" className={`${cardCls} p-10 text-center text-muted-foreground`}>Noch keine Rechnungen vorhanden.</div>;
  return (
    <ul data-ev-id="ev_b7a628a0a8" className={`${cardCls} divide-y divide-border overflow-hidden`}>
			{invoices.map((inv) => {
        const b = bookingMap.get(inv.booking_id);
        return (
          <li data-ev-id="ev_1a744866f0" key={inv.id} className="flex flex-wrap items-center gap-4 px-6 py-4">
						<span data-ev-id="ev_9f081db277" className="grid h-10 w-10 shrink-0 place-items-center rounded-md bg-secondary text-primary">
							<FileText className="h-5 w-5" aria-hidden="true" />
						</span>
						<div data-ev-id="ev_9b8b2086af" className="min-w-0 flex-1">
							<p data-ev-id="ev_7234648e24" className="truncate font-medium">{inv.file_name}</p>
							<p data-ev-id="ev_18afc53348" className="text-sm text-muted-foreground">
								{propMap.get(inv.property_id)?.name ?? 'Unterkunft'}
								{b ? ` · ${formatDate(b.check_in)}–${formatDate(b.check_out)}` : ''} · {formatDateTime(inv.created_at)}
							</p>
						</div>
						<span data-ev-id="ev_8ba314ddd2" className="font-heading font-bold">{formatEuro(inv.amount)}</span>
						<button data-ev-id="ev_decef5ee9a" type="button" className={btnGhost} onClick={async () => onError(await openInvoice(inv.file_path))}>
							<Download className="h-4 w-4" aria-hidden="true" /> Öffnen
						</button>
					</li>);

      })}
		</ul>);

}

function GuestMessages({ messages, properties, onSent }: {messages: Message[];properties: PropertyRef[];onSent: (m: Message) => void;}) {
  const { user } = useAuth();
  const [selected, setSelected] = useState<string | null>(null);
  const active = properties.find((p) => p.id === selected) ?? properties[0];

  if (!properties.length) return <EmptyHint text="Noch keine Nachrichten. Kontaktieren Sie einen Gastgeber über seine Hotelseite." />;

  async function send(body: string) {
    if (!supabase || !user || !active) return 'Nicht verbunden.';
    const { data, error } = await supabase.
    from('messages').
    insert({
      property_id: active.id,
      guest_id: user.id,
      sender_id: user.id,
      sender_role: 'guest',
      guest_name: user.user_metadata?.full_name as string | undefined ?? null,
      guest_email: user.email ?? null,
      body
    }).
    select().
    single();
    if (error) return error.message;
    if (data) {
      onSent(data);
      notify('message', data.id);
    }
    return null;
  }

  return (
    <div data-ev-id="ev_29d0f83add" className="grid gap-6 lg:grid-cols-[18rem_1fr]">
			<ul data-ev-id="ev_aaf4f41e6b" className={`${cardCls} divide-y divide-border self-start overflow-hidden`}>
				{properties.map((p) => {
          const last = [...messages].reverse().find((m) => m.property_id === p.id);
          const isActive = p.id === active?.id;
          return (
            <li data-ev-id="ev_b547527335" key={p.id}>
							<button data-ev-id="ev_755e7d14dc"
              type="button"
              onClick={() => setSelected(p.id)}
              aria-current={isActive}
              className={`flex w-full flex-col gap-0.5 px-5 py-4 text-left transition ${isActive ? 'bg-secondary' : 'hover:bg-muted'}`}>
                
								<span data-ev-id="ev_b400803def" className="flex items-center justify-between gap-2 font-semibold">
									{p.name}
									{last?.sender_role === 'company' && <span data-ev-id="ev_75f79b3588" className="h-2 w-2 rounded-full bg-accent" aria-label="Neue Antwort" />}
								</span>
								<span data-ev-id="ev_04f578c577" className="truncate text-sm text-muted-foreground">{last?.body ?? 'Noch keine Nachrichten'}</span>
							</button>
						</li>);

        })}
			</ul>
			{active &&
      <MessageThread
        title={active.name}
        subtitle="Nachrichten mit dem Gastgeber"
        messages={messages.filter((m) => m.property_id === active.id)}
        viewer="guest"
        onSend={send} />

      }
		</div>);

}