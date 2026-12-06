import { createClient } from 'npm:@supabase/supabase-js@2';
import nodemailer from 'npm:nodemailer@10.6.1';

// ---------- Mail helpers (central AuraWeb SMTP) ----------
const corsHeaders = {
	'Access-Control-Allow-Origin': '*',
	'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
	'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) =>
	new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
const esc = (s: unknown) =>
	String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

function pinEmail(pin: string, minutes: number) {
	const primary = '#0e3b43';
	const accent = '#e86a4f';
	return `<!doctype html><html lang="de"><body style="margin:0;background:#f1f5f5;font-family:Inter,Arial,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:32px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:14px;overflow:hidden">
<tr><td style="background:${primary};padding:22px 28px"><span style="font-size:20px;font-weight:700;color:#ffffff">DineStays</span></td></tr>
<tr><td style="padding:32px 28px">
<h1 style="margin:0 0 12px;font-size:22px;color:#0b1f24">Ihr Sicherheitscode</h1>
<p style="margin:0;font-size:15px;line-height:1.6;color:#33474b">Geben Sie diesen Code ein, um Ihre Anmeldung zu bestätigen. Er ist ${minutes} Minuten gültig.</p>
<div style="margin:24px 0;padding:18px;border-radius:10px;background:${accent}14;border:1px solid ${accent}55;text-align:center;font-size:32px;letter-spacing:10px;font-weight:700;color:${primary}">${esc(pin)}</div>
<p style="margin:0;font-size:13px;line-height:1.6;color:#5a6e72">Falls Sie sich nicht angemeldet haben, ändern Sie bitte umgehend Ihr Passwort.</p>
</td></tr>
<tr><td style="padding:18px 28px;background:#f8fafa;font-size:12px;color:#5a6e72">Plattform entwickelt von <a href="https://auraweb-solution.de" style="color:${primary}">AuraWeb Solution</a></td></tr>
</table></td></tr></table></body></html>`;
}

async function sendMail(to: string, subject: string, html: string) {
	const host = Deno.env.get('SMTP_HOST')?.trim();
	const user = Deno.env.get('SMTP_USER')?.trim();
	const pass = Deno.env.get('SMTP_PASSWORD')?.replace(/[\r\n]+$/g, '').trim();
	if (!host || !user || !pass) throw new Error('SMTP ist nicht konfiguriert');
	const port = Number(Deno.env.get('SMTP_PORT')?.trim() || '465');
	const from = Deno.env.get('SMTP_FROM_EMAIL')?.trim() || user;
	const transporter = nodemailer.createTransport({ host, port, secure: port === 465, auth: { user, pass }, connectionTimeout: 10_000, greetingTimeout: 10_000 });
	await transporter.sendMail({ from: `"DineStays" <${from}>`, to, subject, html });
}

// ---------- PIN logic ----------
const PIN_TTL_MIN = 10;
const MAX_ATTEMPTS = 5;

function decodeJwt(token: string): Record<string, unknown> {
	const part = token.split('.')[1] ?? '';
	const b64 = part.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(part.length / 4) * 4, '=');
	return JSON.parse(atob(b64));
}

