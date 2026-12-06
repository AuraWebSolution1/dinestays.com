import { createClient } from 'npm:@supabase/supabase-js@2';

// Lock / unlock a company account. Only platform operators may call this.
// Locking: login blocked (auth ban) + all hotel pages of the company taken offline.
const corsHeaders = {
	'Access-Control-Allow-Origin': '*',
	'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
	'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) =>
	new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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

	// User-scoped client: all table writes run under the operator's RLS and are logged by the audit triggers.
	const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: auth } } });
	const { data: userData } = await db.auth.getUser();
	const user = userData?.user;
	if (!user) return json({ error: 'Nicht angemeldet' }, 401);
	const { data: op } = await db.from('platform_operators').select('user_id').eq('user_id', user.id).maybeSingle();
	if (!op) return json({ error: 'Nur für Plattformbetreiber' }, 403);

	const action = String(body.action ?? '');
	const target = String(body.user_id ?? '');
	if (!UUID.test(target) || (action !== 'lock' && action !== 'unlock')) return json({ error: 'Ungültige Anfrage' }, 400);
	if (target === user.id) return json({ error: 'Sie können Ihr eigenes Konto nicht sperren.' }, 400);

	const { data: role } = await db.from('user_roles').select('role').eq('user_id', target).maybeSingle();
	if (role?.role !== 'company') return json({ error: 'Nur Unternehmenskonten können gesperrt werden.' }, 400);

	// Ban/unban requires admin rights; used only for this single, operator-checked call.
	const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
	const { data: targetOp } = await admin.from('platform_operators').select('user_id').eq('user_id', target).maybeSingle();
	if (targetOp) return json({ error: 'Betreiberkonten können nicht gesperrt werden.' }, 400);

	if (action === 'lock') {
		const reason = String(body.reason ?? '').trim().slice(0, 1000) || null;
		const { error: banErr } = await admin.auth.admin.updateUserById(target, { ban_duration: '876000h' });
		if (banErr) return json({ error: 'Das Konto konnte nicht gesperrt werden.' }, 500);
		await admin.auth.admin.signOut(target, 'global').catch(() => null);
		const { error: sErr } = await db.from('company_suspensions').upsert({ user_id: target, reason, created_by: user.id });
		const { error: pErr } = await db.from('properties').update({ suspended: true }).eq('owner_id', target);
		if (sErr || pErr) return json({ error: 'Login gesperrt, aber Hotelseiten konnten nicht vollständig offline genommen werden.' }, 500);
		return json({ locked: true });
	}

	const { error: unbanErr } = await admin.auth.admin.updateUserById(target, { ban_duration: 'none' });
	if (unbanErr) return json({ error: 'Das Konto konnte nicht entsperrt werden.' }, 500);
	const { error: dErr } = await db.from('company_suspensions').delete().eq('user_id', target);
	const { error: pErr } = await db.from('properties').update({ suspended: false }).eq('owner_id', target);
	if (dErr || pErr) return json({ error: 'Login entsperrt, aber Hotelseiten konnten nicht vollständig freigeschaltet werden.' }, 500);
	return json({ locked: false });
});
