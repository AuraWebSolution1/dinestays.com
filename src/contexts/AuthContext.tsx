import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { functionError } from '@/lib/notify';

export type AccountRole = 'company' | 'guest';
export type StaffRole = 'support' | 'accounting';
export type BusinessType = 'hotel' | 'restaurant' | 'apartment' | 'cafe';
type Result = { success: boolean; error?: string };

interface AuthContextType {
	user: User | null;
	role: AccountRole | null;
	/** DineStays platform operator (separate from the account role) */
	isOperator: boolean;
	/** Staff role in the operator area with limited rights */
	staffRole: StaffRole | null;
	/** true once the e-mail PIN was confirmed for the current session, null while checking */
	mfaVerified: boolean | null;
	/** Two-factor (e-mail code) switched on for this account */
	mfaEnabled: boolean;
	/** Verify a code and switch two-factor on */
	enableMfa: (pin: string) => Promise<Result>;
	disableMfa: () => Promise<Result>;
	loading: boolean;
	signUp: (
		email: string,
		password: string,
		fullName: string,
		accountType: AccountRole,
		businessType?: BusinessType,
	) => Promise<Result & { needsEmailConfirmation?: boolean }>;
	signIn: (email: string, password: string) => Promise<Result>;
	signOut: () => Promise<void>;
	resetPassword: (email: string) => Promise<Result>;
	sendPin: () => Promise<Result>;
	verifyPin: (pin: string) => Promise<Result>;
}

const AuthContext = createContext<AuthContextType | null>(null);

function sessionIdOf(session: Session | null): string | null {
	if (!session?.access_token) return null;
	try {
		const part = session.access_token.split('.')[1];
		const payload = JSON.parse(atob(part.replace(/-/g, '+').replace(/_/g, '/')));
		return typeof payload.session_id === 'string' ? payload.session_id : null;
	} catch {
		return null;
	}
}

