import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import type { Tables } from '@/integrations/supabase/helpers';
import { useAuth } from '@/contexts/AuthContext';
import { GuestGate } from '@/components/hotel/GuestGate';
import { ErrorNote } from '@/components/ui-bits';
import { btnAccent, btnPrimary, cardCls, inputCls, labelCls } from '@/lib/ui';
import { addDays, callReservations, isoDate, seatLevel, type Slot } from '@/lib/restaurant';
import { SeatLight } from '@/components/restaurant/SeatLight';
import { hotelPaths } from '@/lib/booking';
import { useHotelI18n } from '@/contexts/HotelI18nContext';

type Property = Tables<'properties'>;

interface SlotResult {
  closed: boolean;
  reason: string | null;
  slots: Slot[];
  seats?: number;
}

/** Table reservation in the same look and flow as the hotel booking form. Confirmed automatically while seats are free. */
interface Controlled {
  date: string;
  onDateChange: (d: string) => void;
  party: number;
  onPartyChange: (n: number) => void;
  onDomain?: boolean;
}

export function ReservationForm({ property, ...ctl }: {property: Property;} & Controlled) {
  const { t } = useHotelI18n();

  if (!property.reservation_enabled) {
    return (
      <section data-ev-id="ev_ba71df7a5f" id="reservieren" className={`${cardCls} scroll-mt-6 p-6`}>
				<h2 data-ev-id="ev_9cad5a401f" className="font-heading text-xl font-semibold">{t('Tisch reservieren')}</h2>
				<p data-ev-id="ev_03be1afddb" className="mt-1 text-sm text-muted-foreground">{t('Online-Reservierungen sind derzeit nicht möglich. Bitte rufen Sie uns an.')}</p>
				{property.phone &&
        <a data-ev-id="ev_e6bbfa9265" href={`tel:${property.phone}`} className={`${btnPrimary} mt-5 w-full`}>
						{property.phone}
					</a>
        }
			</section>);

  }

  return (
    <section data-ev-id="ev_6fe217df25" id="reservieren" className={`${cardCls} scroll-mt-6 p-6`} aria-labelledby="reserve-title">
			<h2 data-ev-id="ev_d7bb3a33fc" id="reserve-title" className="font-heading text-xl font-semibold">{t('Tisch reservieren')}</h2>
			<p data-ev-id="ev_3c9f168910" className="mt-1 text-sm text-muted-foreground">
				{t('bis {n} Personen · sofort bestätigt, solange Plätze frei sind', { n: property.reservation_max_party })}
			</p>
			<div data-ev-id="ev_7e6efc5dd7" className="mt-5">
				<GuestGate action={t('einen Tisch zu reservieren')}>
					<ReservationFields property={property} {...ctl} />
				</GuestGate>
			</div>
			{property.reservation_note && <p data-ev-id="ev_6eedcaed4e" className="mt-4 border-t border-border pt-4 text-xs leading-relaxed whitespace-pre-line text-muted-foreground">{property.reservation_note}</p>}
		</section>);

}

