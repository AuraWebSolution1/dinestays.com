import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { BadgeCheck, BedDouble, CalendarDays, CalendarX, CreditCard, ExternalLink, FileText, Globe, Mail, Map as MapIcon, Megaphone, MessageSquare, Palette, Scale, Search, Settings, Share2, ShieldCheck, Sparkles, UtensilsCrossed } from 'lucide-react';
import { ServicesPanel } from '@/components/company/ServicesPanel';
import { VerificationPanel } from '@/components/company/VerificationPanel';
import { LegalPanel } from '@/components/company/LegalPanel';
import { BlockedDatesPanel } from '@/components/company/BlockedDatesPanel';
import { LocationPanel } from '@/components/company/LocationPanel';
import { SecurityPanel } from '@/components/company/SecurityPanel';
import { ShowcasePanel } from '@/components/company/ShowcasePanel';
import { btnPrimary, btnSecondary } from '@/lib/ui';
import type { Tables } from '@/integrations/supabase/helpers';
import { supabase } from '@/integrations/supabase/client';
import { propertyPath } from '@/lib/property-paths';
import { useAuth } from '@/contexts/AuthContext';
import { AppShell, type ShellTab } from '@/components/AppShell';
import { ErrorNote, FullPageSpinner } from '@/components/ui-bits';
import { PropertySettings } from '@/components/company/PropertySettings';
import { BookingsManager } from '@/components/company/BookingsManager';
import { InvoicesPanel } from '@/components/company/InvoicesPanel';
import { MessagesPanel } from '@/components/company/MessagesPanel';
import { RoomsPanel } from '@/components/company/RoomsPanel';
import { OffersPanel } from '@/components/company/OffersPanel';
import { DesignPanel } from '@/components/company/DesignPanel';
import { PaymentsPanel } from '@/components/company/PaymentsPanel';
import { EmailBrandingPanel } from '@/components/company/EmailBrandingPanel';
import { DomainSeoPanel } from '@/components/company/DomainSeoPanel';
import { DomainPanel } from '@/components/company/DomainPanel';
import { SocialLinksPanel } from '@/components/company/SocialLinksPanel';
import { Logo } from '@/components/Header';
import { useDocumentTitle } from '@/hooks/use-document-title';
import { BookOpenText } from 'lucide-react';
import { HelpBox } from '@/components/HelpBox';
import { HotelTextsPanel } from '@/components/company/HotelTextsPanel';
import { COMPANY_HELP } from '@/lib/help-texts';
import { LanguagesPanel } from '@/components/company/LanguagesPanel';
import { Languages, LifeBuoy, Mountain } from 'lucide-react';
import { ExcursionsPanel } from '@/components/company/ExcursionsPanel';
import { SupportPanel } from '@/components/company/SupportPanel';
import { WellnessPanel } from '@/components/company/WellnessPanel';
import { ReviewsPanel } from '@/components/company/ReviewsPanel';
import { CalendarClock, Clock, Flower2, Star } from 'lucide-react';
import { ReservationsPanel } from '@/components/company/ReservationsPanel';
import { RestaurantSettingsPanel } from '@/components/company/RestaurantSettingsPanel';
import { MenuCardsPanel } from '@/components/company/MenuCardsPanel';
import { FoodInfoPanel } from '@/components/company/FoodInfoPanel';
import { GalleryPanel } from '@/components/company/GalleryPanel';
import { TransitLinksPanel } from '@/components/company/TransitLinksPanel';
import { Images } from 'lucide-react';
import { Wheat } from 'lucide-react';
import { termsFor } from '@/lib/business-terms';
import { LoyaltyPanel } from '@/components/company/LoyaltyPanel';
import { BadgePercent } from 'lucide-react';

