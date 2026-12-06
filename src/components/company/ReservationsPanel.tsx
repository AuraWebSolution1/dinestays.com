import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { AlertTriangle, ChevronLeft, ChevronRight, Phone, Plus, StickyNote, Users } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/helpers';
import { supabase } from '@/integrations/supabase/client';
import { ErrorNote, Spinner } from '@/components/ui-bits';
import { btnGhost, btnPrimary, btnSecondary, cardCls, inputCls, labelCls } from '@/lib/ui';
import { RES_STATUS, addDays, callReservations, isClosedDay, isoDate, peakSeats, seatLevel, seatsUsedAt } from '@/lib/restaurant';
import { ReservationMonthCalendar } from '@/components/company/ReservationMonthCalendar';
import { SeatLight } from '@/components/restaurant/SeatLight';

type Reservation = Tables<'table_reservations'>;

/** Table reservations of a Gasthaus: day view, status (erschienen / No-Show), phone reservations. */
export function ReservationsPanel({ property, onSaved }: {property: Tables<'properties'>;onSaved: (p: Tables<'properties'>) => void;}) {
  const [version, setVersion] = useState(0);
  const [date, setDate] = useState(isoDate());
  const [rows, setRows] = useState<Reservation[]>([]);
  const [noShows, setNoShows] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  const load = useCallback(async () => {
    if (!supabase) return;
    const [r, n] = await Promise.all([
    supabase.from('table_reservations').select('*').eq('property_id', property.id).eq('reservation_date', date).order('start_time'),
    supabase.from('table_reservations').select('guest_email').eq('property_id', property.id).eq('status', 'no_show').limit(1000)]
    );
    if (r.error) setError(r.error.message);
    setRows(r.data ?? []);
    const counts: Record<string, number> = {};
    for (const x of n.data ?? []) {
      const k = x.guest_email.toLowerCase();
      if (k.includes('@')) counts[k] = (counts[k] ?? 0) + 1;
    }
    setNoShows(counts);
    setVersion((v) => v + 1);
    setLoading(false);
  }, [property.id, date]);

  useEffect(() => {
    load();
  }, [load]);

  async function setStatus(id: string, status: string) {
    if (!supabase) return;
    if (status === 'cancelled' && !window.confirm('Reservierung wirklich stornieren?')) return;
    const { error: err } = await supabase.from('table_reservations').update({ status }).eq('id', id);
    if (err) return setError(err.message);
    if (status === 'cancelled') void callReservations({ action: 'company_notify', id });
    load();
  }

  const active = rows.filter((r) => r.status !== 'cancelled');
  const guests = active.reduce((s, r) => s + r.party_size, 0);
  const peak = useMemo(() => peakSeats(rows, property.reservation_duration_minutes), [rows, property.reservation_duration_minutes]);
  const seats = property.reservation_seats;
  const freeSeats = Math.max(0, seats - peak);
  const dayClosed = isClosedDay(property, date);

  const dateLabel = new Date(`${date}T12:00:00`).toLocaleDateString('de-DE', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' });

  return (
    <div data-ev-id="ev_34fa06d603" className="flex flex-col gap-6">
			<div data-ev-id="ev_647b3752c3" className={`${cardCls} flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between`}>
				<div data-ev-id="ev_aebf86dd4d" className="flex items-center gap-2">
					<button data-ev-id="ev_6c8364f9d5" type="button" onClick={() => setDate(addDays(date, -1))} className={btnGhost} aria-label="Vorheriger Tag">
						<ChevronLeft className="h-5 w-5" aria-hidden="true" />
					</button>
					<input data-ev-id="ev_f0d22784c9" type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} aria-label="Datum" className={`${inputCls} mt-0 w-44`} />
					<button data-ev-id="ev_6d2525d2f8" type="button" onClick={() => setDate(addDays(date, 1))} className={btnGhost} aria-label="Nächster Tag">
						<ChevronRight className="h-5 w-5" aria-hidden="true" />
					</button>
					<button data-ev-id="ev_e9be9e6e3b" type="button" onClick={() => setDate(isoDate())} className={btnGhost}>Heute</button>
				</div>
				<button data-ev-id="ev_f5a3739828" type="button" onClick={() => setShowForm((v) => !v)} className={btnPrimary}>
					<Plus className="h-4 w-4" aria-hidden="true" /> Telefonische Reservierung
				</button>
			</div>

			<ReservationMonthCalendar property={property} date={date} onPick={setDate} version={version} onSaved={onSaved} />

			{showForm && <PhoneReservationForm property={property} defaultDate={date} onSaved={() => {setShowForm(false);load();}} />}

			<div data-ev-id="ev_seatlight01" className={`${cardCls} p-5`}>
				<SeatLight
          level={dayClosed ? null : seatLevel(freeSeats, seats)}
          title={dayClosed ? 'An diesem Tag geschlossen bzw. online gesperrt' : freeSeats === 0 ? 'Zur Spitzenzeit ausgebucht' : `Noch ${freeSeats} von ${seats} Plätzen frei`}
          text={dayClosed ? 'Telefonische Reservierungen können trotzdem eingetragen werden.' : `Belegt zur Spitzenzeit: ${peak} Plätze · Aufenthaltsdauer ${property.reservation_duration_minutes} Min.`}
          free={dayClosed ? undefined : freeSeats}
          total={seats} />
			</div>

			<dl data-ev-id="ev_66fe02545f" className="grid grid-cols-3 gap-4">
				{[
        { label: 'Reservierungen', value: String(active.length) },
        { label: 'Gäste', value: String(guests) },
        { label: 'Höchste Auslastung', value: `${peak} / ${property.reservation_seats}` }].
        map((s) =>
        <div data-ev-id="ev_f25f53e8c4" key={s.label} className={`${cardCls} p-5`}>
						<dt data-ev-id="ev_e5a72323ee" className="text-sm text-muted-foreground">{s.label}</dt>
						<dd data-ev-id="ev_d8a8005e0c" className="mt-1 font-heading text-2xl font-bold tabular-nums">{s.value}</dd>
					</div>
        )}
			</dl>

			<section data-ev-id="ev_da8647acd5" className={`${cardCls} overflow-hidden`}>
				<h2 data-ev-id="ev_60ffb0f4e9" className="border-b border-border px-5 py-4 font-heading text-lg font-semibold">{dateLabel}</h2>
				<ErrorNote message={error} />
				{loading ?
        <div data-ev-id="ev_00db2cf5e3" className="flex justify-center p-10"><Spinner /></div> :
        rows.length === 0 ?
        <p data-ev-id="ev_c9c00aa35e" className="px-5 py-10 text-center text-muted-foreground">Für diesen Tag gibt es keine Reservierungen.</p> :

        <ul data-ev-id="ev_0274ae1ad3" className="divide-y divide-border">
						{rows.map((r) => {
            const st = RES_STATUS[r.status] ?? RES_STATUS.confirmed;
            const ns = noShows[r.guest_email.toLowerCase()] ?? 0;
            return (
              <li data-ev-id="ev_e3ab7c668b" key={r.id} className={`flex flex-col gap-3 px-5 py-4 lg:flex-row lg:items-center ${r.status === 'cancelled' ? 'opacity-60' : ''}`}>
									<p data-ev-id="ev_196ff78192" className="w-16 shrink-0 font-heading text-xl font-bold tabular-nums">{r.start_time.slice(0, 5)}</p>
									<div data-ev-id="ev_94bbedc043" className="min-w-0 flex-1">
										<p data-ev-id="ev_d7bc6ced4c" className="flex flex-wrap items-center gap-2 font-semibold">
											{r.guest_name}
											<span data-ev-id="ev_3fed0df182" className="flex items-center gap-1 text-sm font-medium text-muted-foreground"><Users className="h-4 w-4" aria-hidden="true" />{r.party_size}</span>
											<span data-ev-id="ev_86747a890d" className={`inline-flex items-center rounded px-2 py-0.5 text-xs font-semibold ring-1 ring-inset ${st.className}`}>{st.label}</span>
											{r.created_by === 'company' && <span data-ev-id="ev_581af19bce" className="text-xs text-muted-foreground">telefonisch</span>}
											{ns > 0 &&
                    <span data-ev-id="ev_808690ceb2" className="inline-flex items-center gap-1 rounded bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-700 ring-1 ring-red-300 ring-inset">
													<AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" /> {ns}× nicht erschienen
												</span>
                    }
										</p>
										<p data-ev-id="ev_3cf0d14d51" className="mt-0.5 flex flex-wrap gap-x-4 text-sm text-muted-foreground">
											{r.guest_email.includes('@') && <span data-ev-id="ev_46b3cddbcd" className="break-all">{r.guest_email}</span>}
											{r.guest_phone && <a data-ev-id="ev_3c8cefef70" href={`tel:${r.guest_phone}`} className="flex items-center gap-1 hover:text-primary"><Phone className="h-3.5 w-3.5" aria-hidden="true" />{r.guest_phone}</a>}
										</p>
										{r.note && <p data-ev-id="ev_b990c9ea01" className="mt-1 flex items-start gap-1.5 text-sm text-ink/85"><StickyNote className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />{r.note}</p>}
										{(r.checked_in_at || r.checked_out_at) &&
                    <p data-ev-id="ev_res_qr_status" className="mt-1 text-sm font-medium text-emerald-700">
												{r.checked_in_at && `Per QR eingecheckt ${new Date(r.checked_in_at).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })} Uhr`}
												{r.checked_out_at && ` · ausgecheckt ${new Date(r.checked_out_at).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })} Uhr`}
											</p>
                    }
									</div>
									{r.status !== 'cancelled' &&
                <div data-ev-id="ev_3ef001b031" className="flex flex-wrap gap-2">
											{r.status !== 'completed' && <button data-ev-id="ev_295265c34c" type="button" onClick={() => setStatus(r.id, 'completed')} className={btnSecondary}>Erschienen</button>}
											{r.status !== 'no_show' && <button data-ev-id="ev_1ffcb3ddad" type="button" onClick={() => setStatus(r.id, 'no_show')} className={btnSecondary}>Nicht erschienen</button>}
											{r.status !== 'confirmed' && <button data-ev-id="ev_0dc8be1b25" type="button" onClick={() => setStatus(r.id, 'confirmed')} className={btnGhost}>Zurücksetzen</button>}
											{r.status === 'confirmed' && <button data-ev-id="ev_f81da45edb" type="button" onClick={() => setStatus(r.id, 'cancelled')} className={btnGhost}>Stornieren</button>}
										</div>
                }
								</li>);

          })}
					</ul>
        }
			</section>
		</div>);

}