function ReservationFields({ property, date, onDateChange: setDate, party, onPartyChange: setParty, onDomain = false }: {property: Property;} & Controlled) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { t, locale } = useHotelI18n();
  const today = isoDate();
  const maxParty = property.reservation_max_party || 20;
  const [params] = useSearchParams();
  // Time from the portal search is preselected once, if it is still free
  const wantedTime = useRef(params.get('zeit') ?? '');
  const [time, setTime] = useState('');
  const [result, setResult] = useState<SlotResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [refresh, setRefresh] = useState(0);

  const [name, setName] = useState(() => user?.user_metadata?.full_name as string | undefined ?? '');
  const [phone, setPhone] = useState('');
  const [note, setNote] = useState('');
  const [website, setWebsite] = useState('');
  const [startedAt] = useState(() => Date.now());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setTime('');
    callReservations<SlotResult>({ action: 'slots', propertyId: property.id, date, party }).then(({ data, error: err }) => {
      if (!active) return;
      setError(err ?? null);
      setResult(data ?? null);
      if (wantedTime.current) {
        const w = wantedTime.current;
        wantedTime.current = '';
        if (data?.slots.some((s) => s.available && s.time === w)) setTime(w);
      }
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [property.id, date, party, refresh]);

  const slots = result?.slots ?? [];
  const freeSlots = slots.filter((s) => s.available);
  const dateLabel = new Date(`${date}T12:00:00`).toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' });

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!time) return setError(t('Bitte wählen Sie eine Uhrzeit.'));
    setBusy(true);
    const { data, error: err } = await callReservations<{reservation: {id: string;};}>({ action: 'reserve', propertyId: property.id, date, time, party, name, phone, note, website, startedAt });
    setBusy(false);
    if (err) {
      setError(t(err));
      if (err.includes('kein Tisch')) setRefresh((n) => n + 1);
      return;
    }
    const id = data?.reservation?.id;
    navigate(id ? `${hotelPaths(property.slug, onDomain, property.business_type).reserved}?id=${id}` : '/gast');
  }

  return (
    <form data-ev-id="ev_9ccd96e74d" onSubmit={submit} className="flex flex-col gap-4">
			<div data-ev-id="ev_6dabc7f396" className="grid grid-cols-2 gap-3">
				<label data-ev-id="ev_5f398e195f" className={labelCls}>
					{t('Datum')}
					<input data-ev-id="ev_b96c0bce02" type="date" required value={date} min={today} max={addDays(today, property.reservation_days_ahead)} onChange={(e) => e.target.value && setDate(e.target.value)} className={inputCls} />
				</label>
				<label data-ev-id="ev_40b25cb461" className={labelCls}>
					{t('Personen')}
					<input data-ev-id="ev_1fa3b66706" type="number" required min={1} max={maxParty} value={party} onChange={(e) => setParty(Math.min(maxParty, Math.max(1, Number(e.target.value) || 1)))} className={inputCls} />
				</label>
			</div>

			<div data-ev-id="ev_083d1eded2" className="rounded-md border border-border px-3 py-2.5">
				<AvailabilityLight loading={loading} result={result} free={freeSlots.length} total={slots.length} time={time} />
			</div>

			<label data-ev-id="ev_e498ecbc4f" className={labelCls}>
				{t('Uhrzeit')}
				<select data-ev-id="ev_3b41857428" required value={time} onChange={(e) => setTime(e.target.value)} disabled={loading || freeSlots.length === 0} className={inputCls}>
					<option data-ev-id="ev_2a3164c636" value="">{freeSlots.length === 0 && !loading ? t('Keine freie Uhrzeit') : t('Bitte wählen …')}</option>
					{slots.map((s) =>
          <option data-ev-id="ev_a2b2a4dcd9" key={s.time} value={s.time} disabled={!s.available}>
							{s.time} {t('Uhr')}{s.available ? '' : ` – ${t('belegt')}`}
						</option>
          )}
				</select>
			</label>
			<p data-ev-id="ev_8916509d28" className="-mt-2 text-xs text-muted-foreground">{t('Für mehr als {n} Personen rufen Sie uns bitte an.', { n: maxParty })}</p>

			<label data-ev-id="ev_5c5702d710" className={labelCls}>
				{t('Ihr Name')}
				<input data-ev-id="ev_d540e0b10e" required maxLength={120} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className={inputCls} />
			</label>
			<label data-ev-id="ev_da8084390c" className={labelCls}>
				{t('Telefon (optional)')}
				<input data-ev-id="ev_4861e517e0" type="tel" maxLength={40} autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className={inputCls} />
			</label>
			<label data-ev-id="ev_9777fe3fbe" className={labelCls}>
				{t('Wünsche (optional)')}
				<textarea data-ev-id="ev_86871cbd9d" rows={2} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} placeholder={t('z. B. Kinderstuhl, Allergien, Anlass')} className={`${inputCls} resize-y`} />
			</label>
			{/* Bot-Schutz: für Menschen unsichtbar */}
			<label data-ev-id="ev_af69a5f481" className="absolute -left-[9999px] h-px w-px overflow-hidden" aria-hidden="true">
				Website
				<input data-ev-id="ev_26f05eb071" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
			</label>

			{time &&
      <dl data-ev-id="ev_b4739e16e7" className="flex flex-col gap-1.5 rounded-md bg-muted px-4 py-3 text-sm" aria-live="polite">
					<div data-ev-id="ev_77a932ce59" className="flex justify-between gap-3">
						<dt data-ev-id="ev_aa72ebce84">{t('Datum')}</dt>
						<dd data-ev-id="ev_cee2a2a8d7" className="text-right">{dateLabel}</dd>
					</div>
					<div data-ev-id="ev_81b85a1b3b" className="flex justify-between gap-3">
						<dt data-ev-id="ev_b87ad43b40">{t('Personen')}</dt>
						<dd data-ev-id="ev_4ed0f2285c">{party}</dd>
					</div>
					<div data-ev-id="ev_138d19135f" className="mt-1 flex items-center justify-between border-t border-border pt-2">
						<dt data-ev-id="ev_647835e788" className="font-semibold">{t('Uhrzeit')}</dt>
						<dd data-ev-id="ev_e31e4bfae5" className="font-heading text-lg font-bold tabular-nums">{time} {t('Uhr')}</dd>
					</div>
				</dl>
      }

			<ErrorNote message={error} />
			<button data-ev-id="ev_826e4d048f" type="submit" disabled={busy || !time || !name.trim()} className={`${btnAccent} w-full`}>
				{busy ? t('Wird reserviert …') : time ? t('Verbindlich reservieren · {time} Uhr', { time }) : t('Tisch reservieren')}
			</button>
		</form>);

}