type Tab = 'sprachen' | 'texte' | 'freigabe' | 'buchungen' | 'sperrtage' | 'leistungen' | 'rechtliches' | 'zimmer' | 'angebote' | 'ausfluege' | 'rechnungen' | 'nachrichten' | 'design' | 'zahlungen' | 'email' | 'domain' | 'seo' | 'social' | 'lage' | 'startseite' | 'sicherheit' | 'einstellungen' | 'support' | 'wellness' | 'bewertungen' | 'reservierungen' | 'tische' | 'karten' | 'allergene' | 'galerie' | 'kundenkarte';

/** Tabs that only make sense for hotels (rooms, stays, online payment). */
const HOTEL_ONLY: Tab[] = ['buchungen', 'sperrtage', 'zimmer', 'angebote', 'wellness', 'bewertungen', 'rechnungen', 'zahlungen'];
const RESTAURANT_TABS: ShellTab<Tab>[] = [
{ id: 'reservierungen', label: 'Tischreservierungen', icon: CalendarClock },
{ id: 'tische', label: 'Öffnungszeiten & Plätze', icon: Clock },
{ id: 'karten', label: 'Speise- & Getränkekarte', icon: FileText },
{ id: 'allergene', label: 'Allergene & Zusatzstoffe', icon: Wheat }];

const tabs: ShellTab<Tab>[] = [
{ id: 'freigabe', label: 'Steuerdaten & Freigabe', icon: BadgeCheck },
{ id: 'buchungen', label: 'Buchungen & Stornos', icon: CalendarDays },
{ id: 'sperrtage', label: 'Sperrtage', icon: CalendarX },
{ id: 'zimmer', label: 'Zimmer & Preise', icon: BedDouble },
{ id: 'leistungen', label: 'WLAN, Verpflegung & Check-in', icon: UtensilsCrossed },
{ id: 'angebote', label: 'Angebote', icon: Sparkles },
{ id: 'wellness', label: 'Wellness-Seite', icon: Flower2 },
{ id: 'ausfluege', label: 'Top 10 Ausflugsziele', icon: Mountain },
{ id: 'bewertungen', label: 'Gästebewertungen', icon: Star },
{ id: 'rechnungen', label: 'Rechnungen', icon: FileText },
{ id: 'nachrichten', label: 'Nachrichten', icon: MessageSquare },
{ id: 'kundenkarte', label: 'Digitale Kundenkarte', icon: BadgePercent },
{ id: 'design', label: 'Design & Slider', icon: Palette },
{ id: 'galerie', label: 'Galerie-Manager', icon: Images },
{ id: 'texte', label: 'Texte der Hotelseite', icon: BookOpenText },
{ id: 'sprachen', label: 'Sprachen & Übersetzung', icon: Languages },
{ id: 'lage', label: 'Lage, Karte & ÖPNV', icon: MapIcon },
{ id: 'startseite', label: 'Partner-Vorstellung', icon: Megaphone },
{ id: 'zahlungen', label: 'Zahlungen & Online-Zahlung', icon: CreditCard },
{ id: 'email', label: 'E-Mail-Branding', icon: Mail },
{ id: 'domain', label: 'Domain', icon: Globe },
{ id: 'seo', label: 'SEO', icon: Search },
{ id: 'social', label: 'Social Media', icon: Share2 },
{ id: 'rechtliches', label: 'AGB & Impressum', icon: Scale },
{ id: 'sicherheit', label: 'Sicherheit (2FA)', icon: ShieldCheck },
{ id: 'einstellungen', label: 'Stammdaten', icon: Settings },
{ id: 'support', label: 'Hilfe & Support', icon: LifeBuoy }];


