import { supabase } from '@/integrations/supabase/client';

const BUCKET = 'property-media';
const ALLOWED = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_BYTES = 5 * 1024 * 1024;

export function mediaUrl(path: string | null | undefined): string | null {
	if (!path || !supabase) return null;
	return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}

export async function uploadMedia(propertyId: string, file: File): Promise<{ path?: string; error?: string }> {
	if (!supabase) return { error: 'Nicht verbunden.' };
	if (!ALLOWED.includes(file.type)) return { error: 'Bitte laden Sie ein JPG-, PNG- oder WebP-Bild hoch.' };
	if (file.size > MAX_BYTES) return { error: 'Das Bild ist größer als 5 MB.' };
	const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
	const path = `${propertyId}/${crypto.randomUUID()}.${ext}`;
	const { error } = await supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type });
	if (error) return { error: uploadError(error.message) };
	return { path };
}

const DOC_TYPES = [...ALLOWED, 'application/pdf'];

/** Uploads a PDF or image document (e.g. menu) into the property's media folder. */
export async function uploadDocument(propertyId: string, file: File): Promise<{ path?: string; error?: string }> {
	if (!supabase) return { error: 'Nicht verbunden.' };
	if (!DOC_TYPES.includes(file.type)) return { error: 'Bitte laden Sie eine PDF-, JPG-, PNG- oder WebP-Datei hoch.' };
	if (file.size > 10 * 1024 * 1024) return { error: 'Die Datei ist größer als 10 MB.' };
	const ext = file.type === 'application/pdf' ? 'pdf' : file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
	const path = `${propertyId}/${crypto.randomUUID()}.${ext}`;
	const { error } = await supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type });
	if (error) return { error: uploadError(error.message) };
	return { path };
}

function uploadError(msg: string) {
	return /row-level security|unauthorized|jwt/i.test(msg) ? 'Keine Berechtigung zum Hochladen. Bitte melden Sie sich ab und erneut an.' : msg;
}

export async function removeMedia(path: string | null | undefined) {
	if (!path || !supabase) return;
	await supabase.storage.from(BUCKET).remove([path]);
}