/** Traffic light for free seats on the chosen day (or at the chosen time) – same look as the hotel occupancy light. */
function AvailabilityLight({ loading, result, free, total, time }: {loading: boolean;result: SlotResult | null;free: number;total: number;time: string;}) {
  const { t } = useHotelI18n();
  if (loading || !result) return <SeatLight level={null} title={t('Verfügbarkeit wird geladen …')} />;
  if (result.closed) {
    return <SeatLight level="full" title={result.reason === 'range' ? t('Noch keine Reservierungen möglich') : t('An diesem Tag geschlossen')} text={t('Bitte wählen Sie ein anderes Datum.')} />;
  }
  const seats = result.seats ?? 0;
  const chosen = time ? result.slots.find((s) => s.time === time) : undefined;
  const seatsFree = chosen?.seats ?? result.slots.reduce((m, s) => Math.max(m, s.seats ?? 0), 0);
  if (free === 0) {
    return <SeatLight level="full" title={t('Ausgebucht')} text={t('An diesem Tag ist leider kein Tisch mehr frei. Bitte wählen Sie ein anderes Datum.')} free={0} total={seats || 1} />;
  }
  if (!seats) {
    const level = total > 0 && free / total > 0.5 ? 'low' : 'mid';
    return <SeatLight level={level} title={level === 'low' ? t('Viele Tische frei') : t('Nur noch wenige Tische frei')} text={t('{n} von {total} Uhrzeiten verfügbar', { n: free, total })} />;
  }
  const title = chosen ?
  t('Um {time} Uhr noch {n} von {total} Plätzen frei', { time, n: seatsFree, total: seats }) :
  t('Noch bis zu {n} von {total} Plätzen frei', { n: seatsFree, total: seats });
  return <SeatLight level={seatLevel(seatsFree, seats)} title={title} text={t('{n} von {total} Uhrzeiten verfügbar', { n: free, total })} free={seatsFree} total={seats} />;
}