async function sha256(text: string) {
	const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
	return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function randomPin() {
	const arr = new Uint32Array(1);
	crypto.getRandomValues(arr);
	return String(arr[0] % 1_000_000).padStart(6, '0');
}

Deno.serve(async (req) => {
	if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

	const auth = req.headers.get('Authorization') ?? '';
	const token = auth.replace(/^Bearer\s+/i, '');
	if (!token) return json({ error: 'Nicht angemeldet' }, 401);

	const url = Deno.env.get('SUPABASE_URL')!;
	const userClient = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: auth } } });
	const { data: userData, error: userErr } = await userClient.auth.getUser(token);
	const user = userData?.user;
	if (userErr || !user) return json({ error: 'Nicht angemeldet' }, 401);

	let sessionId = '';
	try {
		sessionId = String(decodeJwt(token).session_id ?? '');
	} catch {
		/* ignore */
	}
	if (!sessionId) return json({ error: 'Ungültige Sitzung' }, 400);

	// System tables login_pins / mfa_sessions have no client write policies
	const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

	let body: { action?: string; pin?: string; enable?: boolean } = {};
	try {
		body = await req.json();
	} catch {
		/* empty */
	}

	const isSessionVerified = async () => {
		const { data } = await admin.from('mfa_sessions').select('id').eq('user_id', user.id).eq('session_id', sessionId).maybeSingle();
		return !!data;
	};
	const isEnabled = async () => {
		const { data } = await admin.from('mfa_settings').select('enabled').eq('user_id', user.id).maybeSingle();
		return data?.enabled === true;
	};

	try {
		if (body.action === 'status') {
			const enabled = await isEnabled();
			return json({ enabled, verified: enabled ? await isSessionVerified() : true });
		}

		if (body.action === 'disable') {
			// Only a session that already passed the code check may switch 2FA off
			if ((await isEnabled()) && !(await isSessionVerified())) return json({ error: 'Bitte bestätigen Sie zuerst Ihre Anmeldung mit dem Code.' }, 403);
			await admin.from('mfa_settings').upsert({ user_id: user.id, enabled: false, updated_at: new Date().toISOString() });
			return json({ enabled: false });
		}

		if (body.action === 'send') {
			const { data: existing } = await admin.from('login_pins').select('created_at').eq('user_id', user.id).maybeSingle();
			if (existing && Date.now() - new Date(existing.created_at).getTime() < 60_000) {
				return json({ error: 'Bitte warten Sie eine Minute, bevor Sie einen neuen Code anfordern.' }, 429);
			}
			const pin = randomPin();
			const { error } = await admin.from('login_pins').upsert({
				user_id: user.id,
				pin_hash: await sha256(`${pin}:${user.id}`),
				expires_at: new Date(Date.now() + PIN_TTL_MIN * 60_000).toISOString(),
				attempts: 0,
				created_at: new Date().toISOString(),
			});
			if (error) return json({ error: 'Code konnte nicht erstellt werden.' }, 500);
			try {
				await sendMail(user.email!, `Ihr Anmeldecode: ${pin}`, pinEmail(pin, PIN_TTL_MIN));
			} catch (mailErr) {
				// Do not block a retry when delivery failed
				await admin.from('login_pins').delete().eq('user_id', user.id);
				const code = (mailErr as { code?: string })?.code ?? '';
				console.error('login-pin mail error', code, mailErr);
				const reason =
					code === 'EDNS' || code === 'ENOTFOUND'
						? 'Der Mailserver ist nicht erreichbar (Serveradresse unbekannt).'
						: code === 'EAUTH'
							? 'Die Anmeldung am Mailserver ist fehlgeschlagen.'
							: code === 'ETIMEDOUT' || code === 'ECONNECTION' || code === 'ESOCKET'
								? 'Keine Verbindung zum Mailserver (Port/Verschlüsselung prüfen).'
								: 'Der Mailserver hat den Versand abgelehnt.';
				return json({ error: `E-Mail konnte nicht gesendet werden. ${reason}` }, 502);
			}
			return json({ sent: true });
		}

		if (body.action === 'verify') {
			const pin = String(body.pin ?? '').replace(/\D/g, '');
			const { data: row } = await admin.from('login_pins').select('*').eq('user_id', user.id).maybeSingle();
			if (!row) return json({ error: 'Kein gültiger Code vorhanden. Bitte fordern Sie einen neuen an.' }, 400);
			if (new Date(row.expires_at).getTime() < Date.now()) {
				await admin.from('login_pins').delete().eq('user_id', user.id);
				return json({ error: 'Der Code ist abgelaufen. Bitte fordern Sie einen neuen an.' }, 400);
			}
			if (row.attempts >= MAX_ATTEMPTS) {
				await admin.from('login_pins').delete().eq('user_id', user.id);
				return json({ error: 'Zu viele Fehlversuche. Bitte fordern Sie einen neuen Code an.' }, 429);
			}
			if ((await sha256(`${pin}:${user.id}`)) !== row.pin_hash) {
				await admin.from('login_pins').update({ attempts: row.attempts + 1 }).eq('user_id', user.id);
				return json({ error: `Falscher Code. Noch ${MAX_ATTEMPTS - row.attempts - 1} Versuche.` }, 400);
			}
			await admin.from('login_pins').delete().eq('user_id', user.id);
			await admin.from('mfa_sessions').upsert({ user_id: user.id, session_id: sessionId }, { onConflict: 'user_id,session_id' });
			if (body.enable === true) {
				await admin.from('mfa_settings').upsert({ user_id: user.id, enabled: true, updated_at: new Date().toISOString() });
			}
			return json({ verified: true, enabled: body.enable === true ? true : undefined });
		}

		return json({ error: 'Unbekannte Aktion' }, 400);
	} catch (e) {
		console.error('login-pin error', e);
		return json({ error: 'E-Mail konnte nicht gesendet werden. Bitte versuchen Sie es später erneut.' }, 500);
	}
});
