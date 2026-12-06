import { supabase } from '@/integrations/supabase/client';

export type NotifyType = 'booking_created' | 'booking_status' | 'invoice_uploaded' | 'message' | 'verification_status';

/** Fire-and-forget: sends the branded notification e-mail. Failures never block the UI. */
export function notify(type: NotifyType, id: string) {
	if (!supabase) return;
	supabase.functions.invoke('notify', { body: { type, id } }).then(({ error }) => {
		if (error) console.warn('E-Mail-Benachrichtigung fehlgeschlagen', error.message);
	});
}

/** Sends a notification and waits for the result. Returns an error message or null. */
export async function sendNotify(type: NotifyType, id: string): Promise<string | null> {
	if (!supabase) return 'Nicht verbunden.';
	const { data, error } = await supabase.functions.invoke('notify', { body: { type, id } });
	if (error) return functionError(error, 'E-Mail konnte nicht gesendet werden.');
	if (data?.skipped) return 'E-Mail-Benachrichtigungen sind unter „E-Mail-Branding“ deaktiviert.';
	return null;
}

/** Extracts the `error` field from an edge-function error response. */
export async function functionError(error: unknown, fallback: string): Promise<string> {
	const ctx = (error as { context?: Response } | null)?.context;
	if (ctx && typeof ctx.json === 'function') {
		try {
			const body = await ctx.json();
			if (body?.error) return String(body.error);
		} catch {
			/* ignore */
		}
	}
	return fallback;
}
