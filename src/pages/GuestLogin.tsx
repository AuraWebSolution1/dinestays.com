import { useSearchParams } from 'react-router';
import { AuthLayout } from '@/components/AuthLayout';
import { LoginForm } from '@/components/LoginForm';
import { LoginAreaTabs } from '@/components/LoginAreaTabs';
import { safeRedirect } from '@/lib/auth-helpers';
import { useDocumentTitle } from '@/hooks/use-document-title';

export default function GuestLogin() {
  useDocumentTitle('Gäste-Login – DineStays');
  const [params] = useSearchParams();
  return (
    <AuthLayout title="Gäste-Login" subtitle="Ihre Buchungen, Reservierungen und Nachrichten.">
      <div data-ev-id="ev_e31b5cd302" className="mb-6"><LoginAreaTabs active="guest" /></div>
      <LoginForm kind="guest" redirect={safeRedirect(params.get('redirect'))} />
    </AuthLayout>);

}