export default function CompanyDashboard() {
  useDocumentTitle('Unternehmensbereich – DineStays');
  const { user } = useAuth();
  const [property, setProperty] = useState<Tables<'properties'> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // Back from Stripe / PayPal / Mollie onboarding → open the payments tab
  const [paymentReturn] = useState(() => {
    const q = new URLSearchParams(window.location.search);
    return q.has('zahlung_verbunden') || (q.get('state') ?? '').startsWith('mollie:');
  });
  const [tab, setTab] = useState<Tab>(paymentReturn ? 'zahlungen' : 'buchungen');

  const userId = user?.id;
  useEffect(() => {
    if (!supabase || !userId) return;
    supabase.
    from('properties').
    select('*').
    eq('owner_id', userId).
    order('created_at', { ascending: true }).
    limit(1).
    maybeSingle().
    then(({ data, error: err }) => {
      if (err) setError(err.message);
      setProperty(data ?? null);
      if (data?.business_type === 'restaurant' || data?.business_type === 'cafe') setTab('reservierungen');
      if (data && data.verification_status !== 'approved' && !paymentReturn) setTab('freigabe');
      setLoading(false);
    });
  }, [userId, paymentReturn]);

  if (loading) return <FullPageSpinner />;

  if (!property) {
    return (
      <div data-ev-id="ev_b48197c896" className="min-h-screen bg-muted px-5 py-10">
				<div data-ev-id="ev_b05e72d270" className="mx-auto max-w-3xl">
					<Link data-ev-id="ev_25a508e366" to="/" aria-label="Zur Startseite">
						<Logo />
					</Link>
					<h1 data-ev-id="ev_7b143d0ae9" className="mt-10 font-heading text-3xl font-bold tracking-tight">Richten Sie Ihren Betrieb ein</h1>
					<p data-ev-id="ev_01dc4b7eff" className="mt-2 text-muted-foreground">
						Wählen Sie, ob Sie ein Hotel, ein Gasthaus bzw. eine Wirtschaft, ein Café oder eine Ferienwohnung betreiben. Die Angaben erscheinen auf Ihrer öffentlichen Seite und können später geändert werden.
					</p>
					<div data-ev-id="ev_f336f775fe" className="mt-8">
						<ErrorNote message={error} />
						<PropertySettings property={null} onSaved={(p) => {setProperty(p);setTab('freigabe');}} />
					</div>
				</div>
			</div>);

  }

  const isRestaurant = property.business_type === 'restaurant' || property.business_type === 'cafe';
  const terms = termsFor(property.business_type);
  const apartmentLabels: Partial<Record<Tab, string>> = { zimmer: 'Wohnungen & Preise', texte: 'Texte der Ferienwohnungsseite' };
  const visibleTabs: ShellTab<Tab>[] = isRestaurant ?
  [tabs[0], ...RESTAURANT_TABS, ...tabs.slice(1).filter((t) => !HOTEL_ONLY.includes(t.id))] :
  property.business_type === 'apartment' ?
  tabs.map((t) => apartmentLabels[t.id] ? { ...t, label: apartmentLabels[t.id]! } : t) :
  tabs;
  const liveDomain = property.domain_status === 'active' && property.custom_domain ? property.custom_domain : null;

  return (
    <AppShell<Tab>
      areaLabel="Unternehmen"
      title={property.name}
      subtitle={
      <span data-ev-id="ev_bf79891970" className="text-sm">
					Ihre Seite: <span data-ev-id="ev_bf69619f04" className="font-medium text-ink">{liveDomain ?? `${window.location.host}${propertyPath(property.slug, property.business_type)}`}</span>
				</span>
      }
      actions={
      <>
					<a data-ev-id="ev_0aaf7f4279" href={propertyPath(property.slug, property.business_type)} target="_blank" rel="noopener" className={btnPrimary}>
						Zu meiner Landingpage <ExternalLink className="h-4 w-4" aria-hidden="true" />
					</a>
					<button data-ev-id="ev_6dea0bf215" type="button" onClick={() => setTab('domain')} className={btnSecondary}>
						<Globe className="h-4 w-4" aria-hidden="true" /> {liveDomain ?? 'Eigene Domain einrichten'}
					</button>
				</>
      }
      tabs={visibleTabs}
      active={tab}
      onTab={setTab}>
      
			{property.verification_status !== 'approved' && tab !== 'freigabe' &&
      <div data-ev-id="ev_bff0b38294" className="mb-6 flex flex-col gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 sm:flex-row sm:items-center sm:justify-between" role="status">
					<p data-ev-id="ev_42365496e4" className="text-pretty">
						{property.verification_status === 'submitted' ?
          `Ihre ${terms.page} wird gerade geprüft und ist bis zur Freigabe nicht öffentlich.` :
          `Ihre ${terms.page} ist noch nicht öffentlich. Bitte hinterlegen Sie Steuernummer und USt-IdNr. und reichen Sie die Seite zur Freigabe ein.`}
					</p>
					<button data-ev-id="ev_e2ed6dca04" type="button" onClick={() => setTab('freigabe')} className={btnSecondary}>
						<BadgeCheck className="h-4 w-4" aria-hidden="true" /> Zur Freigabe
					</button>
				</div>
      }
			<HelpBox key={tab} help={COMPANY_HELP[tab]} className="mb-6" />
      {tab === 'texte' && <HotelTextsPanel property={property} onSaved={setProperty} />}
      {tab === 'sprachen' && <LanguagesPanel property={property} onSaved={setProperty} />}
      {tab === 'freigabe' && <VerificationPanel property={property} onSaved={setProperty} />}
			{tab === 'buchungen' && <BookingsManager property={property} />}
			{tab === 'reservierungen' && <ReservationsPanel property={property} onSaved={setProperty} />}
			{tab === 'tische' && <RestaurantSettingsPanel property={property} onSaved={setProperty} />}
			{tab === 'karten' && <MenuCardsPanel property={property} onSaved={setProperty} />}
			{tab === 'allergene' && <FoodInfoPanel property={property} onSaved={setProperty} />}
			{tab === 'galerie' && <GalleryPanel property={property} onSaved={setProperty} />}
			{tab === 'sperrtage' && <BlockedDatesPanel property={property} />}
			{tab === 'leistungen' && <ServicesPanel property={property} onSaved={setProperty} />}
			{tab === 'rechtliches' && <LegalPanel property={property} onSaved={setProperty} />}
			{tab === 'zimmer' && <RoomsPanel property={property} />}
			{tab === 'angebote' && <OffersPanel property={property} />}
			{tab === 'ausfluege' && <ExcursionsPanel property={property} />}
			{tab === 'wellness' && <WellnessPanel property={property} onSaved={setProperty} />}
			{tab === 'bewertungen' && <ReviewsPanel property={property} />}
			{tab === 'support' && <SupportPanel property={property} />}
			{tab === 'design' && <DesignPanel property={property} onSaved={setProperty} />}
			{tab === 'zahlungen' && <PaymentsPanel property={property} onSaved={setProperty} />}
			{tab === 'email' && <EmailBrandingPanel property={property} onSaved={setProperty} />}
			{tab === 'domain' && <DomainPanel property={property} onSaved={setProperty} />}
			{tab === 'seo' && <DomainSeoPanel property={property} onSaved={setProperty} />}
			{tab === 'social' && <SocialLinksPanel property={property} onSaved={setProperty} />}
			{tab === 'lage' && <><LocationPanel property={property} onSaved={setProperty} /><TransitLinksPanel property={property} /></>}
			{tab === 'startseite' && <ShowcasePanel property={property} onSaved={setProperty} />}
			{tab === 'sicherheit' && <SecurityPanel />}
			{tab === 'rechnungen' && <InvoicesPanel property={property} />}
			{tab === 'nachrichten' && <MessagesPanel property={property} />}
			{tab === 'kundenkarte' && <LoyaltyPanel property={property} onSaved={setProperty} />}
			{tab === 'einstellungen' && <PropertySettings property={property} onSaved={setProperty} />}
		</AppShell>);

}