import { useEffect } from 'react';
import { useNavigate } from 'react-router';
import { useAuth } from '@/contexts/AuthContext';
import { FullPageSpinner } from '@/components/ui-bits';
import { dashboardFor } from '@/lib/routes';

export default function AccountRedirect() {
  const { user, role, isOperator, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (loading) return;
    if (!user) navigate('/login', { replace: true });else
    if (role) navigate(dashboardFor(role), { replace: true });else
    if (isOperator) navigate('/betreiber', { replace: true });
  }, [loading, user, role, isOperator, navigate]);

  if (!loading && user && !role && !isOperator) {
    return (
      <div data-ev-id="ev_0b24baa3ac" className="flex min-h-screen items-center justify-center bg-muted px-5 text-center text-muted-foreground">
				Für Ihr Konto wurde kein Kontotyp gefunden.
			</div>);

  }
  return <FullPageSpinner />;
}