/**
 * ⚠️ ROUTING RULES:
 * - Router is in main.tsx. Do NOT add another <BrowserRouter> here or anywhere.
 * - Use <Routes> + <Route> components ONLY. Do NOT use useRoutes().
 * - STATIC IMPORTS ONLY — no React.lazy() or dynamic import().
 * - Import from 'react-router' — NOT 'react-router-dom' (does not exist).
 */
import { Routes, Route, useLocation } from 'react-router';
import EmbedWidget from '@/pages/EmbedWidget';
import Index from '@/pages/Index';
import Login from '@/pages/Login';
import Signup from '@/pages/Signup';
import GuestLogin from '@/pages/GuestLogin';
import CompanyLogin from '@/pages/CompanyLogin';
import OperatorLogin from '@/pages/OperatorLogin';
import ForgotPassword from '@/pages/ForgotPassword';
import ResetPassword from '@/pages/ResetPassword';
import AuthCallback from '@/pages/AuthCallback';
import AccountRedirect from '@/pages/AccountRedirect';
import CompanyDashboard from '@/pages/CompanyDashboard';
import GuestDashboard from '@/pages/GuestDashboard';
import Hotels from '@/pages/Hotels';
import Restaurants from '@/pages/Restaurants';
import PortalMap from '@/pages/PortalMap';
import HotelPage from '@/pages/HotelPage';
import WellnessPage from '@/pages/WellnessPage';
import Checkout from '@/pages/Checkout';
import ReservationConfirmed from '@/pages/ReservationConfirmed';
import VerifyPin from '@/pages/VerifyPin';
import CheckIn from '@/pages/CheckIn';
import Updates from '@/pages/Updates';
import OperatorDashboard from '@/pages/OperatorDashboard';
import PlatformPage from '@/pages/PlatformPage';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { RevealObserver } from '@/components/RevealObserver';
import { CookieConsent } from '@/components/CookieConsent';
import { CookieFloatingButton } from '@/components/CookieFloatingButton';
import { SkipLink } from '@/components/SkipLink';
import { FullPageSpinner } from '@/components/ui-bits';
import { useDomainProperty } from '@/hooks/use-domain-property';

export default function App() {
	const domain = useDomainProperty();
	const { pathname } = useLocation();
	// Embeddable booking mask: no cookie banner or page chrome inside the iframe of external websites.
	// Tolerates a trailing slash, which some hosts/website builders append ("/einbetten/").
	if (/^\/einbetten\/*$/i.test(pathname)) return <EmbedWidget />;
	if (domain.loading) return <FullPageSpinner />;
	return (
		<>
		<SkipLink />
		<RevealObserver />
		<CookieConsent />
		<CookieFloatingButton />
		<Routes>
			<Route path="/" element={domain.slug ? <HotelPage slugOverride={domain.slug} /> : <Index />} />
			<Route path="/login" element={<Login />} />
			<Route path="/login/gast" element={<GuestLogin />} />
			<Route path="/login/unternehmen" element={<CompanyLogin />} />
			<Route path="/login/betreiber" element={<OperatorLogin />} />
			<Route path="/registrieren" element={<Signup />} />
			<Route path="/passwort-vergessen" element={<ForgotPassword />} />
			<Route path="/auth/callback" element={<AuthCallback />} />
			<Route path="/auth/reset-password" element={<ResetPassword />} />
			<Route path="/konto" element={<AccountRedirect />} />
			<Route path="/bestaetigen" element={<VerifyPin />} />
			<Route path="/updates" element={<Updates />} />
			<Route path="/checkin" element={<CheckIn domainSlug={domain.slug} />} />
			<Route path="/checkin/:token" element={<CheckIn />} />
			<Route
				path="/unternehmen"
				element={
					<ProtectedRoute role="company">
						<CompanyDashboard />
					</ProtectedRoute>
				}
			/>
			<Route
				path="/gast"
				element={
					<ProtectedRoute role="guest">
						<GuestDashboard />
					</ProtectedRoute>
				}
			/>
			<Route
				path="/betreiber"
				element={
					<ProtectedRoute operator>
						<OperatorDashboard />
					</ProtectedRoute>
				}
			/>
			<Route path="/seite/:slug" element={<PlatformPage />} />
			<Route path="/hotels" element={<Hotels />} />
			<Route path="/ferienwohnungen" element={<Hotels key="apartment" kind="apartment" />} />
			<Route path="/gasthaeuser" element={<Restaurants key="restaurant" />} />
			<Route path="/cafes" element={<Restaurants key="cafe" kind="cafe" />} />
			<Route path="/cafe/:slug" element={<HotelPage />} />
			<Route path="/cafe/:slug/reserviert" element={<ReservationConfirmed />} />
			<Route path="/karte" element={<PortalMap />} />
			<Route path="/gasthaus/:slug" element={<HotelPage />} />
			<Route path="/gasthaus/:slug/reserviert" element={<ReservationConfirmed />} />
			<Route path="/ferienwohnung/:slug" element={<HotelPage />} />
			<Route path="/ferienwohnung/:slug/buchen" element={<Checkout />} />
			<Route path="/ferienwohnung/:slug/wellness" element={<WellnessPage />} />
			<Route path="/ferienwohnung/:slug/reserviert" element={<ReservationConfirmed />} />
			<Route path="/hotel/:slug" element={<HotelPage />} />
			<Route path="/hotel/:slug/buchen" element={<Checkout />} />
			<Route path="/hotel/:slug/wellness" element={<WellnessPage />} />
			<Route path="/hotel/:slug/reserviert" element={<ReservationConfirmed />} />
			<Route path="/reserviert" element={domain.slug ? <ReservationConfirmed slugOverride={domain.slug} /> : <Restaurants />} />
			<Route path="/wellness" element={domain.slug ? <WellnessPage slugOverride={domain.slug} /> : <Hotels />} />
			<Route path="/buchen" element={domain.slug ? <Checkout slugOverride={domain.slug} /> : <Hotels />} />
		</Routes>
		</>
	);
}
