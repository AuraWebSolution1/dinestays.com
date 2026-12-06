import { useEffect } from 'react';
import { useNavigate } from 'react-router';
import { supabase } from '@/integrations/supabase/client';
import { FullPageSpinner } from '@/components/ui-bits';

export default function AuthCallback() {
	const navigate = useNavigate();

	useEffect(() => {
		const hash = window.location.hash;
		const params = new URLSearchParams(hash.slice(1));
		if (params.get('type') === 'recovery' || params.get('error_code')) {
			navigate(`/auth/reset-password${hash}`, { replace: true });
			return;
		}
		if (!supabase) {
			navigate('/', { replace: true });
			return;
		}
		supabase.auth.getSession().then(() => navigate('/konto', { replace: true }));
	}, [navigate]);

	return <FullPageSpinner />;
}
