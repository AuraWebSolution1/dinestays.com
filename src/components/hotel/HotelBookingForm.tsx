import { Fragment, useEffect, useMemo, useState, type FormEvent } from 'react';
import { mealOptions, mealTotal } from '@/lib/meals';
import { LEGAL_DOCS, legalText, type LegalDoc } from '@/lib/legal';
import { LegalDialog } from '@/components/hotel/LegalDialog';
import { Link } from 'react-router';
import { CheckCircle2 } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/helpers';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { GuestGate } from '@/components/hotel/GuestGate';
import { ErrorNote } from '@/components/ui-bits';
import { btnAccent, cardCls, inputCls, labelCls } from '@/lib/ui';
import { formatEuro, nightsBetween, todayISO } from '@/lib/format';
import { PAYMENT_METHODS, PRICE_UNITS, offerTotal, type BookingExtra } from '@/lib/hotel';
import { notify } from '@/lib/notify';
import type { Occupancy, Stay } from '@/lib/occupancy';
import { OccupancyLight } from '@/components/hotel/OccupancyLight';
import { toCount } from '@/lib/party';
import { useHotelI18n } from '@/contexts/HotelI18nContext';

type Property = Tables<'properties'>;

interface Props {
  property: Property;
  rooms: Tables<'rooms'>[];
  plans: Tables<'rate_plans'>[];
  offers: Tables<'offers'>[];
  roomId: string;
  onRoomChange: (id: string) => void;
  stay: Stay;
  onStayChange: (s: Stay) => void;
  occupancy: Occupancy | null;
  /** Untranslated rows – bookings are always stored with the German names. */
  originals?: {rooms: Tables<'rooms'>[];plans: Tables<'rate_plans'>[];offers: Tables<'offers'>[];};
}

export function HotelBookingForm(props: Props) {
  const { property } = props;
  const { t } = useHotelI18n();
  return (
    <section data-ev-id="ev_f682f051c9" id="buchen" className={`${cardCls} scroll-mt-6 p-6`} aria-labelledby="booking-title">
			<h2 data-ev-id="ev_3414a58c65" id="booking-title" className="font-heading text-xl font-semibold">
				{property.booking_headline || t('Anfrage senden')}
			</h2>
			<p data-ev-id="ev_7e9e9cc706" className="mt-1 text-sm text-muted-foreground">
				{t('ab {price} pro Nacht · Bestätigung durch den Gastgeber', { price: formatEuro(props.rooms.length ? Math.min(...props.rooms.map((r) => Number(r.base_price))) : property.price_per_night) })}
			</p>
			<div data-ev-id="ev_91099610fb" className="mt-5">
				<GuestGate action={t('eine Buchung anzufragen')}>
					<BookingFields {...props} />
				</GuestGate>
			</div>
			{property.booking_info_text && <p data-ev-id="ev_e544fe7012" className="mt-4 border-t border-border pt-4 text-xs leading-relaxed whitespace-pre-line text-muted-foreground">{property.booking_info_text}</p>}
		</section>);

}

