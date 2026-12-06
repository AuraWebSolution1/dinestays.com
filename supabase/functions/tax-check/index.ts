import { createClient } from 'npm:@supabase/supabase-js@2';

// Checks the VAT ID of a property against the EU VIES register and stores the result.
// Callable by the property owner or a platform operator (access checked via RLS).
const corsHeaders = {
	'Access-Control-Allow-Origin': '*',
	'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
	'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) =>
	new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function vies(vat: string): Promise<{ valid: boolean | null; name: string | null }> {
	const country = vat.slice(0, 2) === 'GR' ? 'EL' : vat.slice(0, 2);
	const number = vat.slice(2);
	try {
		const res = await fetch(`https://ec.europa.eu/taxation_customs/vies/rest-api/ms/${country}/vat/${encodeURIComponent(number)}`, {
			headers: { Accept: 'application/json' },
			signal: AbortSignal.timeout(8000),
		});
		if (!res.ok) return { valid: null, name: null };
		const data = await res.json();
		const err = String(data.userError ?? '');
		if (err && err !== 'VALID' && err !== 'INVALID') return { valid: null, name: null };
		const name = typeof data.name === 'string' && data.name.trim() && data.name.trim() !== '---' ? data.name.trim().slice(0, 200) : null;
		return { valid: data.isValid === true, name };
	} catch {
		return { valid: null, name: null };
	}
}

Deno.serve(async (req) => {
	if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
	const auth = req.headers.get('Authorization');
	if (!auth) return json({ error: 'Nicht angemeldet' }, 401);

	let body: Record<string, unknown>;
	try {
		body = await req.json();
	} catch {
		return json({ error: 'Ungültige Anfrage' }, 400);
	}
	const propertyId = String(body.property_id ?? '');
	if (!UUID.test(propertyId)) return json({ error: 'Ungültige Anfrage' }, 400);

	const userClient = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
		global: { headers: { Authorization: auth } },
	});
	const { data: userData } = await userClient.auth.getUser();
	if (!userData?.user) return json({ error: 'Nicht angemeldet' }, 401);

	// RLS: only owner or operator can read the tax record
	const { data: tax, error } = await userClient.from('property_tax_details').select('vat_id').eq('property_id', propertyId).maybeSingle();
	if (error) return json({ error: 'Prüfung fehlgeschlagen' }, 500);
	if (!tax) return json({ error: 'Keine Steuerdaten gefunden' }, 404);
	if (!tax.vat_id) return json({ vies: null });

	const result = await vies(tax.vat_id);
	if (result.valid === null) return json({ vies: { available: false } });

	const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
	await admin
		.from('property_tax_details')
		.update({ vies_valid: result.valid, vies_name: result.name, vies_checked_at: new Date().toISOString() })
		.eq('property_id', propertyId)
		.eq('vat_id', tax.vat_id);

	return json({ vies: { available: true, valid: result.valid, name: result.name } });
});
