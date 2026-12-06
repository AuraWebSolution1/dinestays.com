import { createClient } from 'npm:@supabase/supabase-js@2';

// Role management for the platform operator: account type (guest/company), staff role (support/accounting) and operator rights.
// Only platform operators may call this. Writes use the service role after the operator check; every change is logged.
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

	const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: auth } } });
	const { data: userData } = await db.auth.getUser();
	const user = userData?.user;
	if (!user) return json({ error: 'Nicht angemeldet' }, 401);
	const { data: op } = await db.from('platform_operators').select('user_id').eq('user_id', user.id).maybeSingle();
	if (!op) return json({ error: 'Nur für Plattformbetreiber' }, 403);

	const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
	const action = String(body.action ?? '');

	try {
		if (action === 'list') {
			const q = String(body.query ?? '').trim().toLowerCase().slice(0, 100).replace(/[%_\\,()]/g, '');
			let pq = admin.from('profiles').select('id, email, full_name, created_at').order('created_at', { ascending: false }).limit(50);
			if (q) pq = pq.or(`email.ilike.%${q}%,full_name.ilike.%${q}%`);
			const { data: profiles, error } = await pq;
			if (error) return json({ error: 'Nutzer konnten nicht geladen werden.' }, 500);
			const ids = (profiles ?? []).map((p) => p.id);
			const [r, s, o] = ids.length
				? await Promise.all([
						admin.from('user_roles').select('user_id, role').in('user_id', ids),
						admin.from('staff_roles').select('user_id, role').in('user_id', ids),
						admin.from('platform_operators').select('user_id').in('user_id', ids),
					])
				: [{ data: [] }, { data: [] }, { data: [] }];
			const roleOf = new Map((r.data ?? []).map((x) => [x.user_id, x.role]));
			const staffOf = new Map((s.data ?? []).map((x) => [x.user_id, x.role]));
			const ops = new Set((o.data ?? []).map((x) => x.user_id));
			const users = (profiles ?? []).map((p) => ({
				...p,
				role: roleOf.get(p.id) ?? null,
				staff_role: staffOf.get(p.id) ?? null,
				operator: ops.has(p.id),
			}));
			return json({ users });
		}

		if (action === 'set') {
			const target = String(body.user_id ?? '');
			const field = String(body.field ?? '');
			const value = body.value;
			if (!UUID.test(target)) return json({ error: 'Ungültige Anfrage' }, 400);
			const { data: prof } = await admin.from('profiles').select('email').eq('id', target).maybeSingle();
			if (!prof) return json({ error: 'Nutzer nicht gefunden.' }, 404);

			if (field === 'role') {
				if (value !== 'guest' && value !== 'company') return json({ error: 'Ungültige Rolle' }, 400);
				const { error } = await admin.from('user_roles').upsert({ user_id: target, role: value }, { onConflict: 'user_id' });
				if (error) return json({ error: 'Kontotyp konnte nicht gespeichert werden.' }, 500);
			} else if (field === 'staff') {
				if (value === 'none') {
					const { error } = await admin.from('staff_roles').delete().eq('user_id', target);
					if (error) return json({ error: 'Mitarbeiter-Rolle konnte nicht entfernt werden.' }, 500);
				} else if (value === 'support' || value === 'accounting') {
					const { error } = await admin.from('staff_roles').upsert({ user_id: target, role: value, granted_by: user.id }, { onConflict: 'user_id' });
					if (error) return json({ error: 'Mitarbeiter-Rolle konnte nicht gespeichert werden.' }, 500);
				} else return json({ error: 'Ungültige Rolle' }, 400);
			} else if (field === 'operator') {
				if (typeof value !== 'boolean') return json({ error: 'Ungültige Anfrage' }, 400);
				if (value) {
					const { error } = await admin.from('platform_operators').upsert({ user_id: target }, { onConflict: 'user_id' });
					if (error) return json({ error: 'Betreiber-Rechte konnten nicht vergeben werden.' }, 500);
				} else {
					if (target === user.id) return json({ error: 'Sie können sich die Betreiber-Rechte nicht selbst entziehen.' }, 400);
					const { count } = await admin.from('platform_operators').select('user_id', { count: 'exact', head: true });
					if ((count ?? 0) <= 1) return json({ error: 'Es muss mindestens ein Betreiber bestehen bleiben.' }, 400);
					const { error } = await admin.from('platform_operators').delete().eq('user_id', target);
					if (error) return json({ error: 'Betreiber-Rechte konnten nicht entzogen werden.' }, 500);
				}
			} else return json({ error: 'Ungültige Anfrage' }, 400);

			await db.from('audit_logs').insert({
				actor_id: user.id,
				actor_email: user.email ?? null,
				action: 'role_change',
				entity: 'user_roles',
				entity_id: target,
				details: { field, value, target_email: prof.email },
			});
			return json({ ok: true });
		}

		return json({ error: 'Unbekannte Aktion' }, 400);
	} catch {
		return json({ error: 'Interner Fehler' }, 500);
	}
});
