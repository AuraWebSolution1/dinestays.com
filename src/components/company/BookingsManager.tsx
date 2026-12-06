import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Check, CheckCircle2, LogIn, LogOut, Plus, Send, StickyNote, Trash2, X } from 'lucide-react';
import { mealLabel } from '@/lib/meals';
import type { TablesUpdate } from '@/integrations/supabase/helpers';
import { BookingNotes } from '@/components/company/BookingNotes';
import { partyLabel, toCount } from '@/lib/party';
import { notify, sendNotify } from '@/lib/notify';
import { paymentLabel, parseExtras } from '@/lib/hotel';
import type { Tables } from '@/integrations/supabase/helpers';
import { supabase } from '@/integrations/supabase/client';
import { ErrorNote, Spinner, StatusBadge } from '@/components/ui-bits';
import { btnGhost, btnPrimary, btnSecondary, cardCls, inputCls, labelCls } from '@/lib/ui';
import { formatDate, formatDateTime, formatEuro, nightsBetween, todayISO } from '@/lib/format';

type Property = Tables<'properties'>;
type Booking = Tables<'bookings'>;
type Filter = 'all' | 'pending' | 'confirmed' | 'cancelled';

const filters: {id: Filter;label: string;}[] = [
{ id: 'all', label: 'Alle' },
{ id: 'pending', label: 'Angefragt' },
{ id: 'confirmed', label: 'Bestätigt' },
{ id: 'cancelled', label: 'Storniert' }];


