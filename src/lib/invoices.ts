import { supabase } from '@/integrations/supabase/client';

export async function openInvoice(path: string): Promise<string | null> {
	if (!supabase) return 'Die Datenbank ist nicht verbunden.';
	const { data, error } = await supabase.storage.from('invoices').createSignedUrl(path, 120);
	if (error || !data) return error?.message ?? 'Datei konnte nicht geöffnet werden.';
	window.open(data.signedUrl, '_blank', 'noopener');
	return null;
}
