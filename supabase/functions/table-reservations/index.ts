import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2';
import nodemailer from 'npm:nodemailer@10.6.1';

// Tischreservierungen für Gasthäuser/Wirtschaften: freie Zeiten, automatische Bestätigung, Storno, Mails (zentraler SMTP)
const corsHeaders = {
	'Access-Control-Allow-Origin': '*',
	'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
	'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) =>
	new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
const esc = (s: unknown) =>
	String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const HEX = /^#[0-9a-fA-F]{6}$/;

interface Contact {
	address: string | null;
	phone: string | null;
	email: string | null;
	social: [string, string][];
}
const SOCIAL_LABELS: Record<string, string> = { facebook: 'Facebook', instagram: 'Instagram', tiktok: 'TikTok', youtube: 'YouTube', linkedin: 'LinkedIn', x: 'X', website: 'Website' };
function contactOf(p: Record<string, unknown>): Contact {
	const raw = p.social_links && typeof p.social_links === 'object' && !Array.isArray(p.social_links) ? (p.social_links as Record<string, unknown>) : {};
	const social = Object.entries(SOCIAL_LABELS).flatMap(([k, label]) => {
		const v = raw[k];
		return typeof v === 'string' && /^https:\/\/[^\s"<>]+$/.test(v) ? [[label, v] as [string, string]] : [];
	});
	const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : null);
	return { address: str(p.address), phone: str(p.phone), email: str(p.email), social };
}
/** Address, phone, e-mail and social links of the property for the mail footer. */
function contactHtml(c: Contact | undefined, color: string) {
	if (!c) return '';
	const parts: string[] = [];
	if (c.address) parts.push(esc(c.address));
	if (c.phone) parts.push(`Tel. <a href="tel:${esc(c.phone.replace(/[^\d+]/g, ''))}" style="color:${color}">${esc(c.phone)}</a>`);
	if (c.email) parts.push(`<a href="mailto:${esc(c.email)}" style="color:${color}">${esc(c.email)}</a>`);
	const social = c.social.map(([l, u]) => `<a href="${esc(u)}" style="color:${color};font-weight:600;text-decoration:none">${esc(l)}</a>`).join(' &middot; ');
	if (!parts.length && !social) return '';
	return `<div style="margin-bottom:12px;font-size:13px;color:#33474b;line-height:1.7;white-space:normal">${parts.join(' &middot; ')}${social ? `<br/>${social}` : ''}</div>`;
}
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^\d{2}:\d{2}$/;

interface Branding {
	name: string;
	primary?: string | null;
	accent?: string | null;
	logoUrl?: string | null;
	footer?: string | null;
	contact?: Contact;
}

function renderEmail(opts: { branding: Branding; heading: string; intro: string; rows?: [string, string][]; cta?: { label: string; url: string } }) {
	const b = opts.branding;
	const primary = b.primary && HEX.test(b.primary) ? b.primary : '#0e3b43';
	const accent = b.accent && HEX.test(b.accent) ? b.accent : '#e86a4f';
	const logo = b.logoUrl
		? `<img src="${esc(b.logoUrl)}" alt="${esc(b.name)}" style="max-height:44px;max-width:180px;display:block" />`
		: `<span style="font-size:20px;font-weight:700;color:#ffffff">${esc(b.name)}</span>`;
	const rows = (opts.rows ?? [])
		.map(
			([k, v]) =>
				`<tr><td style="padding:8px 0;color:#5a6e72;font-size:14px;width:40%">${esc(k)}</td><td style="padding:8px 0;color:#0b1f24;font-size:14px;font-weight:600">${esc(v)}</td></tr>`,
		)
		.join('');
	const cta = opts.cta
		? `<p style="margin:28px 0 0"><a href="${esc(opts.cta.url)}" style="display:inline-block;background:${accent};color:#ffffff;text-decoration:none;font-weight:600;padding:12px 22px;border-radius:8px">${esc(opts.cta.label)}</a></p>`
		: '';
	return `<!doctype html><html lang="de"><body style="margin:0;background:#f1f5f5;font-family:Inter,Arial,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:32px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:14px;overflow:hidden">
<tr><td style="background:${primary};padding:22px 28px">${logo}</td></tr>
<tr><td style="padding:32px 28px">
<h1 style="margin:0 0 12px;font-size:22px;color:#0b1f24">${esc(opts.heading)}</h1>
<p style="margin:0;font-size:15px;line-height:1.6;color:#33474b;white-space:pre-line">${esc(opts.intro)}</p>
${rows ? `<table role="presentation" width="100%" style="margin-top:20px;border-top:1px solid #d8e2e3">${rows}</table>` : ''}
${cta}
</td></tr>
<tr><td style="padding:18px 28px;background:#f8fafa;font-size:12px;color:#5a6e72;line-height:1.5;white-space:pre-line">${contactHtml(b.contact, primary)}${esc(b.footer || b.name)}
Plattform entwickelt von <a href="https://auraweb-solution.de" style="color:${primary}">AuraWeb Solution</a></td></tr>
</table></td></tr></table></body></html>`;
}

async function sendMail(opts: { to: string; subject: string; html: string; senderName?: string | null; replyTo?: string | null; fromEmail?: string | null }) {
	const host = Deno.env.get('SMTP_HOST')?.trim();
	const user = Deno.env.get('SMTP_USER')?.trim();
	const pass = Deno.env.get('SMTP_PASSWORD')?.replace(/[\r\n]+$/g, '').trim();
	if (!host || !user || !pass) throw new Error('SMTP ist nicht konfiguriert');
	const port = Number(Deno.env.get('SMTP_PORT')?.trim() || '465');
	const fromEmail = opts.fromEmail || Deno.env.get('SMTP_FROM_EMAIL')?.trim() || user;
	const name = (opts.senderName || 'DineStays').replace(/["<>\r\n]/g, '');
	const transporter = nodemailer.createTransport({ host, port, secure: port === 465, auth: { user, pass } });
	await transporter.sendMail({
		from: `"${name}" <${fromEmail}>`,
		to: opts.to,
		subject: opts.subject.replace(/[\r\n]/g, ' '),
		html: opts.html,
		replyTo: opts.replyTo || undefined,
	});
}

const toMin = (t: string) => {
	const [h, m] = t.slice(0, 5).split(':').map(Number);
	return h * 60 + m;
};
const toHHMM = (n: number) => `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`;
const fmtDate = (s: string) => new Date(`${s}T12:00:00Z`).toLocaleDateString('de-DE', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' });

/** Current date and minute of day in Europe/Berlin. */
function berlinNow() {
	const s = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date());
	const [date, time] = s.split(' ');
	return { date, minutes: toMin(time) };
}
const dayDiff = (a: string, b: string) => Math.round((Date.parse(`${a}T00:00:00Z`) - Date.parse(`${b}T00:00:00Z`)) / 86_400_000);

type Property = Record<string, unknown> & {
	id: string;
	name: string;
	opening_hours: Record<string, unknown>;
	reservation_seats: number;
	reservation_slot_minutes: number;
	reservation_duration_minutes: number;
	reservation_max_party: number;
	reservation_lead_minutes: number;
	reservation_days_ahead: number;
	reservation_closed_dates: string[];
};

function windowsFor(p: Property, date: string): [number, number][] {
	const dow = new Date(`${date}T12:00:00Z`).getUTCDay();
	const raw = p.opening_hours?.[String(dow)];
	if (!Array.isArray(raw)) return [];
	return raw
		.filter((w): w is [string, string] => Array.isArray(w) && TIME_RE.test(String(w[0])) && TIME_RE.test(String(w[1])))
		.map(([o, c]) => [toMin(o), toMin(c)] as [number, number])
		.filter(([o, c]) => c >= 60 && c > o);
}

async function computeSlots(admin: SupabaseClient, p: Property, date: string, party: number) {
	const now = berlinNow();
	const diff = dayDiff(date, now.date);
	if (diff < 0 || diff > p.reservation_days_ahead) return { closed: true, reason: 'range', slots: [] };
	const { data: res } = await admin
		.from('table_reservations')
		.select('start_time, party_size')
		.eq('property_id', p.id)
		.eq('reservation_date', date)
		.eq('status', 'confirmed');
	const booked = (res ?? []).map((r) => ({ start: toMin(String(r.start_time)), size: Number(r.party_size) }));
	return slotsFor(p, date, party, booked, now);
}

type SlotOut = { time: string; available: boolean; seats: number };

/** Pure slot computation for one day from already loaded confirmed reservations. `seats` = free seats at that time. */
function slotsFor(p: Property, date: string, party: number, booked: { start: number; size: number }[], now: { date: string; minutes: number }) {
	const diff = dayDiff(date, now.date);
	if (diff < 0 || diff > p.reservation_days_ahead) return { closed: true, reason: 'range', slots: [] as SlotOut[] };
	if ((p.reservation_closed_dates ?? []).includes(date)) return { closed: true, reason: 'closed_date', slots: [] as SlotOut[] };
	const windows = windowsFor(p, date);
	if (!windows.length) return { closed: true, reason: 'closed_day', slots: [] as SlotOut[] };
	const dur = p.reservation_duration_minutes;
	const step = p.reservation_slot_minutes;
	const slots: SlotOut[] = [];
	for (const [o, c] of windows) {
		for (let t = o; t <= c - 60; t += step) {
			const leadOk = diff * 1440 + t - now.minutes >= p.reservation_lead_minutes;
			const used = booked.filter((b) => b.start < t + dur && t < b.start + dur).reduce((s, b) => s + b.size, 0);
			const free = leadOk ? Math.max(0, p.reservation_seats - used) : 0;
			slots.push({ time: toHHMM(t), available: leadOk && party <= p.reservation_max_party && used + party <= p.reservation_seats, seats: free });
		}
	}
	return { closed: false, reason: null, slots };
}

async function flag(admin: SupabaseClient, f: { kind: string; ref_key: string; property_id?: string | null; guest_email?: string | null; severity: string; details: string }) {
	const { data: existing } = await admin.from('fraud_flags').select('id, hits').eq('kind', f.kind).eq('ref_key', f.ref_key).maybeSingle();
	if (existing) {
		await admin.from('fraud_flags').update({ details: f.details, severity: f.severity, hits: Number(existing.hits) + 1, last_seen_at: new Date().toISOString() }).eq('id', existing.id);
	} else {
		await admin.from('fraud_flags').insert(f);
	}
}

Deno.serve(async (req) => {
	if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
	const url = Deno.env.get('SUPABASE_URL')!;
	// Read-only aggregates (free seats) and system writes (fraud flags) need to see across guests
	const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
	const origin = req.headers.get('origin') ?? '';

	let body: Record<string, unknown>;
	try {
		body = await req.json();
	} catch {
		return json({ error: 'Ungültige Anfrage' }, 400);
	}
	const action = String(body.action ?? '');

	const loadProperty = async (id: unknown) => {
		if (typeof id !== 'string' || !/^[0-9a-f-]{36}$/i.test(id)) return null;
		const { data } = await admin.from('properties').select('*').eq('id', id).maybeSingle();
		return data as Property | null;
	};
	const brandingOf = (p: Property): Branding => ({
		name: p.name,
		primary: p.brand_color as string,
		accent: p.accent_color as string,
		logoUrl: p.logo_path ? `${url}/storage/v1/object/public/property-media/${p.logo_path}` : null,
		footer: (p.email_footer as string) || p.name,
		contact: contactOf(p as Record<string, unknown>),
	});
	const senderOf = (p: Property) => ({
		senderName: (p.email_sender_name as string) || p.name,
		replyTo: (p.email_reply_to as string) || (p.email as string) || null,
		fromEmail: p.sender_verified === true && typeof p.sender_email === 'string' ? p.sender_email.replace(/["<>\r\n\s]/g, '') : null,
	});

	// ---------- Freie Zeiten (auch ohne Anmeldung) ----------
	if (action === 'slots') {
		const date = String(body.date ?? '');
		const party = Math.floor(Number(body.party));
		if (!DATE_RE.test(date) || !Number.isFinite(party) || party < 1 || party > 100) return json({ error: 'Ungültige Angaben' }, 400);
		const p = await loadProperty(body.propertyId);
		if (!p || !['restaurant', 'cafe'].includes(p.business_type) || p.verification_status !== 'approved' || p.suspended || !p.reservation_enabled) {
			return json({ closed: true, reason: 'unavailable', slots: [] });
		}
		return json({ ...(await computeSlots(admin, p, date, party)), seats: p.reservation_seats });
	}

	// ---------- Kalender: freie Zeiten je Tag für einen Zeitraum (auch ohne Anmeldung) ----------
	if (action === 'days') {
		const from = String(body.from ?? '');
		const count = Math.floor(Number(body.count));
		const party = Math.floor(Number(body.party));
		if (!DATE_RE.test(from) || !Number.isFinite(count) || count < 1 || count > 62 || !Number.isFinite(party) || party < 1 || party > 100) {
			return json({ error: 'Ungültige Angaben' }, 400);
		}
		const p = await loadProperty(body.propertyId);
		if (!p || !['restaurant', 'cafe'].includes(p.business_type) || p.verification_status !== 'approved' || p.suspended || !p.reservation_enabled) {
			return json({ days: [] });
		}
		const dates = Array.from({ length: count }, (_, i) => new Date(Date.parse(`${from}T12:00:00Z`) + i * 86_400_000).toISOString().slice(0, 10));
		const { data: res } = await admin
			.from('table_reservations')
			.select('reservation_date, start_time, party_size')
			.eq('property_id', p.id)
			.eq('status', 'confirmed')
			.gte('reservation_date', dates[0])
			.lte('reservation_date', dates[dates.length - 1]);
		const byDate = new Map<string, { start: number; size: number }[]>();
		for (const r of res ?? []) {
			const d = String(r.reservation_date);
			if (!byDate.has(d)) byDate.set(d, []);
			byDate.get(d)!.push({ start: toMin(String(r.start_time)), size: Number(r.party_size) });
		}
		const now = berlinNow();
		const days = dates.map((date) => {
			const s = slotsFor(p, date, party, byDate.get(date) ?? [], now);
			return {
				date,
				closed: s.closed,
				reason: s.reason,
				free: s.slots.filter((x) => x.available).length,
				total: s.slots.length,
				seatsFree: s.slots.reduce((m, x) => Math.max(m, x.seats), 0),
				seats: p.reservation_seats,
			};
		});
		return json({ days });
	}

	// ---------- Ab hier nur für angemeldete Gäste ----------
	const auth = req.headers.get('Authorization') ?? '';
	const token = auth.replace(/^Bearer\s+/i, '');
	const db = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: auth } } });
	const { data: u } = await db.auth.getUser(token);
	const user = u?.user;
	if (!user) return json({ error: 'Bitte melden Sie sich an, um einen Tisch zu reservieren.' }, 401);
	const email = (user.email ?? '').toLowerCase();

	if (action === 'reserve') {
		// Bot-Schutz: verstecktes Feld muss leer sein, Formular nicht in unter 3 Sekunden ausgefüllt
		if (String(body.website ?? '').trim() !== '') return json({ error: 'Die Anfrage wurde abgelehnt.' }, 400);
		const startedAt = Number(body.startedAt);
		if (!Number.isFinite(startedAt) || Date.now() - startedAt < 3000) return json({ error: 'Bitte prüfen Sie Ihre Angaben und senden Sie erneut.' }, 400);

		const date = String(body.date ?? '');
		const time = String(body.time ?? '');
		const party = Math.floor(Number(body.party));
		const name = String(body.name ?? '').trim().slice(0, 120);
		const phone = String(body.phone ?? '').trim().slice(0, 40) || null;
		const note = String(body.note ?? '').trim().slice(0, 1000) || null;
		if (!DATE_RE.test(date) || !TIME_RE.test(time) || !Number.isFinite(party) || party < 1 || !name) return json({ error: 'Bitte füllen Sie alle Pflichtfelder aus.' }, 400);
		const p = await loadProperty(body.propertyId);
		if (!p) return json({ error: 'Betrieb nicht gefunden' }, 404);

		const { data: row, error } = await db
			.from('table_reservations')
			.insert({ property_id: p.id, guest_id: user.id, guest_name: name, guest_email: user.email, guest_phone: phone, reservation_date: date, start_time: time, party_size: party, note, status: 'confirmed', created_by: 'guest' })
			.select('*')
			.single();

		if (error || !row) {
			const { data: blocked } = await admin.from('blocked_guest_emails').select('email').eq('email', email).maybeSingle();
			if (blocked) {
				await flag(admin, { kind: 'blocked_attempt', ref_key: `${email}:${new Date().toISOString().slice(0, 10)}`, property_id: p.id, guest_email: email, severity: 'medium', details: `Gesperrte E-Mail versuchte eine Tischreservierung bei ${p.name}.` });
				return json({ error: 'Mit dieser E-Mail-Adresse sind derzeit keine Reservierungen möglich.' }, 403);
			}
			const { data: isGuest } = await db.rpc('has_role', { _role: 'guest' });
			if (!isGuest) return json({ error: 'Bitte melden Sie sich mit einem Gastkonto an.' }, 403);
			const hourAgo = new Date(Date.now() - 3_600_000).toISOString();
			const { count } = await admin.from('table_reservations').select('id', { count: 'exact', head: true }).eq('guest_id', user.id).gte('created_at', hourAgo);
			if ((count ?? 0) >= 4) return json({ error: 'Zu viele Reservierungen in kurzer Zeit. Bitte versuchen Sie es später erneut.' }, 429);
			return json({ error: 'Zu dieser Uhrzeit ist leider kein Tisch mehr frei. Bitte wählen Sie eine andere Uhrzeit.' }, 409);
		}

		// No-Show-Schutz: auffällige Gäste für den Betreiber markieren
		const { data: settings } = await admin.from('fraud_settings').select('no_shows').maybeSingle();
		const { count: noShows } = await admin.from('table_reservations').select('id', { count: 'exact', head: true }).ilike('guest_email', email).eq('status', 'no_show');
		if ((noShows ?? 0) >= Number(settings?.no_shows ?? 2)) {
			await flag(admin, { kind: 'no_show', ref_key: email, property_id: p.id, guest_email: email, severity: 'medium', details: `${noShows}× nicht erschienen – neue Reservierung bei ${p.name} am ${fmtDate(date)} um ${time} Uhr.` });
		}

		if (p.email_notifications_enabled !== false) {
			const rows: [string, string][] = [
				['Datum', fmtDate(date)],
				['Uhrzeit', `${time} Uhr`],
				['Personen', String(party)],
				['Name', name],
				...(phone ? ([['Telefon', phone]] as [string, string][]) : []),
				...(note ? ([['Hinweis', note]] as [string, string][]) : []),
			];
			const branding = brandingOf(p);
			try {
				await sendMail({
					...senderOf(p),
					to: user.email!,
					subject: `Ihre Tischreservierung bei ${p.name} ist bestätigt`,
					html: renderEmail({
						branding,
						heading: 'Ihr Tisch ist reserviert',
						intro: `Guten Tag ${name},\nvielen Dank für Ihre Reservierung. Wir freuen uns auf Ihren Besuch.${p.reservation_note ? `\n\n${p.reservation_note}` : ''}\n\nFalls Sie nicht kommen können, stornieren Sie bitte in Ihrem Gastbereich.`,
						rows,
						cta: origin ? { label: 'Reservierung verwalten', url: `${origin}/gast` } : undefined,
					}),
				});
				if (p.email) {
					await sendMail({
						to: String(p.email),
						subject: `Neue Tischreservierung: ${fmtDate(date)}, ${time} Uhr, ${party} Pers.`,
						replyTo: user.email,
						html: renderEmail({ branding, heading: 'Neue Tischreservierung', intro: 'Diese Reservierung wurde automatisch bestätigt.', rows: [...rows, ['E-Mail', user.email!]], cta: origin ? { label: 'Zu den Reservierungen', url: `${origin}/unternehmen` } : undefined }),
					});
				}
			} catch (e) {
				console.error('mail error', e);
			}
		}
		return json({ reservation: row });
	}

	if (action === 'cancel') {
		const id = String(body.id ?? '');
		const { data: row, error } = await db.from('table_reservations').update({ status: 'cancelled' }).eq('id', id).eq('guest_id', user.id).select('*').maybeSingle();
		if (error || !row) return json({ error: 'Die Reservierung kann nicht mehr storniert werden.' }, 400);
		const p = await loadProperty(row.property_id);
		const rows: [string, string][] = [['Datum', fmtDate(row.reservation_date)], ['Uhrzeit', `${String(row.start_time).slice(0, 5)} Uhr`], ['Personen', String(row.party_size)], ['Name', row.guest_name]];
		if (p && p.email_notifications_enabled !== false && user.email) {
			try {
				await sendMail({
					...senderOf(p),
					to: user.email,
					subject: `Stornierung Ihrer Tischreservierung bei ${p.name}`,
					html: renderEmail({
						branding: brandingOf(p),
						heading: 'Ihre Reservierung ist storniert',
						intro: `Guten Tag ${row.guest_name},\nhiermit bestätigen wir die Stornierung Ihrer Tischreservierung. Wir würden uns freuen, Sie ein anderes Mal begrüßen zu dürfen.`,
						rows,
						cta: origin ? { label: 'Neu reservieren', url: `${origin}/hotel/${p.slug}#reservieren` } : undefined,
					}),
				});
			} catch (e) {
				console.error('mail error', e);
			}
		}
		if (p && p.email && p.email_notifications_enabled !== false) {
			try {
				await sendMail({
					to: String(p.email),
					subject: `Reservierung storniert: ${fmtDate(row.reservation_date)}, ${String(row.start_time).slice(0, 5)} Uhr`,
					html: renderEmail({
						branding: brandingOf(p),
						heading: 'Reservierung storniert',
						intro: 'Der Gast hat seine Reservierung storniert. Der Tisch ist wieder frei.',
						rows,
					}),
				});
			} catch (e) {
				console.error('mail error', e);
			}
		}
		return json({ reservation: row });
	}

	// ---------- Gasthaus informiert den Gast (telefonische Reservierung eingetragen / vom Betrieb storniert) ----------
	if (action === 'company_notify') {
		const id = String(body.id ?? '');
		const { data: row } = await db.from('table_reservations').select('*').eq('id', id).maybeSingle();
		if (!row) return json({ error: 'Nicht gefunden' }, 404);
		const p = await loadProperty(row.property_id);
		if (!p || p.owner_id !== user.id) return json({ error: 'Kein Zugriff' }, 403);
		const to = String(row.guest_email ?? '');
		if (p.email_notifications_enabled === false || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) return json({ skipped: true });
		const rows: [string, string][] = [['Datum', fmtDate(row.reservation_date)], ['Uhrzeit', `${String(row.start_time).slice(0, 5)} Uhr`], ['Personen', String(row.party_size)], ['Name', row.guest_name]];
		const branding = brandingOf(p);
		try {
			if (row.status === 'cancelled') {
				await sendMail({
					...senderOf(p),
					to,
					subject: `Ihre Tischreservierung bei ${p.name} wurde storniert`,
					html: renderEmail({
						branding,
						heading: 'Ihre Reservierung wurde storniert',
						intro: `Guten Tag ${row.guest_name},\nleider müssen wir Ihre Tischreservierung stornieren. Bei Fragen antworten Sie einfach auf diese E-Mail.`,
						rows,
						cta: origin ? { label: 'Neuen Termin wählen', url: `${origin}/hotel/${p.slug}#reservieren` } : undefined,
					}),
				});
			} else if (row.status === 'confirmed' && row.created_by === 'company' && Date.now() - new Date(row.created_at).getTime() < 10 * 60_000) {
				await sendMail({
					...senderOf(p),
					to,
					subject: `Ihre Tischreservierung bei ${p.name} ist bestätigt`,
					html: renderEmail({
						branding,
						heading: 'Ihr Tisch ist reserviert',
						intro: `Guten Tag ${row.guest_name},\nwir bestätigen Ihre Reservierung und freuen uns auf Ihren Besuch.${p.reservation_note ? `\n\n${p.reservation_note}` : ''}\n\nFalls Sie nicht kommen können, geben Sie uns bitte kurz Bescheid – antworten Sie einfach auf diese E-Mail.`,
						rows,
					}),
				});
			} else {
				return json({ skipped: true });
			}
		} catch (e) {
			console.error('mail error', e);
			return json({ error: 'E-Mail konnte nicht gesendet werden.' }, 500);
		}
		return json({ sent: true });
	}

	return json({ error: 'Unbekannte Aktion' }, 400);
});