export function BookingsManager({ property }: {property: Property;}) {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>('all');
  const [showForm, setShowForm] = useState(false);
  const [openNotes, setOpenNotes] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [sending, setSending] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!supabase) return;
    const { data, error: err } = await supabase.
    from('bookings').
    select('*').
    eq('property_id', property.id).
    order('check_in', { ascending: true });
    if (err) setError(err.message);else
    setBookings(data ?? []);
    setLoading(false);
  }, [property.id]);

  useEffect(() => {
    load();
  }, [load]);

  const stats = useMemo(() => {
    const today = todayISO();
    return {
      pending: bookings.filter((b) => b.status === 'pending').length,
      upcoming: bookings.filter((b) => b.status === 'confirmed' && b.check_in >= today).length,
      revenue: bookings.filter((b) => b.status === 'confirmed').reduce((s, b) => s + Number(b.total_price ?? 0), 0)
    };
  }, [bookings]);

  const visible = filter === 'all' ? bookings : bookings.filter((b) => b.status === filter);

  async function update(b: Booking, patch: TablesUpdate<'bookings'>) {
    if (!supabase) return false;
    setError(null);
    setInfo(null);
    const { error: err } = await supabase.from('bookings').update(patch).eq('id', b.id).eq('property_id', property.id);
    if (err) {
      setError(err.message);
      return false;
    }
    setBookings((list) => list.map((x) => x.id === b.id ? { ...x, ...patch } as Booking : x));
    return true;
  }

  async function confirmBooking(b: Booking) {
    if (!(await update(b, { status: 'confirmed', cancelled_at: null, cancellation_reason: null }))) return;
    notify('booking_status', b.id);
    setInfo(`Buchung bestätigt – die Buchungsbestätigung mit Check-in-QR-Code und PIN geht an ${b.guest_email}.`);
  }

  async function cancelBooking(b: Booking) {
    const reason = window.prompt(`Buchung von ${b.guest_name} stornieren?\n\nOptional: Grund der Stornierung (erscheint in der Stornobestätigung an den Gast).`, '');
    if (reason === null) return;
    if (!(await update(b, { status: 'cancelled', cancelled_at: new Date().toISOString(), cancellation_reason: reason.trim() || null }))) return;
    notify('booking_status', b.id);
    setInfo(`Buchung storniert – die Stornobestätigung geht an ${b.guest_email}.`);
  }

  async function resend(b: Booking) {
    setError(null);
    setInfo(null);
    setSending(b.id);
    const err = await sendNotify('booking_status', b.id);
    setSending(null);
    if (err) return setError(err);
    setInfo(`${b.status === 'cancelled' ? 'Stornobestätigung' : 'Buchungsbestätigung'} wurde an ${b.guest_email} gesendet.`);
  }

  async function remove(b: Booking) {
    if (!supabase) return;
    if (!window.confirm(`Buchung von ${b.guest_name} endgültig löschen? Zugehörige Rechnungen werden ebenfalls entfernt.`)) return;
    const { error: err } = await supabase.from('bookings').delete().eq('id', b.id).eq('property_id', property.id);
    if (err) return setError(err.message);
    setBookings((list) => list.filter((x) => x.id !== b.id));
  }

  return (
    <div data-ev-id="ev_15bb42e994" className="flex flex-col gap-6">
			<div data-ev-id="ev_68698a6187" className="grid gap-4 sm:grid-cols-3">
				{[
        { label: 'Offene Anfragen', value: String(stats.pending) },
        { label: 'Kommende Anreisen', value: String(stats.upcoming) },
        { label: 'Umsatz bestätigt', value: formatEuro(stats.revenue) }].
        map((s) =>
        <div data-ev-id="ev_81b4783acc" key={s.label} className={`${cardCls} p-5`}>
						<p data-ev-id="ev_f2ada164d4" className="text-sm text-muted-foreground">{s.label}</p>
						<p data-ev-id="ev_31f2810661" className="mt-1 font-heading text-2xl font-bold">{s.value}</p>
					</div>
        )}
			</div>

			<div data-ev-id="ev_ad4a69e472" className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
				<div data-ev-id="ev_8991ed2d8c" className="flex flex-wrap gap-1.5" role="group" aria-label="Nach Status filtern">
					{filters.map((f) =>
          <button data-ev-id="ev_a1633bdd01"
          key={f.id}
          type="button"
          aria-pressed={filter === f.id}
          onClick={() => setFilter(f.id)}
          className={`min-h-10 rounded-md px-3.5 text-sm font-medium transition ${
          filter === f.id ? 'bg-ink text-white' : 'bg-white text-ink ring-1 ring-border hover:bg-muted'}`
          }>
            
							{f.label}
						</button>
          )}
				</div>
				<button data-ev-id="ev_28defc6e38" type="button" onClick={() => setShowForm((s) => !s)} className={showForm ? btnSecondary : btnPrimary}>
					{showForm ? <X className="h-4 w-4" aria-hidden="true" /> : <Plus className="h-4 w-4" aria-hidden="true" />}
					{showForm ? 'Abbrechen' : 'Buchung eintragen'}
				</button>
			</div>

			{showForm &&
      <NewBookingForm
        property={property}
        onCreated={(b) => {
          setBookings((list) => [...list, b].sort((x, y) => x.check_in.localeCompare(y.check_in)));
          setShowForm(false);
        }} />

      }

			<ErrorNote message={error} />
			{info &&
      <p data-ev-id="ev_89fd0db6fc" role="status" className="flex items-start gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
					<CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /> {info}
				</p>
      }

			<div data-ev-id="ev_aa37fb3a87" className={`${cardCls} overflow-hidden`}>
				{loading ?
        <div data-ev-id="ev_690adace39" className="flex justify-center p-10">
						<Spinner />
					</div> :
        visible.length === 0 ?
        <p data-ev-id="ev_6cd479e712" className="p-10 text-center text-muted-foreground">
						Keine Buchungen vorhanden. Gäste können über Ihre Hotelseite anfragen, oder Sie tragen Buchungen selbst ein.
					</p> :

        <ul data-ev-id="ev_dd2509f5ef" className="divide-y divide-border">
						{visible.map((b) =>
          <li data-ev-id="ev_7a50be62be" key={b.id} className="grid gap-3 p-5 lg:grid-cols-[1.4fr_1.2fr_0.8fr_auto] lg:items-center">
								{(() => {
              const extras = parseExtras(b.extras);
              const details = [
              b.room_name,
              b.rate_plan_name,
              b.meal_plan ? `${mealLabel(b.meal_plan)}${Number(b.meal_total) > 0 ? ` (${formatEuro(b.meal_total)})` : ''}` : null,
              b.payment_method ? paymentLabel(b.payment_method) : null,
              b.guest_phone,
              b.status === 'confirmed' ? `Check-in-PIN ${b.checkin_pin}` : null,
              b.checked_in_at ? `Eingecheckt ${formatDateTime(b.checked_in_at)}` : null,
              b.checked_out_at ? `Ausgecheckt ${formatDateTime(b.checked_out_at)}` : null,
              b.status === 'cancelled' && b.cancelled_at ? `Storniert ${formatDateTime(b.cancelled_at)}` : null,
              b.status === 'cancelled' && b.cancellation_reason ? `Grund: ${b.cancellation_reason}` : null].
              filter(Boolean) as string[];
              return details.length > 0 || extras.length > 0 ?
              <div data-ev-id="ev_8bafc9f628" className="flex flex-wrap gap-1.5 text-xs lg:order-last lg:col-span-4">
											{details.map((d) => <span data-ev-id="ev_80fcb90d42" key={d} className="rounded bg-secondary px-2 py-0.5 font-medium text-primary">{d}</span>)}
											{extras.map((x) => <span data-ev-id="ev_eb096220f7" key={x.id} className="rounded bg-accent/10 px-2 py-0.5 font-medium text-accent">+ {x.name} ({formatEuro(x.total)})</span>)}
										</div> :
              null;
            })()}
								{openNotes === b.id &&
            <div data-ev-id="ev_140af4f272" className="lg:order-last lg:col-span-4">
										<BookingNotes bookingId={b.id} propertyId={property.id} />
									</div>
            }
								<div data-ev-id="ev_cd2049a792" className="min-w-0">
									<p data-ev-id="ev_5107549ccf" className="flex items-center gap-2 font-semibold">
										{b.guest_name} <StatusBadge status={b.status} />
									</p>
									<p data-ev-id="ev_7215e1da3c" className="truncate text-sm text-muted-foreground">{b.guest_email}</p>
									{b.notes && <p data-ev-id="ev_0ca417a8b5" className="mt-1 text-sm text-ink/80">„{b.notes}“</p>}
								</div>
								<div data-ev-id="ev_e1c1758be9" className="text-sm">
									<p data-ev-id="ev_5dd71f9c8f" className="font-medium">
										{formatDate(b.check_in)} – {formatDate(b.check_out)}
									</p>
									<p data-ev-id="ev_e20e6f9f07" className="text-muted-foreground">
										{nightsBetween(b.check_in, b.check_out)} Nächte · {partyLabel(b.guests, b.children)} ·{' '}
										{b.created_by === 'company' ? 'selbst eingetragen' : 'Online-Anfrage'}
									</p>
								</div>
								<p data-ev-id="ev_2c18bdf6c8" className="font-heading font-bold">{formatEuro(b.total_price)}</p>
								<div data-ev-id="ev_b100c43953" className="flex flex-wrap gap-1">
									{b.status !== 'confirmed' &&
              <button data-ev-id="ev_f4c81a96fb" type="button" onClick={() => confirmBooking(b)} className={`${btnGhost} text-emerald-700`}>
											<Check className="h-4 w-4" aria-hidden="true" /> Bestätigen
										</button>
              }
									{b.status !== 'cancelled' &&
              <button data-ev-id="ev_751ef3dfec" type="button" onClick={() => cancelBooking(b)} className={btnGhost}>
											<X className="h-4 w-4" aria-hidden="true" /> Stornieren
										</button>
              }
									{b.status === 'confirmed' && !b.checked_in_at &&
              <button data-ev-id="ev_edf8a15ca0" type="button" onClick={() => update(b, { checked_in_at: new Date().toISOString() })} className={`${btnGhost} text-primary`}>
											<LogIn className="h-4 w-4" aria-hidden="true" /> Einchecken
										</button>
              }
									{b.status === 'confirmed' && b.checked_in_at && !b.checked_out_at &&
              <button data-ev-id="ev_eb0164115e" type="button" onClick={() => update(b, { checked_out_at: new Date().toISOString() })} className={`${btnGhost} text-primary`}>
											<LogOut className="h-4 w-4" aria-hidden="true" /> Auschecken
										</button>
              }
									{b.status !== 'pending' &&
              <button data-ev-id="ev_108dd617aa" type="button" disabled={sending === b.id} onClick={() => resend(b)} className={btnGhost} title={b.status === 'cancelled' ? 'Stornobestätigung erneut senden' : 'Buchungsbestätigung erneut senden'}>
											<Send className="h-4 w-4" aria-hidden="true" /> {sending === b.id ? 'Sendet …' : b.status === 'cancelled' ? 'Storno-Mail' : 'Bestätigung senden'}
										</button>
              }
									<button data-ev-id="ev_376f807c4c" type="button" onClick={() => setOpenNotes((o) => o === b.id ? null : b.id)} aria-expanded={openNotes === b.id} className={`${btnGhost} text-amber-800`}>
										<StickyNote className="h-4 w-4" aria-hidden="true" /> Notizen
									</button>
									<button data-ev-id="ev_fa56258ec5" type="button" onClick={() => remove(b)} className={`${btnGhost} text-red-700`} aria-label={`Buchung von ${b.guest_name} löschen`}>
										<Trash2 className="h-4 w-4" aria-hidden="true" />
									</button>
								</div>
							</li>
          )}
					</ul>
        }
			</div>
		</div>);

}

