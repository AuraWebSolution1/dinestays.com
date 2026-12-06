import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { CalendarDays, CheckCircle2, Clock, Mail, MapPin, Phone, UserRound, Users } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { loadPropertyBySlug } from '@/lib/property-lookup';
import type { Tables } from '@/integrations/supabase/helpers';
import { useAuth } from '@/contexts/AuthContext';
import { FullPageSpinner } from '@/components/ui-bits';
import { PublicHeader } from '@/components/PublicHeader';
import { HotelFooter } from '@/components/hotel/HotelFooter';
import { HotelI18nProvider, useHotelI18nState } from '@/contexts/HotelI18nContext';
import { hotelPaths } from '@/lib/booking';
import { mediaUrl } from '@/lib/media';
import { brandStyle } from '@/lib/brand';
import { btnAccent, btnPrimary, cardCls } from '@/lib/ui';
import { usePageMeta } from '@/hooks/use-page-meta';
import houseImg from '@/assets/generated/guesthouse.webp';

type Property = Tables<'properties'>;
type Reservation = Tables<'table_reservations'>;

/** Confirmation page shown right after a table reservation. */
export default function ReservationConfirmed({ slugOverride }: {slugOverride?: string;}) {
  const params = useParams();
  const slug = slugOverride ?? params.slug;
  const [search] = useSearchParams();
  const id = search.get('id');
  const { user, loading: authLoading } = useAuth();
  const [property, setProperty] = useState<Property | null>(null);
  const [reservation, setReservation] = useState<Reservation | null>(null);
  const [loading, setLoading] = useState(true);
  const i18n = useHotelI18nState(property);
  const { t, locale } = i18n;

  usePageMeta({
    title: property ? t('Reservierung bestätigt – {name}', { name: property.name }) : 'Reservierung bestätigt',
    description: null,
    noindex: true
  });

  useEffect(() => {
    if (authLoading) return;
    if (!supabase || !slug) {
      setLoading(false);
      return;
    }
    const db = supabase;
    (async () => {
      const { data: p } = await loadPropertyBySlug(slug);
      setProperty(p ?? null);
      if (p && id && user) {
        const { data: r } = await db.from('table_reservations').select('*').eq('id', id).eq('property_id', p.id).eq('guest_id', user.id).maybeSingle();
        setReservation(r ?? null);
      }
      setLoading(false);
    })();
  }, [slug, id, user, authLoading]);

  if (loading || authLoading) return <FullPageSpinner />;

  if (!property) {
    return (
      <div data-ev-id="ev_dfa006284b" className="min-h-screen bg-muted">
				<PublicHeader />
				<main data-ev-id="ev_537c30f6cb" className="mx-auto max-w-xl px-5 py-20 text-center">
					<h1 data-ev-id="ev_bf59d9e0f3" className="font-heading text-2xl font-bold">Gasthaus nicht gefunden</h1>
					<Link data-ev-id="ev_7cc8f502a5" to="/gasthaeuser" className={`${btnPrimary} mt-6`}>Alle Gasthäuser</Link>
				</main>
			</div>);

  }

  const paths = hotelPaths(property.slug, !!slugOverride, property.business_type);
  const image = mediaUrl(property.cover_path) ?? houseImg;
  const dateLabel = reservation ?
  new Date(`${reservation.reservation_date}T12:00:00`).toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) :
  '';
  const time = reservation?.start_time.slice(0, 5) ?? '';
  const cancelled = reservation?.status === 'cancelled';

  return (
    <HotelI18nProvider value={i18n}>
			<div data-ev-id="ev_07d2a2373a" className="min-h-screen bg-muted font-sans text-ink antialiased" style={brandStyle(property)}>
				<PublicHeader brand={{ logo: mediaUrl(property.logo_path), name: property.name, href: paths.hotel }} />
				<div data-ev-id="ev_139be6bc96" className="relative h-40 overflow-hidden sm:h-52">
					<img data-ev-id="ev_b6bef8fa0e" src={image} alt="" className="h-full w-full object-cover" />
					<div data-ev-id="ev_35d0586e34" className="absolute inset-0 bg-gradient-to-b from-black/30 to-black/60" aria-hidden="true" />
				</div>

				<main data-ev-id="ev_ecbb39c2d7" className="mx-auto -mt-16 max-w-2xl px-5 pb-16">
					{!reservation ?
          <section data-ev-id="ev_dd66246926" className={`${cardCls} relative p-8 text-center`}>
							<h1 data-ev-id="ev_e0bd25a442" className="font-heading text-2xl font-bold">{t('Reservierung nicht gefunden')}</h1>
							<p data-ev-id="ev_1cc7792ed8" className="mt-2 text-pretty text-muted-foreground">
								{user ? t('Ihre Reservierungen finden Sie jederzeit in Ihrem Gastbereich.') : t('Bitte melden Sie sich an, um Ihre Reservierung zu sehen.')}
							</p>
							<Link data-ev-id="ev_5a0a299323" to={user ? '/gast' : '/login/gast'} className={`${btnPrimary} mt-6`}>
								{user ? t('Meine Reservierungen') : t('Zum Gast-Login')}
							</Link>
						</section> :

          <section data-ev-id="ev_e84dce6fe4" className={`${cardCls} relative overflow-hidden`} aria-labelledby="confirm-title">
							<div data-ev-id="ev_ad0303fe12" className={`flex flex-col items-center gap-3 px-6 pt-8 pb-6 text-center ${cancelled ? 'bg-red-50' : 'bg-emerald-50'}`}>
								<span data-ev-id="ev_5f8627202c" className={`flex h-14 w-14 items-center justify-center rounded-full ${cancelled ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'}`}>
									<CheckCircle2 className="h-8 w-8" aria-hidden="true" />
								</span>
								<h1 data-ev-id="ev_42fd701fd0" id="confirm-title" className="font-heading text-2xl font-bold text-balance sm:text-3xl">
									{cancelled ? t('Reservierung storniert') : t('Ihr Tisch ist reserviert')}
								</h1>
								<p data-ev-id="ev_0b6011bb77" className="text-pretty text-muted-foreground">
									{t('Vielen Dank, {name}. {house} freut sich auf Ihren Besuch.', { name: reservation.guest_name, house: property.name })}
								</p>
							</div>

							<div data-ev-id="ev_3079462193" className="flex flex-col gap-6 p-6 sm:p-8">
								<div data-ev-id="ev_1b80ce5a5a" className="flex flex-col items-center gap-1 rounded-lg border border-border bg-white px-4 py-5 text-center">
									<span data-ev-id="ev_e39e1bfb8e" className="text-sm text-muted-foreground">{t('Ihr Tischzeitpunkt')}</span>
									<span data-ev-id="ev_419f380374" className="font-heading text-3xl font-bold tabular-nums">{time} {t('Uhr')}</span>
									<span data-ev-id="ev_3aa91eceef" className="font-medium">{dateLabel}</span>
								</div>

								<dl data-ev-id="ev_576349c18f" className="grid gap-4 sm:grid-cols-2">
									<Detail icon={CalendarDays} label={t('Datum')} value={dateLabel} />
									<Detail icon={Clock} label={t('Uhrzeit')} value={`${time} ${t('Uhr')}`} />
									<Detail icon={Users} label={t('Personen')} value={t('{n} Personen', { n: reservation.party_size })} />
									<Detail icon={UserRound} label={t('Name')} value={reservation.guest_name} />
									{reservation.guest_phone && <Detail icon={Phone} label={t('Telefon')} value={reservation.guest_phone} />}
									{property.address && <Detail icon={MapPin} label={t('Adresse')} value={property.address} />}
								</dl>
								{reservation.note &&
              <div data-ev-id="ev_147c26aef5" className="rounded-md bg-muted px-4 py-3 text-sm">
										<p data-ev-id="ev_3e6bea8069" className="font-semibold">{t('Ihre Wünsche')}</p>
										<p data-ev-id="ev_027711e9cc" className="mt-1 whitespace-pre-line text-muted-foreground">{reservation.note}</p>
									</div>
              }

								{!cancelled &&
              <div data-ev-id="ev_205bc9472a" className="flex gap-3 rounded-lg border border-primary/20 bg-primary/5 p-4" role="note">
										<Mail className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
										<div data-ev-id="ev_0fe4268b45" className="text-sm">
											<p data-ev-id="ev_fcc261e450" className="font-semibold">{t('Bestätigung per E-Mail unterwegs')}</p>
											<p data-ev-id="ev_3d7ee801e2" className="mt-1 text-pretty text-muted-foreground">
												{t('Wir haben Ihnen eine Bestätigung an {email} geschickt. Bitte prüfen Sie auch Ihren Spam-Ordner.', { email: reservation.guest_email })}
											</p>
										</div>
									</div>
              }

								{property.reservation_note &&
              <p data-ev-id="ev_47deafa2d6" className="text-xs leading-relaxed whitespace-pre-line text-muted-foreground">{property.reservation_note}</p>
              }

								<div data-ev-id="ev_566f4dadc7" className="flex flex-col gap-3 sm:flex-row">
									<Link data-ev-id="ev_ec3925caa1" to="/gast" className={`${btnAccent} flex-1`}>{t('Meine Reservierungen')}</Link>
									<Link data-ev-id="ev_6d1c4187f3" to={paths.hotel} className={`${btnPrimary} flex-1`}>{t('Zurück zum Gasthaus')}</Link>
								</div>
								<p data-ev-id="ev_59948bc78a" className="text-center text-xs text-muted-foreground">
									{t('Falls Sie nicht kommen können, stornieren Sie bitte in Ihrem Gastbereich.')}
								</p>
							</div>
						</section>
          }
				</main>
				<HotelFooter property={property} />
			</div>
		</HotelI18nProvider>);

}

function Detail({ icon: Icon, label, value }: {icon: typeof Clock;label: string;value: string;}) {
  return (
    <div data-ev-id="ev_9b3922f117" className="flex gap-3">
			<Icon className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
			<div data-ev-id="ev_600a1bf978" className="min-w-0">
				<dt data-ev-id="ev_ed0069bc6a" className="text-xs text-muted-foreground">{label}</dt>
				<dd data-ev-id="ev_67dcfd84a2" className="font-medium break-words">{value}</dd>
			</div>
		</div>);

}