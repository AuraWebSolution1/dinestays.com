import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router';
import { useAuth } from '@/contexts/AuthContext';
import { Spinner } from '@/components/ui-bits';
import { btnPrimary, btnSecondary } from '@/lib/ui';
import { useHotelI18n } from '@/contexts/HotelI18nContext';

/** Renders children only for logged-in, PIN-verified guests, otherwise a login prompt. */
export function GuestGate({ action, children }: {action: string;children: ReactNode;}) {
  const { user, role, mfaVerified, loading } = useAuth();
  const { t } = useHotelI18n();
  const location = useLocation();
  const redirect = encodeURIComponent(location.pathname + location.search);

  if (loading) return <Spinner />;
  if (!user) {
    return (
      <div data-ev-id="ev_d9d211a76c" className="flex flex-col gap-3">
				<p data-ev-id="ev_ae6494025b" className="text-sm text-muted-foreground">{t('Bitte melden Sie sich mit Ihrem Gastkonto an, um {action}.', { action })}</p>
				<Link data-ev-id="ev_9f7e725533" to={`/login/gast?redirect=${redirect}`} className={btnPrimary}>
					{t('Anmelden')}
				</Link>
				<Link data-ev-id="ev_3bbf9b8519" to={`/registrieren?redirect=${redirect}`} className={btnSecondary}>
					{t('Gastkonto erstellen')}
				</Link>
			</div>);

  }
  if (!mfaVerified) {
    return (
      <div data-ev-id="ev_eaa07b2f13" className="flex flex-col gap-3">
				<p data-ev-id="ev_9c9e8dc2b2" className="text-sm text-muted-foreground">{t('Bitte bestätigen Sie zuerst Ihre Anmeldung mit dem Code aus Ihrer E-Mail.')}</p>
				<Link data-ev-id="ev_a8fb47b808" to={`/bestaetigen?redirect=${redirect}`} className={btnPrimary}>
					{t('Anmeldung bestätigen')}
				</Link>
			</div>);

  }
  if (role !== 'guest') {
    return (
      <p data-ev-id="ev_a2dded5d7f" className="rounded-md bg-muted p-4 text-sm text-muted-foreground">
				{t('Sie sind als Unternehmen angemeldet. Diese Funktion steht nur Gästen zur Verfügung.')}
			</p>);

  }
  return <>{children}</>;
}