function NewBookingForm({ property, onCreated }: {property: Property;onCreated: (b: Booking) => void;}) {
  const [form, setForm] = useState({
    guest_name: '',
    guest_email: '',
    check_in: todayISO(),
    check_out: '',
    guests: '2',
    children: '0',
    total_price: '',
    status: 'confirmed' as Booking['status'],
    notes: ''
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const nights = nightsBetween(form.check_in, form.check_out);
  const suggested = nights * Number(property.price_per_night);

  const set = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    setError(null);
    if (nights < 1) return setError('Die Abreise muss nach der Anreise liegen.');
    setBusy(true);
    const { data, error: err } = await supabase.
    from('bookings').
    insert({
      property_id: property.id,
      guest_name: form.guest_name.trim(),
      guest_email: form.guest_email.trim().toLowerCase(),
      check_in: form.check_in,
      check_out: form.check_out,
      guests: toCount(form.guests, 1),
      children: Math.min(19, toCount(form.children)),
      total_price: form.total_price ? Number(form.total_price.replace(',', '.')) : suggested,
      status: form.status,
      notes: form.notes.trim() || null,
      created_by: 'company'
    }).
    select().
    single();
    setBusy(false);
    if (err) return setError(err.message);
    if (data) {
      onCreated(data);
      notify('booking_created', data.id);
    }
  }

  return (
    <form data-ev-id="ev_05314f4ef3" onSubmit={submit} className={`${cardCls} grid gap-4 p-6 sm:grid-cols-2 lg:grid-cols-4`}>
			<h2 data-ev-id="ev_81070af99a" className="font-heading text-lg font-semibold sm:col-span-2 lg:col-span-4">Neue Buchung eintragen</h2>
			<label data-ev-id="ev_8c0e54e2c7" className={`${labelCls} lg:col-span-2`}>
				Name des Gastes
				<input data-ev-id="ev_96dce741a3" required value={form.guest_name} onChange={(e) => set('guest_name', e.target.value)} className={inputCls} />
			</label>
			<label data-ev-id="ev_cd3618b17a" className={`${labelCls} lg:col-span-2`}>
				E-Mail des Gastes
				<input data-ev-id="ev_568084d5de" type="email" required value={form.guest_email} onChange={(e) => set('guest_email', e.target.value)} className={inputCls} />
			</label>
			<label data-ev-id="ev_4d01af375f" className={labelCls}>
				Anreise
				<input data-ev-id="ev_a258b3a930" type="date" required value={form.check_in} onChange={(e) => set('check_in', e.target.value)} className={inputCls} />
			</label>
			<label data-ev-id="ev_23b9c7b956" className={labelCls}>
				Abreise
				<input data-ev-id="ev_59e8d34960" type="date" required min={form.check_in} value={form.check_out} onChange={(e) => set('check_out', e.target.value)} className={inputCls} />
			</label>
			<label data-ev-id="ev_b63612587e" className={labelCls}>
				Erwachsene
				<input data-ev-id="ev_28a95de626" type="number" min={1} max={20} value={form.guests} onChange={(e) => set('guests', e.target.value)} className={inputCls} />
			</label>
			<label data-ev-id="ev_77c098f21a" className={labelCls}>
				Kinder
				<input data-ev-id="ev_04cf359d21" type="number" min={0} max={19} value={form.children} onChange={(e) => set('children', e.target.value)} className={inputCls} />
			</label>
			<label data-ev-id="ev_20716598c1" className={labelCls}>
				Status
				<select data-ev-id="ev_f5665f12bc" value={form.status} onChange={(e) => set('status', e.target.value)} className={inputCls}>
					<option data-ev-id="ev_095d0dc35e" value="confirmed">Bestätigt</option>
					<option data-ev-id="ev_11d9f11d01" value="pending">Angefragt</option>
				</select>
			</label>
			<label data-ev-id="ev_7668941ac6" className={labelCls}>
				Gesamtpreis (€)
				<input data-ev-id="ev_8732c63fa3"
        inputMode="decimal"
        value={form.total_price}
        onChange={(e) => set('total_price', e.target.value)}
        placeholder={nights ? String(suggested) : ''}
        className={inputCls} />
        
			</label>
			<label data-ev-id="ev_87cf2681fa" className={`${labelCls} sm:col-span-2 lg:col-span-3`}>
				Notiz (optional)
				<input data-ev-id="ev_016a650c87" value={form.notes} onChange={(e) => set('notes', e.target.value)} className={inputCls} />
			</label>
			<p data-ev-id="ev_cd57bd3b55" className="text-sm text-muted-foreground sm:col-span-2 lg:col-span-4">
				Tipp: Registriert sich der Gast mit derselben E-Mail-Adresse, sieht er diese Buchung und alle Rechnungen in seinem Gastbereich.
			</p>
			<div data-ev-id="ev_69b6de6ec2" className="sm:col-span-2 lg:col-span-4">
				<ErrorNote message={error} />
			</div>
			<div data-ev-id="ev_2043c18412" className="flex justify-end sm:col-span-2 lg:col-span-4">
				<button data-ev-id="ev_80274e6768" type="submit" disabled={busy} className={btnPrimary}>
					{busy ? 'Wird gespeichert …' : 'Buchung speichern'}
				</button>
			</div>
		</form>);

}