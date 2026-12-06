import { supabase } from '@/integrations/supabase/client';
import { functionError } from '@/lib/notify';

export type OnlineProvider = 'stripe' | 'paypal' | 'mollie';

export interface ProviderState {
	connected: boolean;
	ready: boolean;
}

export interface PaymentAccountStatus {
	account: { commission_percent: number; stripe: ProviderState; paypal: ProviderState; mollie: ProviderState };
	configured: Record<OnlineProvider, boolean>;
}

/** Calls the payment server function. Returns data or an error message. */
export async function callPayments<T>(body: Record<string, unknown>): Promise<{ data?: T; error?: string }> {
	if (!supabase) return { error: 'Die Datenbank ist nicht verbunden.' };
	const { data, error } = await supabase.functions.invoke('payments', { body });
	if (error) return { error: await functionError(error, 'Der Zahlungsdienst ist gerade nicht erreichbar.') };
	return { data: data as T };
}
