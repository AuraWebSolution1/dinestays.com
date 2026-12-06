import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { ArrowLeft, ArrowRight, CheckCircle2, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { PublicHeader } from '@/components/PublicHeader';
import { FullPageSpinner, ErrorNote } from '@/components/ui-bits';
import { HotelFooter } from '@/components/hotel/HotelFooter';
import { Stepper, type StepDef } from '@/components/checkout/Stepper';
import { StepStay } from '@/components/checkout/StepStay';
import { StepRoom } from '@/components/checkout/StepRoom';
import { StepExtras } from '@/components/checkout/StepExtras';
import { StepGuest } from '@/components/checkout/StepGuest';
import { StepReview } from '@/components/checkout/StepReview';
import { legalDocsFor } from '@/lib/legal';
import { CheckoutSummary } from '@/components/checkout/CheckoutSummary';
import { HeroSlider, type Slide } from '@/components/hotel/HeroSlider';
import { HelpBox } from '@/components/HelpBox';
import { CHECKOUT_HELP } from '@/lib/help-texts';
import { useHotelData } from '@/hooks/use-hotel-data';
import { usePageMeta } from '@/hooks/use-page-meta';
import { useOccupancy, rangeRatio } from '@/lib/occupancy';
import { computeQuote, hotelPaths, stayFromQuery, type CheckoutDraft } from '@/lib/booking';
import { searchAvailability, reasonText, type PropertyAvailability } from '@/lib/availability';
import { mealOptions } from '@/lib/meals';
import { ONLINE_METHODS, PAYMENT_METHODS, onlineProviderOf } from '@/lib/hotel';
import { callPayments } from '@/lib/payments';
import { notify } from '@/lib/notify';
import { mediaUrl } from '@/lib/media';
import { brandStyle } from '@/lib/brand';
import { canonicalFor } from '@/lib/domains';
import { btnAccent, btnSecondary, cardCls } from '@/lib/ui';
import { formatDate, formatEuro } from '@/lib/format';
import houseImg from '@/assets/generated/guesthouse.webp';
import { HotelI18nProvider, useHotelI18nState } from '@/contexts/HotelI18nContext';
import { localizeHotel, translateHelp } from '@/lib/hotel-i18n';

const emptyDraft = (): CheckoutDraft => ({
  stay: { checkIn: '', checkOut: '', guests: '2', children: '0' },
  roomId: '',
  planId: '',
  mealPlan: '',
  extraIds: [],
  name: '',
  phone: '',
  payment: '',
  notes: '',
  customerType: 'private',
  company: '',
  vatId: '',
  street: '',
  zip: '',
  city: '',
  country: 'Deutschland'
});

const storageKey = (slug: string) => `checkout:${slug}`;

function initialDraft(slug: string | undefined, params: URLSearchParams): {draft: CheckoutDraft;step: number;} {
  const base = emptyDraft();
  if (slug) {
    try {
      const raw = sessionStorage.getItem(storageKey(slug));
      if (raw) {
        const saved = JSON.parse(raw) as {draft: CheckoutDraft;step: number;};
        const fromQuery = stayFromQuery(params);
        if (!fromQuery) return { draft: { ...base, ...saved.draft }, step: saved.step ?? 0 };
      }
    } catch {

      /* ignore broken storage */}
  }
  const q = stayFromQuery(params);
  return { draft: q ? { ...base, stay: q.stay, roomId: q.roomId } : base, step: 0 };
}

export default function Checkout({ slugOverride }: {slugOverride?: string;}) {
  const params = useParams();
  const slug = slugOverride ?? params.slug;
  const [search] = useSearchParams();
  const { user, role } = useAuth();
  const { data: rawData, loading } = useHotelData(slug);
  const i18n = useHotelI18nState(rawData?.property ?? null);
  const { t } = i18n;
  const data = useMemo(() => rawData ? localizeHotel(rawData, i18n.tc) : null, [rawData, i18n.tc]);
  const [init] = useState(() => initialDraft(slug, search));
  const [draft, setDraft] = useState<CheckoutDraft>(init.draft);
  const [stepIdx, setStepIdx] = useState(init.step);
  const [availability, setAvailability] = useState<PropertyAvailability | null>(null);
  const [checking, setChecking] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [doneId, setDoneId] = useState<string | null>(null);
  // Online payment: booking already created (retry), return from provider, success
  const [payBookingId, setPayBookingId] = useState<string | null>(() => search.get('zahlung_abbruch'));
  const [payCancelled, setPayCancelled] = useState(() => !!search.get('zahlung_abbruch'));
  const [payCheck, setPayCheck] = useState<string | null>(() => search.get('zahlung'));
  const [paid, setPaid] = useState(false);

  const property = data?.property ?? null;
  const occupancy = useOccupancy(property?.id ?? '', draft.roomId);

  usePageMeta({
    title: property ? t('Buchen – {name}', { name: property.name }) : 'Buchen',
    description: property ? t('Ihren Aufenthalt im {name} direkt beim Gastgeber buchen.', { name: property.name }) : null,
    canonical: property ? `${canonicalFor(property)?.replace(/\/$/, '') ?? ''}/buchen` : undefined,
    noindex: true
  });

  const steps: (StepDef & {show: boolean;})[] = useMemo(
    () => [
    { id: 'zeitraum', label: 'Zeitraum', show: true },
    { id: 'zimmer', label: property?.business_type === 'apartment' ? 'Wohnung' : 'Zimmer', show: true },
    {
      id: 'extras',
      label: 'Verpflegung',
      show: !!property && (mealOptions(property).length > 0 || property.booking_show_offers && (data?.offers.length ?? 0) > 0)
    },
    { id: 'gast', label: 'Gastdaten', show: true },
    { id: 'pruefen', label: 'Übersicht', show: true }],

    [data, property]
  );
  const visible = steps.filter((s) => s.show);
  const current = visible[Math.min(stepIdx, visible.length - 1)];

  // Name/payment defaults once user & property are known
  useEffect(() => {
    setDraft((d) => ({
      ...d,
      name: d.name || (user?.user_metadata?.full_name as string | undefined ?? ''),
      payment: d.payment || (ONLINE_METHODS.find((m) => property?.online_providers?.includes(m.provider))?.id ?? property?.payment_methods?.[0] ?? '')
    }));
  }, [user, property]);

  // Back from the payment provider: remove the query from the address bar
  useEffect(() => {
    if (search.get('zahlung_abbruch')) window.history.replaceState(null, '', window.location.pathname);
  }, [search]);

  // Back from the payment provider after paying: let the server verify the payment
  useEffect(() => {
    if (!payCheck || !user) return;
    let active = true;
    let tries = 0;
    let timer: number | undefined;
    const run = async () => {
      const res = await callPayments<{status: string;}>({ action: 'confirm', booking_id: payCheck });
      if (!active) return;
      if (res.data?.status === 'paid') {
        setPaid(true);
        setDoneId(payCheck);
        setPayCheck(null);
        if (slug) sessionStorage.removeItem(storageKey(slug));
        window.history.replaceState(null, '', window.location.pathname);
        return;
      }
      if (res.data?.status === 'open' && tries++ < 6) {
        timer = window.setTimeout(run, 2500);
        return;
      }
      window.history.replaceState(null, '', window.location.pathname);
      setPayBookingId(payCheck);
      setPayCheck(null);
      setPayCancelled(true);
      if (res.error) setError(res.error);
    };
    run();
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [payCheck, user, slug]);

  // Keep the selection across login/registration
  useEffect(() => {
    if (!slug || doneId) return;
    try {
      sessionStorage.setItem(storageKey(slug), JSON.stringify({ draft, step: stepIdx }));
    } catch {

      /* storage full or blocked */}
  }, [slug, draft, stepIdx, doneId]);

  // Live availability per room for the chosen stay
  const { checkIn, checkOut, guests, children } = draft.stay;
  useEffect(() => {
    if (!property || !checkIn || !checkOut || checkOut <= checkIn) {
      setAvailability(null);
      return;
    }
    let active = true;
    setChecking(true);
    searchAvailability({ checkIn, checkOut, adults: Number(guests) || 1, children: Number(children) || 0, propertyId: property.id }).then((r) => {
      if (!active) return;
      setAvailability(r.results[0] ?? null);
      setChecking(false);
    });
    return () => {
      active = false;
    };
  }, [property, checkIn, checkOut, guests, children]);

  // Regular-guest discount from the digital member card (the server sets the binding value)
  const [loyaltyPct, setLoyaltyPct] = useState(0);
  useEffect(() => {
    if (!supabase || !user || !property?.loyalty_enabled) {
      setLoyaltyPct(0);
      return;
    }
    let active = true;
    supabase.
    from('loyalty_members').
    select('visits').
    eq('property_id', property.id).
    eq('user_id', user.id).
    maybeSingle().
    then(({ data: m }) => {
      if (active) setLoyaltyPct(m && m.visits >= property.loyalty_min_visits ? Number(property.loyalty_discount_percent) : 0);
    });
    return () => {
      active = false;
    };
  }, [user, property]);

  const quote = useMemo(
    () =>
    data ?
    computeQuote({ property: data.property, rooms: data.rooms, plans: data.plans, offers: data.offers, stay: draft.stay, roomId: draft.roomId, planId: draft.planId, mealPlan: draft.mealPlan, extraIds: draft.extraIds, loyaltyPercent: loyaltyPct }) :
    null,
    [data, draft, loyaltyPct]
  );

  if (loading) return <FullPageSpinner />;
  if (!data || !property || !quote || !current) {
    return (
      <div data-ev-id="ev_7ed68cce4d" className="min-h-screen bg-muted">
				<PublicHeader />
				<main data-ev-id="ev_ee57cac637" className="mx-auto max-w-xl px-5 py-20 text-center">
					<h1 data-ev-id="ev_a76cfaaab9" className="font-heading text-2xl font-bold">Unterkunft nicht gefunden</h1>
					<Link data-ev-id="ev_44f8029642" to="/hotels" className="mt-4 inline-block font-semibold text-primary hover:underline">
						Alle Unterkünfte ansehen
					</Link>
				</main>
			</div>);

  }

  const onDomain = !!slugOverride;
  const paths = hotelPaths(property.slug, onDomain, property.business_type);
  const image = mediaUrl(data.slides[0]?.path) ?? mediaUrl(property.cover_path) ?? houseImg;
  const heroSlides: Slide[] = data.slides.length ?
  data.slides.map((s) => ({ id: s.id, src: mediaUrl(s.path) ?? houseImg, title: s.title, subtitle: s.subtitle })) :
  [{ id: 'cover', src: image }];
  const methods = [
  ...ONLINE_METHODS.filter((m) => property.online_providers?.includes(m.provider)),
  ...PAYMENT_METHODS.filter((m) => property.payment_methods?.includes(m.id))];

  const onlineProvider = onlineProviderOf(draft.payment);
  const docs = legalDocsFor(property);
  const change = (p: Partial<CheckoutDraft>) => setDraft((d) => ({ ...d, ...p }));
  const goTo = (id: string) => {
    const i = visible.findIndex((s) => s.id === id);
    if (i >= 0) setStepIdx(i);
    setError(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  function validate(): string | null {
    if (!property || !quote) return null;
    switch (current.id) {
      case 'zeitraum':{
          if (quote.nights < 1) return t('Bitte wählen Sie An- und Abreise. Die Abreise muss nach der Anreise liegen.');
          if ((rangeRatio(occupancy, checkIn, checkOut)?.max ?? 0) >= 1 && !draft.roomId) return t('Im gewählten Zeitraum ist mindestens eine Nacht ausgebucht oder gesperrt.');
          if (availability && !availability.available) return t('Dieser Zeitraum ist leider nicht buchbar: {reason}.', { reason: reasonText(availability.reason, t) });
          return null;
        }
      case 'zimmer':{
          if (data && data.rooms.length === 0) return availability && !availability.available ? t('Dieser Zeitraum ist leider nicht buchbar: {reason}.', { reason: reasonText(availability.reason, t) }) : null;
          if (!quote.room) return property.business_type === 'apartment' ? t('Bitte wählen Sie eine Wohnung.') : t('Bitte wählen Sie ein Zimmer.');
          if (quote.guestCount > quote.room.capacity) return t('Dieses Zimmer bietet Platz für maximal {n} Personen (inkl. Kinder).', { n: quote.room.capacity });
          const st = availability?.rooms.find((r) => r.id === quote.room?.id);
          if (st && !st.available) return `${quote.room.name}: ${reasonText(st.reason, t)}.`;
          return null;
        }
      case 'gast':{
          if (!user || role !== 'guest') return t('Bitte melden Sie sich mit Ihrem Gastkonto an.');
          if (!draft.name.trim()) return t('Bitte geben Sie Ihren Namen an.');
          if (property.booking_require_phone && !draft.phone.trim()) return t('Bitte geben Sie eine Telefonnummer an.');
          if (draft.customerType === 'business' && !draft.company.trim()) return t('Bitte geben Sie den Firmennamen an.');
          if (!draft.street.trim() || !draft.zip.trim() || !draft.city.trim()) return t('Bitte geben Sie Ihre Rechnungsadresse an.');
          if (methods.length > 0 && !draft.payment) return t('Bitte wählen Sie eine Zahlungsart.');
          return null;
        }
      default:
        return null;
    }
  }

  function next() {
    const err = validate();
    if (err) return setError(err);
    setError(null);
    setStepIdx((i) => Math.min(i + 1, visible.length - 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function submit() {
    if (!supabase || !user?.email || !property || !quote) return;
    if (docs.length > 0 && !accepted) return setError(t('Bitte akzeptieren Sie die {docs}.', { docs: docs.map((d) => t(d.label)).join(` ${t('und')} `) }));
    if (data && data.rooms.length > 0 && !quote.room) return goTo('zimmer');
    // Bookings are always stored with the hotel's German names
    const orig = <T extends {id: string;name: string;},>(list: T[] | undefined, id: string | undefined, fallback: string | null) =>
    id ? list?.find((x) => x.id === id)?.name ?? fallback : fallback;
    const storedExtras = quote.extras.map((x) => ({ ...x, name: orig(rawData?.offers, x.id, x.name) ?? x.name }));
    setError(null);
    setPayCancelled(false);
    if (payBookingId && onlineProvider) return startPayment(payBookingId);
    setBusy(true);
    const business = draft.customerType === 'business';
    const { data: row, error: err } = await supabase.
    from('bookings').
    insert({
      customer_type: draft.customerType,
      company_name: business ? draft.company.trim() : null,
      company_vat_id: business ? draft.vatId.trim() || null : null,
      billing_street: draft.street.trim(),
      billing_zip: draft.zip.trim(),
      billing_city: draft.city.trim(),
      billing_country: draft.country.trim() || null,
      property_id: property.id,
      guest_id: user.id,
      guest_name: draft.name.trim(),
      guest_email: user.email.toLowerCase(),
      guest_phone: draft.phone.trim() || null,
      check_in: checkIn,
      check_out: checkOut,
      guests: quote.adults,
      children: quote.children,
      room_id: quote.room?.id ?? null,
      room_name: orig(rawData?.rooms, quote.room?.id, quote.room?.name ?? null),
      rate_plan_id: quote.plan?.id ?? null,
      rate_plan_name: orig(rawData?.plans, quote.plan?.id, quote.plan?.name ?? null),
      extras: storedExtras as unknown as never,
      meal_plan: quote.meal?.id ?? null,
      meal_total: quote.mealSum,
      payment_method: draft.payment || null,
      total_price: quote.total,
      notes: draft.notes.trim() || null,
      status: 'pending',
      created_by: 'guest'
    }).
    select('id').
    single();
    setBusy(false);
    if (err) return setError(err.message.includes('row-level security') ? t('Der gewählte Zeitraum ist vom Gastgeber gesperrt. Bitte wählen Sie andere Daten.') : err.message);
    if (row && onlineProvider) return startPayment(row.id);
    if (row) {
      notify('booking_created', row.id);
      setDoneId(row.id);
      if (slug) sessionStorage.removeItem(storageKey(slug));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  async function startPayment(bookingId: string) {
    if (!onlineProvider || !property) return;
    setBusy(true);
    const res = await callPayments<{url?: string;paid?: boolean;}>({
      action: 'checkout',
      booking_id: bookingId,
      provider: onlineProvider,
      return_url: `${window.location.origin}${paths.checkout}`
    });
    if (res.data?.url) {
      window.location.href = res.data.url;
      return;
    }
    setBusy(false);
    setPayBookingId(bookingId);
    if (res.data?.paid) return setPayCheck(bookingId);
    setError(res.error ?? t('Die Zahlung konnte nicht gestartet werden.'));
  }

  const isLast = current.id === 'pruefen';
  const idx = visible.indexOf(current);
  const guestBlocked = current.id === 'gast' && (!user || role !== 'guest');

  return (
    <HotelI18nProvider value={i18n}>
    <div data-ev-id="ev_60c90deb67" className="min-h-screen bg-muted font-sans text-ink antialiased" style={brandStyle(property)}>
			<PublicHeader brand={{ logo: mediaUrl(property.logo_path), name: property.name, href: paths.hotel }} />
      <HeroSlider
          compact
          slides={heroSlides}
          name={property.name}
          tagline={property.tagline}
          priceLine={t('Direkt beim Gastgeber buchen – ohne Portalgebühren')} />
			<main data-ev-id="ev_55b31cf131" className="mx-auto max-w-6xl px-5 py-8 lg:px-8 lg:py-10">
				<Link data-ev-id="ev_2feeca7fad" to={paths.hotel} className="inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-primary hover:underline">
					<ArrowLeft className="h-4 w-4" aria-hidden="true" /> {t('Zurück zu {name}', { name: property.name })}
				</Link>
				<h1 data-ev-id="ev_a72493e989" className="mt-2 font-heading text-3xl font-bold tracking-tight text-balance">{doneId ? t('Vielen Dank!') : t('Aufenthalt buchen')}</h1>

				{payCheck ?
          <section data-ev-id="ev_09d430e13e" className={`${cardCls} mt-6 flex max-w-2xl items-center gap-3 p-6`} role="status" aria-live="polite">
						<Loader2 className="h-6 w-6 animate-spin text-primary" aria-hidden="true" />
						<p data-ev-id="ev_caf8942b75" className="font-medium">{t('Zahlung wird geprüft …')}</p>
					</section> :
          doneId ?
          <section data-ev-id="ev_682bf15c33" className={`${cardCls} mt-6 flex max-w-2xl flex-col gap-4 p-6`} role="status">
						<CheckCircle2 className="h-10 w-10 text-emerald-600" aria-hidden="true" />
						<p data-ev-id="ev_eacbf19f40" className="text-lg font-semibold">{paid ? t('Zahlung erfolgreich – Ihre Buchung bei {name} ist bestätigt.', { name: property.name }) : t('Ihre Buchungsanfrage bei {name} ist eingegangen.', { name: property.name })}</p>
						<p data-ev-id="ev_15c1aa5377" className="text-muted-foreground text-pretty">
							{formatDate(checkIn)} – {formatDate(checkOut)} · {formatEuro(quote.total)}.{' '}
							{paid ?
              t('Rechnung, Widerrufsbelehrung und Hotelrichtlinie wurden als PDF an {email} gesendet. QR-Code und PIN für den Check-in finden Sie in Ihrem Buchungsportal.', { email: user?.email ?? '' }) :
              t('Sie erhalten eine E-Mail an {email}. Sobald der Gastgeber bestätigt, finden Sie QR-Code und PIN für den Check-in in Ihrem Buchungsportal.', { email: user?.email ?? '' })}
						</p>
						<div data-ev-id="ev_eae432a8a6" className="flex flex-wrap gap-3">
							<Link data-ev-id="ev_86fbd85202" to="/gast" className={btnAccent}>
								{t('Zu meinen Buchungen')} <ArrowRight className="h-4 w-4" aria-hidden="true" />
							</Link>
							<Link data-ev-id="ev_1f2dbfcc02" to={paths.hotel} className={btnSecondary}>
								{t('Zur Hotelseite')}
							</Link>
						</div>
					</section> :

          <>
						<div data-ev-id="ev_7566f803ca" className="mt-6">
							<Stepper steps={visible} current={idx} onJump={(i) => setStepIdx(i)} />
						</div>
						<div data-ev-id="ev_4f122bb93a" className="mt-6 grid gap-6 lg:grid-cols-[1fr_22rem] lg:items-start">
							<section data-ev-id="ev_9bb7f31052" className={`${cardCls} flex flex-col gap-6 p-5 sm:p-6`}>
                <HelpBox key={current.id} help={translateHelp(CHECKOUT_HELP[current.id], t)} defaultOpen={idx === 0} />
								{current.id === 'zeitraum' && <StepStay property={property} rooms={data.rooms} stay={draft.stay} onStayChange={(s) => change({ stay: s })} occupancy={occupancy} />}
								{current.id === 'zimmer' && <StepRoom property={property} rooms={data.rooms} plans={data.plans} draft={draft} onChange={change} availability={availability} quote={quote} />}
								{current.id === 'extras' && <StepExtras property={property} offers={data.offers} draft={draft} onChange={change} quote={quote} />}
								{current.id === 'gast' && <StepGuest property={property} draft={draft} onChange={change} methods={methods} />}
								{current.id === 'pruefen' &&
                <StepReview property={property} draft={draft} quote={quote} accepted={accepted} onAccept={setAccepted} onEdit={goTo} email={user?.email ?? ''} />
                }

								{checking && current.id !== 'pruefen' &&
                <p data-ev-id="ev_3f65307563" className="flex items-center gap-2 text-sm text-muted-foreground" aria-live="polite">
										<Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> {t('Verfügbarkeit wird geprüft …')}
									</p>
                }
								<ErrorNote message={error ?? (payCancelled ? t('Die Zahlung wurde nicht abgeschlossen. Ihre Buchung ist gespeichert – Sie können die Zahlung erneut starten.') : null)} />

								<div data-ev-id="ev_7a090c4a3b" className="flex flex-col-reverse gap-3 border-t border-border pt-5 sm:flex-row sm:justify-between">
									{idx > 0 ?
                  <button data-ev-id="ev_fa21378ac7" type="button" onClick={() => goTo(visible[idx - 1].id)} className={btnSecondary}>
											<ArrowLeft className="h-4 w-4" aria-hidden="true" /> {t('Zurück')}
										</button> :

                  <span data-ev-id="ev_8a1d827848" />
                  }
									{isLast ?
                  <button data-ev-id="ev_dd989c22c7" type="button" onClick={submit} disabled={busy} className={`${btnAccent} sm:min-w-56`}>
											{onlineProvider ? busy ? t('Weiter zur Zahlung …') : t('Jetzt buchen und bezahlen') : busy ? t('Wird gesendet …') : property.booking_cta_label || t('Verbindlich anfragen')}
										</button> :

                  <button data-ev-id="ev_18ec0a3550" type="button" onClick={next} disabled={guestBlocked} className={`${btnAccent} sm:min-w-44`}>
											{t('Weiter')} <ArrowRight className="h-4 w-4" aria-hidden="true" />
										</button>
                  }
								</div>
							</section>
							<div data-ev-id="ev_25ac0e57ad" className="lg:sticky lg:top-6">
								<CheckoutSummary property={property} quote={quote} stay={draft.stay} image={image} />
							</div>
						</div>
					</>
          }
			</main>
			<HotelFooter property={property} />
		</div>
    </HotelI18nProvider>);

}