function PhoneReservationForm({ property, defaultDate, onSaved }: {property: Tables<'properties'>;defaultDate: string;onSaved: () => void;}) {
  const [f, setF] = useState({ date: defaultDate, time: '19:00', party: '2', name: '', phone: '', email: '', note: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof typeof f, v: string) => setF((x) => ({ ...x, [k]: v }));
  const [dayRows, setDayRows] = useState<Reservation[] | null>(null);

  useEffect(() => {
    if (!supabase || !f.date) return;
    let active = true;
    supabase.from('table_reservations').select('*').eq('property_id', property.id).eq('reservation_date', f.date).in('status', ['confirmed', 'completed']).then(({ data }) => {
      if (active) setDayRows(data ?? []);
    });
    return () => {
      active = false;
    };
  }, [property.id, f.date]);

  const seats = property.reservation_seats;
  const validTime = /^\d{2}:\d{2}/.test(f.time);
  const freeAt = dayRows && validTime ? Math.max(0, seats - seatsUsedAt(dayRows, f.time, property.reservation_duration_minutes)) : null;
  const wanted = Math.floor(Number(f.party)) || 0;

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    const party = Math.floor(Number(f.party));
    if (!(party >= 1 && party <= 100)) return setError('Bitte 1 bis 100 Personen angeben.');
    setBusy(true);
    const { data: created, error: err } = await supabase.from('table_reservations').insert({
      property_id: property.id,
      guest_name: f.name.trim(),
      guest_email: f.email.trim().toLowerCase() || 'telefonisch',
      guest_phone: f.phone.trim() || null,
      reservation_date: f.date,
      start_time: f.time,
      party_size: party,
      note: f.note.trim() || null,
      status: 'confirmed',
      created_by: 'company'
    }).select('id').single();
    setBusy(false);
    if (err) return setError(err.message);
    if (created && f.email.includes('@')) void callReservations({ action: 'company_notify', id: created.id });
    onSaved();
  }

  return (
    <form data-ev-id="ev_5b273a1233" onSubmit={submit} className={`${cardCls} grid gap-4 p-6 sm:grid-cols-2 lg:grid-cols-3`}>
			<h3 data-ev-id="ev_4b2aabc0e1" className="font-heading text-lg font-semibold sm:col-span-2 lg:col-span-3">Telefonische Reservierung eintragen</h3>
			<label data-ev-id="ev_ef460954e3" className={labelCls}>Datum<input data-ev-id="ev_f6a4f08419" type="date" required value={f.date} onChange={(e) => set('date', e.target.value)} className={inputCls} /></label>
			<label data-ev-id="ev_ad9cb9d349" className={labelCls}>Uhrzeit<input data-ev-id="ev_6aaeee2fed" type="time" required value={f.time} onChange={(e) => set('time', e.target.value)} className={inputCls} /></label>
			<label data-ev-id="ev_e4184743ed" className={labelCls}>Personen<input data-ev-id="ev_40fa40372b" inputMode="numeric" required value={f.party} onChange={(e) => set('party', e.target.value.replace(/\D/g, ''))} className={inputCls} /></label>
			<label data-ev-id="ev_b4491c11ab" className={labelCls}>Name<input data-ev-id="ev_43d5bc2046" required maxLength={120} value={f.name} onChange={(e) => set('name', e.target.value)} className={inputCls} /></label>
			<label data-ev-id="ev_85aa76f63c" className={labelCls}>Telefon<input data-ev-id="ev_310aeeade0" type="tel" maxLength={40} value={f.phone} onChange={(e) => set('phone', e.target.value)} className={inputCls} /></label>
			<label data-ev-id="ev_ad014c68fe" className={labelCls}>E-Mail (optional)<input data-ev-id="ev_205d778be2" type="email" maxLength={254} value={f.email} onChange={(e) => set('email', e.target.value)} className={inputCls} /></label>
			<label data-ev-id="ev_6cee5e6cc3" className={`${labelCls} sm:col-span-2 lg:col-span-3`}>Hinweis (optional)<input data-ev-id="ev_1eea253950" maxLength={1000} value={f.note} onChange={(e) => set('note', e.target.value)} className={inputCls} /></label>
			<div data-ev-id="ev_seatlight02" className="rounded-md border border-border px-3 py-2.5 sm:col-span-2 lg:col-span-3">
				<SeatLight
          level={freeAt === null ? null : seatLevel(freeAt, seats)}
          title={freeAt === null ? 'Freie Plätze werden geladen ...' : `Um ${f.time} Uhr noch ${freeAt} von ${seats} Plätzen frei`}
          text={freeAt !== null && wanted > freeAt ? `Achtung: ${wanted} Personen überschreiten die freien Plätze.` : isClosedDay(property, f.date) ? 'An diesem Tag laut Öffnungszeiten geschlossen oder online gesperrt.' : undefined}
          free={freeAt ?? undefined}
          total={seats} />
			</div>
			<div data-ev-id="ev_e3bc444b95" className="flex flex-col gap-3 sm:col-span-2 lg:col-span-3">
				<ErrorNote message={error} />
				<p data-ev-id="ev_6421221136" className="text-xs text-muted-foreground">Telefonische Reservierungen werden immer eingetragen – auch wenn die Online-Kapazität erreicht ist.</p>
				<button data-ev-id="ev_16daacf4e6" type="submit" disabled={busy || !f.name.trim()} className={`${btnPrimary} self-start`}>{busy ? 'Wird gespeichert …' : 'Reservierung speichern'}</button>
			</div>
		</form>);

}