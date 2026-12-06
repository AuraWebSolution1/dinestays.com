import { createClient } from 'npm:@supabase/supabase-js@2';
import nodemailer from 'npm:nodemailer@10.6.1';
import QRCode from 'npm:qrcode@1.5.4';

// ---------- Mail helpers (central AuraWeb SMTP, per-hotel branding) ----------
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

interface Branding {
	name: string;
	primary?: string | null;
	accent?: string | null;
	logoUrl?: string | null;
	footer?: string | null;
	contact?: Contact;
}

function renderEmail(opts: { branding: Branding; heading: string; intro: string; rows?: [string, string][]; cta?: { label: string; url: string }; extraHtml?: string }) {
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
${opts.extraHtml ?? ''}
${cta}
</td></tr>
<tr><td style="padding:18px 28px;background:#f8fafa;font-size:12px;color:#5a6e72;line-height:1.5;white-space:pre-line">${contactHtml(b.contact, primary)}${esc(b.footer || b.name)}
Plattform entwickelt von <a href="https://auraweb-solution.de" style="color:${primary}">AuraWeb Solution</a></td></tr>
</table></td></tr></table></body></html>`;
}

async function sendMail(opts: { to: string; subject: string; html: string; senderName?: string | null; replyTo?: string | null; fromEmail?: string | null; attachments?: { filename: string; content: Uint8Array; cid: string }[] }) {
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
		attachments: opts.attachments?.length ? opts.attachments : undefined,
	});
}

// ---------- Notification logic ----------
const STATUS_LABEL: Record<string, string> = { pending: 'Angefragt', confirmed: 'Bestätigt', cancelled: 'Storniert' };
const PAY_LABEL: Record<string, string> = {
	card: 'Kreditkarte',
	paypal: 'PayPal',
	klarna: 'Klarna',
	sepa: 'SEPA-Lastschrift',
	invoice: 'Rechnung',
	onsite: 'Zahlung vor Ort',
	online_card: 'Kreditkarte (online)',
	online_paypal: 'PayPal (online)',
	online_mollie: 'Mollie (online)',
};
const fmtDate = (s: string) => new Date(`${s}T00:00:00`).toLocaleDateString('de-DE');
const MEAL_LABEL: Record<string, string> = { breakfast: 'Frühstück', half_board: 'Halbpension', full_board: 'Vollpension' };

type Attachment = { filename: string; content: Uint8Array; cid: string };
interface CheckinBlock {
	rows: [string, string][];
	html: string;
	attachments: Attachment[];
}
const emptyBlock = (): CheckinBlock => ({ rows: [], html: '', attachments: [] });

/** WLAN hint plus check-in QR code (inline image) and PIN for confirmed bookings. */
async function checkinBlock(b: Record<string, unknown>, p: Record<string, unknown>, origin: string): Promise<CheckinBlock> {
	const block = emptyBlock();
	if (p.wifi_available) block.rows.push(['WLAN', (p.wifi_info as string) || 'Verfügbar']);
	if (!p.checkin_enabled) return block;
	const pin = String(b.checkin_pin ?? '');
	block.rows.push(['Check-in-PIN', pin]);
	if (!origin) return block;
	const url = `${origin}/checkin/${b.checkin_token}`;
	try {
		const png = await QRCode.toBuffer(url, { width: 240, margin: 1 });
		block.attachments.push({ filename: 'checkin-qr.png', content: new Uint8Array(png), cid: 'checkin-qr' });
		block.html = `<div style="margin-top:24px;padding:20px;border:1px solid #d8e2e3;border-radius:12px;text-align:center">
<p style="margin:0 0 12px;font-size:15px;font-weight:700;color:#0b1f24">Ihr Check-in-Code</p>
<img src="cid:checkin-qr" width="180" height="180" alt="QR-Code für den Check-in" style="display:block;margin:0 auto" />
<p style="margin:12px 0 0;font-size:14px;line-height:1.5;color:#33474b">Scannen Sie den QR-Code bei Anreise, um selbst ein- und auszuchecken.<br />Alternativ am Check-in-Terminal: PIN <strong style="letter-spacing:3px">${esc(pin)}</strong></p>
<p style="margin:12px 0 0"><a href="${esc(url)}" style="color:#0e3b43;font-weight:600">Online ein- und auschecken</a></p>
</div>`;
	} catch (e) {
		console.error('QR error', e);
	}
	return block;
}

const fmtEuro = (n: unknown) => (n === null || n === undefined ? '–' : Number(n).toLocaleString('de-DE', { style: 'currency', currency: 'EUR' }));

Deno.serve(async (req) => {
	if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
	const auth = req.headers.get('Authorization') ?? '';
	const token = auth.replace(/^Bearer\s+/i, '');
	if (!token) return json({ error: 'Nicht angemeldet' }, 401);

	// User-scoped client: RLS decides what the caller may read
	const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: auth } } });
	const { data: u } = await db.auth.getUser(token);
	const user = u?.user;
	if (!user) return json({ error: 'Nicht angemeldet' }, 401);

	let body: { type?: string; id?: string } = {};
	try {
		body = await req.json();
	} catch {
		/* empty */
	}
	if (!body.type || !body.id) return json({ error: 'Ungültige Anfrage' }, 400);

	const origin = req.headers.get('origin') ?? '';

	async function loadProperty(id: string) {
		const { data } = await db.from('properties').select('*').eq('id', id).maybeSingle();
		return data;
	}
	function brandingOf(p: Record<string, unknown>): Branding {
		const logoUrl = p.logo_path ? `${Deno.env.get('SUPABASE_URL')}/storage/v1/object/public/property-media/${p.logo_path}` : null;
		return { name: String(p.name), primary: p.brand_color as string, accent: p.accent_color as string, logoUrl, footer: (p.email_footer as string) || null, contact: contactOf(p) };
	}
	const sender = (p: Record<string, unknown>) => ({
		senderName: (p.email_sender_name as string) || (p.name as string),
		replyTo: (p.email_reply_to as string) || (p.email as string) || null,
		// Only operator-approved addresses (SPF/DKIM checked) are used as From.
		fromEmail: p.sender_verified === true && typeof p.sender_email === 'string' ? p.sender_email.replace(/["<>\r\n\s]/g, '') : null,
	});

	try {
		if (body.type === 'booking_created' || body.type === 'booking_status') {
			const { data: b } = await db.from('bookings').select('*').eq('id', body.id).maybeSingle();
			if (!b) return json({ error: 'Nicht gefunden' }, 404);
			const p = await loadProperty(b.property_id);
			if (!p) return json({ error: 'Nicht gefunden' }, 404);
			if (!p.email_notifications_enabled) return json({ skipped: true });
			const isOwner = p.owner_id === user.id;
			const isApt = p.business_type === 'apartment';
			const rows: [string, string][] = [
				[isApt ? 'Ferienwohnung' : 'Unterkunft', p.name],
				['Zeitraum', `${fmtDate(b.check_in)} – ${fmtDate(b.check_out)}`],
				['Gäste', `${b.guests} ${b.guests === 1 ? 'Erwachsener' : 'Erwachsene'}${b.children > 0 ? ` · ${b.children} ${b.children === 1 ? 'Kind' : 'Kinder'}` : ''}`],
			];
			if (b.room_name) rows.push([isApt ? 'Wohnung' : 'Zimmer', b.room_name]);
			if (b.rate_plan_name) rows.push(['Preisplan', b.rate_plan_name]);
			if (Array.isArray(b.extras) && b.extras.length) rows.push(['Extras', b.extras.map((x: { name?: string }) => x?.name).filter(Boolean).join(', ')]);
			if (b.meal_plan) rows.push(['Verpflegung', `${MEAL_LABEL[b.meal_plan] ?? b.meal_plan}${Number(b.meal_total) > 0 ? ` (${fmtEuro(b.meal_total)})` : ''}`]);
			if (b.payment_method) rows.push(['Zahlungsart', PAY_LABEL[b.payment_method] ?? b.payment_method]);
			rows.push(['Gesamtpreis', fmtEuro(b.total_price)], ['Status', STATUS_LABEL[b.status] ?? b.status]);
			const branding = brandingOf(p);

			if (body.type === 'booking_created') {
				if (Date.now() - new Date(b.created_at).getTime() > 10 * 60_000) return json({ skipped: true });
				if (!isOwner && b.guest_id !== user.id) return json({ error: 'Kein Zugriff' }, 403);
				const confirmed = b.status === 'confirmed';
				const ci = confirmed ? await checkinBlock(b, p, origin) : emptyBlock();
				await sendMail({
					to: b.guest_email,
					...sender(p),
					attachments: ci.attachments,
					subject: confirmed ? `Buchungsbestätigung – ${p.name}` : `Ihre Anfrage bei ${p.name}`,
					html: renderEmail({
						branding,
						heading: confirmed ? 'Ihre Buchung ist bestätigt' : 'Vielen Dank für Ihre Anfrage',
						intro: `Hallo ${b.guest_name},\n${confirmed ? 'wir freuen uns auf Ihren Besuch.' : 'wir haben Ihre Anfrage erhalten und melden uns in Kürze mit einer Bestätigung.'}`,
						rows: [...rows, ...ci.rows],
						extraHtml: ci.html,
						cta: origin ? { label: 'Buchung ansehen', url: `${origin}/gast` } : undefined,
					}),
				});
				if (!isOwner && p.email) {
					await sendMail({
						to: p.email,
						senderName: 'DineStays Buchungssystem',
						replyTo: b.guest_email,
						subject: `Neue Buchungsanfrage von ${b.guest_name}`,
						html: renderEmail({
							branding,
							heading: 'Neue Buchungsanfrage',
							intro: `${b.guest_name} (${b.guest_email}${b.guest_phone ? `, ${b.guest_phone}` : ''}) hat eine Anfrage gesendet.${b.notes ? `\n\nWünsche: ${b.notes}` : ''}`,
							rows,
							cta: origin ? { label: 'Im Unternehmensbereich öffnen', url: `${origin}/unternehmen` } : undefined,
						}),
					});
				}
				return json({ sent: true });
			}

			const guestCancel =
				!isOwner && b.guest_id === user.id && b.status === 'cancelled' && !!b.cancelled_at && Date.now() - new Date(b.cancelled_at).getTime() < 10 * 60_000;
			if (!isOwner && !guestCancel) return json({ error: 'Kein Zugriff' }, 403);
			const cancelled = b.status === 'cancelled';
			const ci = cancelled ? emptyBlock() : await checkinBlock(b, p, origin);
			const statusRows: [string, string][] = [...rows, ...ci.rows];
			if (cancelled && b.cancelled_at) statusRows.push(['Storniert am', new Date(b.cancelled_at).toLocaleDateString('de-DE')]);
			if (cancelled && b.cancellation_reason) statusRows.push(['Grund', b.cancellation_reason]);
			await sendMail({
				to: b.guest_email,
				...sender(p),
				attachments: ci.attachments,
				subject: cancelled ? `Stornierung Ihrer Buchung – ${p.name}` : `Buchungsbestätigung – ${p.name}`,
				html: renderEmail({
					branding,
					heading: cancelled ? 'Ihre Buchung wurde storniert' : 'Ihre Buchung ist bestätigt',
					intro: `Hallo ${b.guest_name},\n${guestCancel ? 'hiermit bestätigen wir Ihre Stornierung. Bei Fragen antworten Sie einfach auf diese E-Mail.' : cancelled ? 'Ihre Buchung wurde storniert. Bei Fragen antworten Sie einfach auf diese E-Mail.' : 'wir bestätigen Ihre Buchung und freuen uns auf Sie.'}`,
					rows: statusRows,
					extraHtml: ci.html,
					cta: origin ? { label: 'Zum Gastbereich', url: `${origin}/gast` } : undefined,
				}),
			});
			if (guestCancel && p.email) {
				await sendMail({
					to: p.email,
					senderName: 'DineStays Buchungssystem',
					replyTo: b.guest_email,
					subject: `Stornierung durch Gast: ${b.guest_name}`,
					html: renderEmail({
						branding,
						heading: 'Ein Gast hat storniert',
						intro: `${b.guest_name} (${b.guest_email}) hat die Buchung über das Buchungsportal storniert.`,
						rows: statusRows,
						cta: origin ? { label: 'Im Unternehmensbereich öffnen', url: `${origin}/unternehmen` } : undefined,
					}),
				});
			}
			return json({ sent: true });
		}

		if (body.type === 'verification_status') {
			// Only platform operators trigger approval mails
			const { data: isOp } = await db.rpc('is_operator');
			if (isOp !== true) return json({ error: 'Kein Zugriff' }, 403);
			const p = await loadProperty(body.id);
			if (!p) return json({ error: 'Nicht gefunden' }, 404);
			const status = p.verification_status as string;
			if (status !== 'approved' && status !== 'rejected') return json({ error: 'Für diesen Status wird keine E-Mail versendet.' }, 422);
			const { data: owner } = await db.from('profiles').select('email, full_name').eq('id', p.owner_id).maybeSingle();
			const recipients = Array.from(new Set([owner?.email, p.email].filter((x): x is string => !!x).map((x) => x.toLowerCase())));
			if (!recipients.length) return json({ error: 'Beim Hotel ist keine E-Mail-Adresse hinterlegt.' }, 422);
			const approved = status === 'approved';
			const site = p.business_type === 'apartment' ? 'Ferienwohnungsseite' : p.business_type === 'restaurant' ? 'Gasthausseite' : p.business_type === 'cafe' ? 'Café-Seite' : 'Hotelseite';
			const bookable = p.business_type === 'restaurant' || p.business_type === 'cafe' ? 'für Tischreservierungen freigeschaltet' : 'im Buchungsportal buchbar';
			const hello = owner?.full_name ? `Hallo ${owner.full_name},` : 'Guten Tag,';
			const rows: [string, string][] = [
				[p.business_type === 'apartment' ? 'Ferienwohnung' : p.business_type === 'restaurant' ? 'Gasthaus' : p.business_type === 'cafe' ? 'Café' : 'Unterkunft', p.name],
				['Status', approved ? 'Freigegeben' : 'Abgelehnt'],
			];
			if (approved && origin) rows.push(['Ihre Seite', `${origin}/hotel/${p.slug}`]);
			if (!approved && p.verification_note) rows.push(['Begründung', p.verification_note]);
			await sendMail({
				to: recipients.join(', '),
				senderName: 'DineStays',
				subject: approved ? `Ihre ${site} ist freigegeben – ${p.name}` : `Freigabe abgelehnt – ${p.name}`,
				html: renderEmail({
					branding: { name: 'DineStays' },
					heading: approved ? `Ihre ${site} ist jetzt online` : 'Ihre Freigabe wurde abgelehnt',
					intro: approved
						? `${hello}\nwir haben Ihre Steuerdaten geprüft und Ihre ${site} freigegeben. Sie ist ab sofort öffentlich erreichbar und ${bookable}.`
						: `${hello}\nleider konnten wir Ihre ${site} noch nicht freigeben. Bitte korrigieren Sie Ihre Angaben im Unternehmensbereich unter „Steuerdaten & Freigabe“ und reichen Sie die Seite erneut ein. Bis dahin ist Ihre Seite nicht öffentlich.`,
					rows,
					cta: origin
						? approved
							? { label: `${site} ansehen`, url: `${origin}/hotel/${p.slug}` }
							: { label: 'Angaben korrigieren', url: `${origin}/unternehmen` }
						: undefined,
				}),
			});
			return json({ sent: true });
		}

		if (body.type === 'invoice_uploaded') {
			const { data: inv } = await db.from('invoices').select('*').eq('id', body.id).maybeSingle();
			if (!inv) return json({ error: 'Nicht gefunden' }, 404);
			const p = await loadProperty(inv.property_id);
			if (!p || p.owner_id !== user.id) return json({ error: 'Kein Zugriff' }, 403);
			if (!p.email_notifications_enabled) return json({ skipped: true });
			const { data: b } = await db.from('bookings').select('*').eq('id', inv.booking_id).maybeSingle();
			if (!b) return json({ error: 'Nicht gefunden' }, 404);
			await sendMail({
				to: b.guest_email,
				...sender(p),
				subject: `Ihre Rechnung von ${p.name}`,
				html: renderEmail({
					branding: brandingOf(p),
					heading: 'Ihre Rechnung ist verfügbar',
					intro: `Hallo ${b.guest_name},\nIhre Rechnung steht in Ihrem Gastbereich zum Download bereit.`,
					rows: [
						['Aufenthalt', `${fmtDate(b.check_in)} – ${fmtDate(b.check_out)}`],
						['Betrag', fmtEuro(inv.amount)],
					],
					cta: origin ? { label: 'Rechnung abrufen', url: `${origin}/gast` } : undefined,
				}),
			});
			return json({ sent: true });
		}

		if (body.type === 'message') {
			const { data: m } = await db.from('messages').select('*').eq('id', body.id).maybeSingle();
			if (!m || m.sender_id !== user.id) return json({ error: 'Kein Zugriff' }, 403);
			if (Date.now() - new Date(m.created_at).getTime() > 10 * 60_000) return json({ skipped: true });
			const p = await loadProperty(m.property_id);
			if (!p || !p.email_notifications_enabled) return json({ skipped: true });
			const toGuest = m.sender_role === 'company';
			const to = toGuest ? m.guest_email : p.email;
			if (!to) return json({ skipped: true });
			await sendMail({
				to,
				...(toGuest ? sender(p) : { senderName: 'DineStays Nachrichten', replyTo: null }),
				subject: toGuest ? `Neue Nachricht von ${p.name}` : `Neue Gastnachricht${m.subject ? `: ${m.subject}` : ''}`,
				html: renderEmail({
					branding: brandingOf(p),
					heading: toGuest ? `${p.name} hat geantwortet` : `Nachricht von ${m.guest_name || 'einem Gast'}`,
					intro: m.body,
					cta: origin ? { label: 'Antworten', url: `${origin}/${toGuest ? 'gast' : 'unternehmen'}` } : undefined,
				}),
			});
			return json({ sent: true });
		}

		return json({ error: 'Unbekannter Typ' }, 400);
	} catch (e) {
		console.error('notify error', e);
		return json({ error: 'E-Mail konnte nicht gesendet werden.' }, 500);
	}
});