export function AuthProvider({ children }: { children: ReactNode }) {
	const [user, setUser] = useState<User | null>(null);
	const [sessionId, setSessionId] = useState<string | null>(null);
	const [authLoading, setAuthLoading] = useState(true);
	const [roleState, setRoleState] = useState<{ userId: string; role: AccountRole | null; operator: boolean; staff: StaffRole | null } | null>(null);
	const [mfaState, setMfaState] = useState<{ key: string; verified: boolean; enabled: boolean } | null>(null);

	useEffect(() => {
		if (!supabase) {
			setAuthLoading(false);
			return;
		}
		// Verified with the server
		supabase.auth.getUser().then(({ data }) => {
			setUser(data.user ?? null);
			setAuthLoading(false);
		});
		// Session id only identifies the PIN-verified session (the server re-checks it)
		supabase.auth.getSession().then(({ data }) => setSessionId(sessionIdOf(data.session)));
		// Synchronous only – never await Supabase calls in here
		const {
			data: { subscription },
		} = supabase.auth.onAuthStateChange((_event, session) => {
			setUser(session?.user ?? null);
			setSessionId(sessionIdOf(session));
		});
		return () => subscription.unsubscribe();
	}, []);

	const userId = user?.id;
	useEffect(() => {
		if (!supabase || !userId) return;
		let cancelled = false;
		const db = supabase;
		Promise.all([
			db.from('user_roles').select('role').eq('user_id', userId).maybeSingle(),
			db.from('platform_operators').select('user_id').eq('user_id', userId).maybeSingle(),
			db.from('staff_roles').select('role').eq('user_id', userId).maybeSingle(),
		]).then(([r, o, s]) => {
			if (!cancelled)
				setRoleState({ userId, role: (r.data?.role as AccountRole | undefined) ?? null, operator: !!o.data, staff: (s.data?.role as StaffRole | undefined) ?? null });
		});
		return () => {
			cancelled = true;
		};
	}, [userId]);

	const mfaKey = userId && sessionId ? `${userId}:${sessionId}` : null;
	useEffect(() => {
		if (!supabase || !mfaKey) return;
		let cancelled = false;
		supabase.functions.invoke('login-pin', { body: { action: 'status' } }).then(({ data, error }) => {
			if (!cancelled) setMfaState({ key: mfaKey, verified: !error && data?.verified === true, enabled: data?.enabled === true });
		});
		return () => {
			cancelled = true;
		};
	}, [mfaKey]);

	const role = user && roleState?.userId === user.id ? roleState.role : null;
	const isOperator = !!user && roleState?.userId === user.id && roleState.operator;
	const staffRole = user && roleState?.userId === user.id ? roleState.staff : null;
	const mfaVerified = user && mfaKey && mfaState?.key === mfaKey ? mfaState.verified : null;
	const mfaEnabled = !!user && !!mfaKey && mfaState?.key === mfaKey && mfaState.enabled;
	const loading = authLoading || (!!user && (roleState?.userId !== user.id || mfaVerified === null));

	const signUp = useCallback(async (email: string, password: string, fullName: string, accountType: AccountRole, businessType?: BusinessType) => {
		if (!supabase) return { success: false, error: 'Database not connected' };
		const { data, error } = await supabase.auth.signUp({
			email,
			password,
			options: {
				emailRedirectTo: `${window.location.origin}/auth/callback`,
				data: { full_name: fullName, account_type: accountType, ...(businessType ? { business_type: businessType } : {}) },
			},
		});
		if (error) return { success: false, error: error.message };
		if (!data.user) return { success: false, error: 'Registrierung fehlgeschlagen' };
		return { success: true, needsEmailConfirmation: !data.session };
	}, []);

	const signIn = useCallback(async (email: string, password: string) => {
		if (!supabase) return { success: false, error: 'Database not connected' };
		const { data, error } = await supabase.auth.signInWithPassword({ email, password });
		if (error) {
			if (/banned/i.test(error.message) || error.code === 'user_banned') {
				return { success: false, error: 'Dieses Konto wurde vom Plattformbetreiber gesperrt. Bitte wenden Sie sich an DineStays.' };
			}
			return { success: false, error: error.message };
		}
		if (!data.user) return { success: false, error: 'Anmeldung fehlgeschlagen' };
		setUser(data.user);
		setSessionId(sessionIdOf(data.session));
		void supabase.from('audit_logs').insert({ actor_id: data.user.id, actor_email: data.user.email ?? null, action: 'login', entity: 'auth', details: {} });
		return { success: true };
	}, []);

	const signOut = useCallback(async () => {
		if (!supabase) return;
		await supabase.auth.signOut();
		setUser(null);
		setSessionId(null);
	}, []);

	const resetPassword = useCallback(async (email: string) => {
		if (!supabase) return { success: false, error: 'Database not connected' };
		const { error } = await supabase.auth.resetPasswordForEmail(email, {
			redirectTo: `${window.location.origin}/auth/callback`,
		});
		if (error) return { success: false, error: error.message };
		return { success: true };
	}, []);

	const sendPin = useCallback(async () => {
		if (!supabase) return { success: false, error: 'Nicht verbunden' };
		const { error } = await supabase.functions.invoke('login-pin', { body: { action: 'send' } });
		if (error) return { success: false, error: await functionError(error, 'Der Code konnte nicht gesendet werden.') };
		return { success: true };
	}, []);

	const verifyPin = useCallback(
		async (pin: string) => {
			if (!supabase || !mfaKey) return { success: false, error: 'Nicht angemeldet' };
			const { data, error } = await supabase.functions.invoke('login-pin', { body: { action: 'verify', pin } });
			if (error || data?.verified !== true) {
				return { success: false, error: await functionError(error, 'Der Code ist ungültig.') };
			}
			setMfaState((s) => ({ key: mfaKey, verified: true, enabled: s?.key === mfaKey ? s.enabled : true }));
			return { success: true };
		},
		[mfaKey],
	);

	const enableMfa = useCallback(
		async (pin: string) => {
			if (!supabase || !mfaKey) return { success: false, error: 'Nicht angemeldet' };
			const { data, error } = await supabase.functions.invoke('login-pin', { body: { action: 'verify', pin, enable: true } });
			if (error || data?.verified !== true) {
				return { success: false, error: await functionError(error, 'Der Code ist ungültig.') };
			}
			setMfaState({ key: mfaKey, verified: true, enabled: true });
			return { success: true };
		},
		[mfaKey],
	);

	const disableMfa = useCallback(async () => {
		if (!supabase || !mfaKey) return { success: false, error: 'Nicht angemeldet' };
		const { error } = await supabase.functions.invoke('login-pin', { body: { action: 'disable' } });
		if (error) return { success: false, error: await functionError(error, 'Die Einstellung konnte nicht gespeichert werden.') };
		setMfaState({ key: mfaKey, verified: true, enabled: false });
		return { success: true };
	}, [mfaKey]);

	return (
		<AuthContext.Provider
			value={{ user, role, isOperator, staffRole, mfaVerified, mfaEnabled, enableMfa, disableMfa, loading, signUp, signIn, signOut, resetPassword, sendPin, verifyPin }}
		>
			{children}
		</AuthContext.Provider>
	);
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
	const ctx = useContext(AuthContext);
	if (!ctx) throw new Error('useAuth must be used within AuthProvider');
	return ctx;
}
