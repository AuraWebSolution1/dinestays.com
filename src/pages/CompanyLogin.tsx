import { useSearchParams } from 'react-router';
import { AuthLayout } from '@/components/AuthLayout';
import { LoginForm } from '@/components/LoginForm';
import { LoginAreaTabs } from '@/components/LoginAreaTabs';
import { safeRedirect } from '@/lib/auth-helpers';
import { useDocumentTitle } from '@/hooks/use-document-title';

export default function CompanyLogin() {
  useDocumentTitle('Unternehmens-Login – DineStays');
  const [params] = useSearchParams();
  return (
    <AuthLayout title="Unternehmens-Login" subtitle="Für Hotels, Ferienwohnungen und Gasthäuser.">
      <div data-ev-id="ev_119f6e6a0d" className="mb-6"><LoginAreaTabs active="company" /></div>
      <LoginForm kind="company" redirect={safeRedirect(params.get('redirect'))} />
    </AuthLayout>);

}