function BookingFields({ property, rooms, plans, offers, roomId, onRoomChange, stay, onStayChange, occupancy, originals }: Props) {
  const { user } = useAuth();
  const { t, lang } = useHotelI18n();
  const { checkIn, checkOut, guests } = stay;
  const setCheckIn = (v: string) => onStayChange({ ...stay, checkIn: v, checkOut: checkOut && checkOut <= v ? '' : checkOut });
  const setCheckOut = (v: string) => onStayChange({ ...stay, checkOut: v });
  const setGuests = (v: string) => onStayChange({ ...stay, guests: v });
  const setChildren = (v: string) => onStayChange({ ...stay, children: v });
  const childrenAllowed = property.children_allowed;
  const [planId, setPlanId] = useState('');
  const [extraIds, setExtraIds] = useState<string[]>([]);
  const [payment, setPayment] = useState(property.payment_methods?.[0] ?? '');
  const [name, setName] = useState(user?.user_metadata?.full_name as string | undefined ?? '');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [mealPlan, setMealPlan] = useState('');
  const [accepted, setAccepted] = useState(false);
  const [openDoc, setOpenDoc] = useState<LegalDoc | null>(null);
  const legalDocs = LEGAL_DOCS.filter((d) => (d.key === 'legal_terms' || d.key === 'legal_travel_policy') && legalText(property, d.key));

  const room = rooms.find((r) => r.id === roomId) ?? null;
  const availablePlans = useMemo(() => plans.filter((p) => !p.room_id || p.room_id === roomId), [plans, roomId]);
  const plan = availablePlans.find((p) => p.id === planId) ?? null;
  const methods = PAYMENT_METHODS.filter((m) => property.payment_methods?.includes(m.id));
  const showOffers = property.booking_show_offers && offers.length > 0;

  useEffect(() => {
    if (planId && !availablePlans.some((p) => p.id === planId)) setPlanId('');
  }, [availablePlans, planId]);

  const nights = nightsBetween(checkIn, checkOut);
  const adultCount = toCount(guests, 1);
  const childCount = childrenAllowed ? toCount(stay.children) : 0;
  const guestCount = adultCount + childCount;
  const cap = room?.capacity ?? 20;
  const nightly = Math.max(0, Number(room ? room.base_price : property.price_per_night) + Number(plan?.price_adjustment ?? 0));
  const extras: BookingExtra[] = offers.
  filter((o) => extraIds.includes(o.id)).
  map((o) => ({ id: o.id, name: o.name, price: Number(o.price), unit: o.price_unit, total: offerTotal(o, nights, guestCount) }));
  const extrasTotal = extras.reduce((s, x) => s + x.total, 0);
  const meals = mealOptions(property);
  const meal = meals.find((m) => m.id === mealPlan) ?? null;
  const mealSum = meal ? mealTotal(meal.price, nights, adultCount, childCount, property.meal_child_percent) : 0;
  const total = nights * nightly + extrasTotal + mealSum;
  const deposit = property.deposit_percent > 0 ? Math.round(total * property.deposit_percent) / 100 : 0;

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!supabase || !user?.email) return;
    setError(null);
    if (rooms.length > 0 && !room) return setError(t('Bitte wählen Sie ein Zimmer.'));
    if (nights < 1) return setError(t('Die Abreise muss nach der Anreise liegen.'));
    if (room && guestCount > room.capacity) return setError(t('Dieses Zimmer bietet Platz für maximal {n} Personen (inkl. Kinder).', { n: room.capacity }));
    if (methods.length > 0 && !payment) return setError(t('Bitte wählen Sie eine Zahlungsart.'));
    if (legalDocs.length > 0 && !accepted) return setError(t('Bitte akzeptieren Sie die {docs}.', { docs: legalDocs.map((d) => t(d.label)).join(` ${t('und')} `) }));
    const origName = <T extends {id: string;name: string;}>(list: T[] | undefined, id: string | undefined, fallback: string | null) =>
    id ? list?.find((x) => x.id === id)?.name ?? fallback : fallback;
    const storedExtras = extras.map((x) => ({ ...x, name: origName(originals?.offers, x.id, x.name) ?? x.name }));
    setBusy(true);
    const { data, error: err } = await supabase.
    from('bookings').
    insert({
      property_id: property.id,
      guest_id: user.id,
      guest_name: name.trim(),
      guest_email: user.email.toLowerCase(),
      guest_phone: phone.trim() || null,
      check_in: checkIn,
      check_out: checkOut,
      guests: adultCount,
      children: childCount,
      room_id: room?.id ?? null,
      room_name: origName(originals?.rooms, room?.id, room?.name ?? null),
      rate_plan_id: plan?.id ?? null,
      rate_plan_name: origName(originals?.plans, plan?.id, plan?.name ?? null),
      extras: storedExtras as unknown as never,
      meal_plan: meal?.id ?? null,
      meal_total: mealSum,
      payment_method: payment || null,
      total_price: Math.round(total * 100) / 100,
      notes: notes.trim() || null,
      status: 'pending',
      created_by: 'guest'
    }).
    select('id').
    single();
    setBusy(false);
    if (err) return setError(err.message.includes('row-level security') ? t('Der gewählte Zeitraum ist vom Gastgeber gesperrt. Bitte wählen Sie andere Daten.') : err.message);
    if (data) notify('booking_created', data.id);
    setDone(true);
  }

  if (done) {
    return (
      <div data-ev-id="ev_b6e52ae43a" className="flex flex-col gap-3 rounded-lg bg-emerald-50 p-5 text-emerald-900" role="status">
				<CheckCircle2 className="h-6 w-6" aria-hidden="true" />
				<p data-ev-id="ev_cbb2eccb29">{t('Ihre Anfrage wurde gesendet. Sie erhalten eine Bestätigung per E-Mail und sehen den Status jederzeit in Ihrem Gastbereich.')}</p>
				<Link data-ev-id="ev_38beee23bc" to="/gast" className="font-semibold underline">
					{t('Zum Gastbereich')}
				</Link>
			</div>);

  }

  return (
    <form data-ev-id="ev_39e0564e88" onSubmit={submit} className="flex flex-col gap-4">
			{rooms.length > 0 &&
      <label data-ev-id="ev_d0d583b049" className={labelCls}>
					{t('Zimmer')}
					<select data-ev-id="ev_693ca6a589" required value={roomId} onChange={(e) => onRoomChange(e.target.value)} className={inputCls}>
						<option data-ev-id="ev_2cd005ef49" value="">{t('Bitte wählen …')}</option>
						{rooms.map((r) =>
          <option data-ev-id="ev_2cc79273bd" key={r.id} value={r.id}>
								{r.name} – {formatEuro(r.base_price)}
							</option>
          )}
					</select>
				</label>
      }
			{availablePlans.length > 0 &&
      <fieldset data-ev-id="ev_713afd8e54" className="flex flex-col gap-2">
					<legend data-ev-id="ev_b735733bee" className="mb-1.5 text-sm font-medium text-ink">{t('Preisplan')}</legend>
					{[{ id: '', name: t('Standard'), price_adjustment: 0, description: t('Zimmerpreis ohne Zusatzleistungen') }, ...availablePlans].map((p) =>
        <label data-ev-id="ev_c6241f9e22"
        key={p.id || 'std'}
        className={`flex cursor-pointer items-start gap-3 rounded-md border p-3 text-sm transition ${planId === p.id ? 'border-accent bg-accent/5' : 'border-border hover:bg-muted'}`}>
          
							<input data-ev-id="ev_80831ea545" type="radio" name="plan" checked={planId === p.id} onChange={() => setPlanId(p.id)} className="mt-0.5 accent-[var(--color-accent)]" />
							<span data-ev-id="ev_43a0a6cbed" className="flex-1">
								<span data-ev-id="ev_c6467c9ddc" className="font-medium">{p.name}</span>
								{p.description && <span data-ev-id="ev_be2958942c" className="block text-xs text-muted-foreground">{p.description}</span>}
							</span>
							{Number(p.price_adjustment) !== 0 &&
          <span data-ev-id="ev_44f2771e77" className="font-semibold">
									{Number(p.price_adjustment) > 0 ? '+' : '−'}
									{formatEuro(Math.abs(Number(p.price_adjustment)))}
								</span>
          }
						</label>
        )}
				</fieldset>
      }
			<div data-ev-id="ev_9a005c2bc8" className="grid grid-cols-2 gap-3">
				<label data-ev-id="ev_23190ca2b5" className={labelCls}>
					{t('Anreise')}
					<input data-ev-id="ev_c157819d4e" type="date" required min={todayISO()} value={checkIn} onChange={(e) => setCheckIn(e.target.value)} className={inputCls} />
				</label>
				<label data-ev-id="ev_38cd941f5e" className={labelCls}>
					{t('Abreise')}
					<input data-ev-id="ev_6cd3e955e7" type="date" required min={checkIn || todayISO()} value={checkOut} onChange={(e) => setCheckOut(e.target.value)} className={inputCls} />
				</label>
			</div>
			<div data-ev-id="ev_5ffa369ffe" className="rounded-md border border-border px-3 py-2.5">
				<OccupancyLight occupancy={occupancy} checkIn={checkIn} checkOut={checkOut} />
			</div>
			<div data-ev-id="ev_f5e1ee8fa4" className="grid grid-cols-2 gap-3">
				<label data-ev-id="ev_8fa9885a7b" className={`${labelCls} ${childrenAllowed ? '' : 'col-span-2'}`}>
					{t('Erwachsene')}
					<input data-ev-id="ev_4ebd851d00" type="number" min={1} max={Math.max(1, cap - childCount)} value={guests} onChange={(e) => setGuests(e.target.value)} className={inputCls} />
				</label>
				{childrenAllowed &&
        <label data-ev-id="ev_0e247195c0" className={labelCls}>
						<span data-ev-id="ev_f506c48f88">{t('Kinder')} <span data-ev-id="ev_3561c27167" className="font-normal text-muted-foreground">{t('(bis {n} J.)', { n: property.children_max_age })}</span></span>
						<input data-ev-id="ev_20596aacd0" type="number" min={0} max={Math.max(0, cap - 1)} value={stay.children} onChange={(e) => setChildren(e.target.value)} className={inputCls} />
					</label>
        }
			</div>
			{room && guestCount > room.capacity &&
      <p data-ev-id="ev_08d6ba2fd2" className="-mt-2 text-sm text-red-700" role="alert">{t('Dieses Zimmer bietet Platz für maximal {n} Personen (inkl. Kinder).', { n: room.capacity })}</p>
      }
			{meals.length > 0 &&
      <fieldset data-ev-id="ev_907e644989" className="flex flex-col gap-2">
					<legend data-ev-id="ev_7da675de04" className="mb-1.5 text-sm font-medium text-ink">{t('Verpflegung')}</legend>
					{[{ id: '', label: 'Ohne Verpflegung', description: 'Nur Übernachtung', price: 0 }, ...meals].map((m) =>
        <label data-ev-id="ev_f3a2f90386" key={m.id || 'none'} className={`flex cursor-pointer items-start gap-3 rounded-md border p-3 text-sm transition ${mealPlan === m.id ? 'border-accent bg-accent/5' : 'border-border hover:bg-muted'}`}>
							<input data-ev-id="ev_05422153af" type="radio" name="meal" checked={mealPlan === m.id} onChange={() => setMealPlan(m.id)} className="mt-0.5 accent-[var(--color-accent)]" />
							<span data-ev-id="ev_899ec8d556" className="flex-1">
								<span data-ev-id="ev_1dedd8aa6a" className="font-medium">{t(m.label)}</span>
								<span data-ev-id="ev_3a23db7acd" className="block text-xs text-muted-foreground">{t(m.description)}</span>
							</span>
							{m.price > 0 &&
          <span data-ev-id="ev_a218f8a734" className="text-right text-xs text-muted-foreground">
									<strong data-ev-id="ev_54a2948d13" className="text-sm text-ink">{formatEuro(m.price)}</strong>
									<span data-ev-id="ev_c37ce20eaf" className="block">{t('p. P. / Nacht')}</span>
								</span>
          }
						</label>
        )}
					{meal && nights > 0 &&
        <p data-ev-id="ev_d0d5ee7e49" className="text-xs text-muted-foreground" aria-live="polite">
							{t(meal.label)}: {adultCount} × {formatEuro(meal.price)}
							{childCount > 0 ? ` + ${t(childCount === 1 ? '{n} Kind' : '{n} Kinder', { n: childCount })} × ${formatEuro(meal.price * property.meal_child_percent / 100)}` : ''} × {nights}{' '}
							{t(nights === 1 ? 'Nacht' : 'Nächte')} = <strong data-ev-id="ev_751709a15e" className="text-ink">{formatEuro(mealSum)}</strong>
						</p>
        }
				</fieldset>
      }
			<label data-ev-id="ev_6d08d20ca7" className={labelCls}>
				{t('Ihr Name')}
				<input data-ev-id="ev_0eff2c6a67" required autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className={inputCls} />
			</label>
			{property.booking_require_phone &&
      <label data-ev-id="ev_19c432baf6" className={labelCls}>
					{t('Telefon')}
					<input data-ev-id="ev_9f6f02a6e4" type="tel" required autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className={inputCls} />
				</label>
      }
			{showOffers &&
      <fieldset data-ev-id="ev_26b3d01bd9" className="flex flex-col gap-2">
					<legend data-ev-id="ev_46a861cbf0" className="mb-1.5 text-sm font-medium text-ink">{t('Extras hinzubuchen')}</legend>
					{offers.map((o) =>
        <label data-ev-id="ev_9fb3f0657b" key={o.id} className="flex cursor-pointer items-center gap-3 rounded-md border border-border p-3 text-sm hover:bg-muted">
							<input data-ev-id="ev_c23d0793ac"
          type="checkbox"
          checked={extraIds.includes(o.id)}
          onChange={() => setExtraIds((ids) => ids.includes(o.id) ? ids.filter((x) => x !== o.id) : [...ids, o.id])}
          className="h-4 w-4 accent-[var(--color-accent)]" />
          
							<span data-ev-id="ev_3eab63bef3" className="flex-1 font-medium">{o.name}</span>
							<span data-ev-id="ev_506210800f" className="text-right text-xs text-muted-foreground">
								<strong data-ev-id="ev_89605a497a" className="text-sm text-ink">{formatEuro(o.price)}</strong>
								<span data-ev-id="ev_58b6b49e86" className="block">{t(PRICE_UNITS[o.price_unit] ?? '')}</span>
							</span>
						</label>
        )}
				</fieldset>
      }
			{methods.length > 0 &&
      <fieldset data-ev-id="ev_18284d688d" className="flex flex-col gap-2">
					<legend data-ev-id="ev_e69526f7ea" className="mb-1.5 text-sm font-medium text-ink">{t('Bevorzugte Zahlungsart')}</legend>
					<div data-ev-id="ev_39ff53cd49" className="grid grid-cols-2 gap-2">
						{methods.map((m) =>
          <label data-ev-id="ev_66b2db4793"
          key={m.id}
          className={`flex cursor-pointer items-center gap-2 rounded-md border p-2.5 text-sm transition ${payment === m.id ? 'border-accent bg-accent/5' : 'border-border hover:bg-muted'}`}>
            
								<input data-ev-id="ev_2542acaaff" type="radio" name="payment" checked={payment === m.id} onChange={() => setPayment(m.id)} className="sr-only" />
								<m.icon className={`h-4 w-4 shrink-0 ${payment === m.id ? 'text-accent' : 'text-muted-foreground'}`} aria-hidden="true" />
								<span data-ev-id="ev_8ef9c12f81" className="font-medium">{t(m.label)}</span>
							</label>
          )}
					</div>
				</fieldset>
      }
			<label data-ev-id="ev_13eb1e539b" className={labelCls}>
				{t('Wünsche (optional)')}
				<textarea data-ev-id="ev_a7f791fc39" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className={`${inputCls} resize-y`} />
			</label>
			{nights > 0 &&
      <dl data-ev-id="ev_e2c79599b1" className="flex flex-col gap-1.5 rounded-md bg-muted px-4 py-3 text-sm">
					<div data-ev-id="ev_6675fb643b" className="flex justify-between">
						<dt data-ev-id="ev_16c3b0375b">
							{nights} {t(nights === 1 ? 'Nacht' : 'Nächte')} × {formatEuro(nightly)}
						</dt>
						<dd data-ev-id="ev_dd5be73a49">{formatEuro(nights * nightly)}</dd>
					</div>
					{extras.map((x) =>
        <div data-ev-id="ev_32b8d2f2a0" key={x.id} className="flex justify-between text-muted-foreground">
							<dt data-ev-id="ev_a4bad87324">+ {x.name}</dt>
							<dd data-ev-id="ev_582366a2c7">{formatEuro(x.total)}</dd>
						</div>
        )}
					{meal && mealSum > 0 &&
        <div data-ev-id="ev_83381dfa0b" className="flex justify-between text-muted-foreground">
							<dt data-ev-id="ev_ec1547b041">+ {t(meal.label)}</dt>
							<dd data-ev-id="ev_edd25cbe03">{formatEuro(mealSum)}</dd>
						</div>
        }
					<div data-ev-id="ev_0dedd43de4" className="mt-1 flex items-center justify-between border-t border-border pt-2">
						<dt data-ev-id="ev_38bd7ec7da" className="font-semibold">{t('Gesamt')}</dt>
						<dd data-ev-id="ev_4f81517398" className="font-heading text-lg font-bold">{formatEuro(total)}</dd>
					</div>
					{deposit > 0 &&
        <div data-ev-id="ev_38e4b35339" className="flex justify-between text-xs text-muted-foreground">
							<dt data-ev-id="ev_76f932e438">{t('Anzahlung ({n} %)', { n: property.deposit_percent })}</dt>
							<dd data-ev-id="ev_07de63c033">{formatEuro(deposit)}</dd>
						</div>
        }
				</dl>
      }
			{legalDocs.length > 0 &&
      <label data-ev-id="ev_a375134f57" className="flex items-start gap-3 text-sm">
					<input data-ev-id="ev_21ed1e9ce0" type="checkbox" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--color-accent)]" />
					<span data-ev-id="ev_3785be4705">
						{t('Ich akzeptiere die')}{' '}
						{legalDocs.map((d, i) =>
          <Fragment key={d.key}>
								{i > 0 && ` ${t('und')} `}
								<button data-ev-id="ev_d5da7fa85f" type="button" onClick={() => setOpenDoc(d)} className="font-semibold text-primary underline">
									{t(d.label)}
								</button>
							</Fragment>
          )}{' '}
						{t('von {name}.', { name: property.name })}
					</span>
				</label>
      }
			{openDoc && <LegalDialog title={`${t(openDoc.label)} – ${property.name}`} text={legalText(property, openDoc.key)} translated={lang !== 'de'} onClose={() => setOpenDoc(null)} />}
			<ErrorNote message={error} />
			<button data-ev-id="ev_6f3478a25a" type="submit" disabled={busy} className={`${btnAccent} w-full`}>
				{busy ? t('Wird gesendet …') : property.booking_cta_label || t('Unverbindlich anfragen')}
			</button>
		</form>);

}