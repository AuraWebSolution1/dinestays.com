import type { AccountRole } from '@/contexts/AuthContext';

export const dashboardFor = (role: AccountRole) => (role === 'company' ? '/unternehmen' : '/gast');
