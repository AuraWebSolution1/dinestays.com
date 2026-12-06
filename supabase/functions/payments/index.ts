import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2';
import Stripe from 'npm:stripe@17.4.0';
import nodemailer from 'npm:nodemailer@10.6.1';
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'npm:pdf-lib@1.17.1';

// ================= Mail (central AuraWeb SMTP, per-hotel branding) =================
const escHtml = (s: unknown) =>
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
	if (c.address) parts.push(escHtml(c.address));
	if (c.phone) parts.push(`Tel. <a href="tel:${escHtml(c.phone.replace(/[^\d+]/g, ''))}" style="color:${color}">${escHtml(c.phone)}</a>`);
	if (c.email) parts.push(`<a href="mailto:${escHtml(c.email)}" style="color:${color}">${escHtml(c.email)}</a>`);
	const social = c.social.map(([l, u]) => `<a href="${escHtml(u)}" style="color:${color};font-weight:600;text-decoration:none">${escHtml(l)}</a>`).join(' &middot; ');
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
interface MailAttachment {
	filename: string;
	content: Uint8Array;
	cid?: string;
	contentType?: string;
}

function brandingOf(p: Record<string, unknown>): Branding {
	const logoUrl = p.logo_path ? `${Deno.env.get('SUPABASE_URL')}/storage/v1/object/public/property-media/${p.logo_path}` : null;
	return { name: String(p.name), primary: p.brand_color as string, accent: p.accent_color as string, logoUrl, footer: (p.email_footer as string) || null, contact: contactOf(p) };
}

function senderOf(p: Record<string, unknown>) {
	return {
		senderName: (p.email_sender_name as string) || (p.name as string),
		replyTo: (p.email_reply_to as string) || (p.email as string) || null,
		fromEmail: p.sender_verified === true && typeof p.sender_email === 'string' ? p.sender_email.replace(/["<>\r\n\s]/g, '') : null,
	};
}

function renderEmail(opts: { branding: Branding; heading: string; intro: string; rows?: [string, string][]; cta?: { label: string; url: string } }) {
	const b = opts.branding;
	const primary = b.primary && HEX.test(b.primary) ? b.primary : '#0e3b43';
	const accent = b.accent && HEX.test(b.accent) ? b.accent : '#e86a4f';
	const logo = b.logoUrl
		? `<img src="${escHtml(b.logoUrl)}" alt="${escHtml(b.name)}" style="max-height:44px;max-width:180px;display:block" />`
		: `<span style="font-size:20px;font-weight:700;color:#ffffff">${escHtml(b.name)}</span>`;
	const rows = (opts.rows ?? [])
		.map(
			([k, v]) =>
				`<tr><td style="padding:8px 0;color:#5a6e72;font-size:14px;width:40%">${escHtml(k)}</td><td style="padding:8px 0;color:#0b1f24;font-size:14px;font-weight:600">${escHtml(v)}</td></tr>`,
		)
		.join('');
	const cta = opts.cta
		? `<p style="margin:28px 0 0"><a href="${escHtml(opts.cta.url)}" style="display:inline-block;background:${accent};color:#ffffff;text-decoration:none;font-weight:600;padding:12px 22px;border-radius:8px">${escHtml(opts.cta.label)}</a></p>`
		: '';
	return `<!doctype html><html lang="de"><body style="margin:0;background:#f1f5f5;font-family:Inter,Arial,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:32px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:14px;overflow:hidden">
<tr><td style="background:${primary};padding:22px 28px">${logo}</td></tr>
<tr><td style="padding:32px 28px">
<h1 style="margin:0 0 12px;font-size:22px;color:#0b1f24">${escHtml(opts.heading)}</h1>
<p style="margin:0;font-size:15px;line-height:1.6;color:#33474b;white-space:pre-line">${escHtml(opts.intro)}</p>
${rows ? `<table role="presentation" width="100%" style="margin-top:20px;border-top:1px solid #d8e2e3">${rows}</table>` : ''}
${cta}
</td></tr>
<tr><td style="padding:18px 28px;background:#f8fafa;font-size:12px;color:#5a6e72;line-height:1.5;white-space:pre-line">${contactHtml(b.contact, primary)}${escHtml(b.footer || b.name)}
Plattform entwickelt von <a href="https://auraweb-solution.de" style="color:${primary}">AuraWeb Solution</a></td></tr>
</table></td></tr></table></body></html>`;
}

async function sendMail(opts: { to: string; subject: string; html: string; senderName?: string | null; replyTo?: string | null; fromEmail?: string | null; attachments?: MailAttachment[] }) {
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

// ================= PDF (invoice, withdrawal notice, hotel policy) =================
const A4: [number, number] = [595.28, 841.89];
const MARGIN = 56;
const INK = rgb(0.04, 0.12, 0.14);
const MUTED = rgb(0.35, 0.43, 0.45);

/** Helvetica only knows WinAnsi – drop characters it cannot draw. */
function safe(s: unknown): string {
	return String(s ?? '')
		.replace(/\r/g, '')
		.replace(/\t/g, '  ')
		.replace(/[^\n\x20-\x7E\xA0-\xFF€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ]/g, '');
}

class Writer {
	page!: PDFPage;
	y = 0;
	constructor(
		private doc: PDFDocument,
		private font: PDFFont,
		private bold: PDFFont,
	) {
		this.addPage();
	}
	addPage() {
		this.page = this.doc.addPage(A4);
		this.y = A4[1] - MARGIN;
	}
	ensure(h: number) {
		if (this.y - h < MARGIN) this.addPage();
	}
	get width() {
		return A4[0] - MARGIN * 2;
	}
	wrap(text: string, size: number, bold = false, width = this.width): string[] {
		const f = bold ? this.bold : this.font;
		const lines: string[] = [];
		for (const para of safe(text).split('\n')) {
			if (!para.trim()) {
				lines.push('');
				continue;
			}
			let line = '';
			for (const word of para.split(/\s+/)) {
				const next = line ? `${line} ${word}` : word;
				if (f.widthOfTextAtSize(next, size) > width && line) {
					lines.push(line);
					line = word;
				} else line = next;
			}
			lines.push(line);
		}
		return lines;
	}
	text(text: string, opts: { size?: number; bold?: boolean; muted?: boolean; gap?: number } = {}) {
		const size = opts.size ?? 10;
		const lh = size * 1.45;
		for (const line of this.wrap(text, size, opts.bold)) {
			this.ensure(lh);
			if (line) this.page.drawText(line, { x: MARGIN, y: this.y - size, size, font: opts.bold ? this.bold : this.font, color: opts.muted ? MUTED : INK });
			this.y -= lh;
		}
		this.y -= opts.gap ?? 4;
	}
	row(left: string, right: string, opts: { bold?: boolean; size?: number } = {}) {
		const size = opts.size ?? 10;
		const f = opts.bold ? this.bold : this.font;
		const r = safe(right);
		const rw = f.widthOfTextAtSize(r, size);
		const lines = this.wrap(left, size, opts.bold, this.width - rw - 24);
		const lh = size * 1.45;
		this.ensure(lh * lines.length + 6);
		lines.forEach((line, i) => {
			this.page.drawText(line, { x: MARGIN, y: this.y - size - i * lh, size, font: f, color: INK });
		});
		this.page.drawText(r, { x: A4[0] - MARGIN - rw, y: this.y - size, size, font: f, color: INK });
		this.y -= lh * lines.length + 4;
	}
	rule() {
		this.ensure(10);
		this.page.drawLine({ start: { x: MARGIN, y: this.y - 2 }, end: { x: A4[0] - MARGIN, y: this.y - 2 }, thickness: 0.6, color: rgb(0.82, 0.87, 0.88) });
		this.y -= 10;
	}
	space(h = 10) {
		this.y -= h;
	}
}

async function createPdf() {
	const doc = await PDFDocument.create();
	const font = await doc.embedFont(StandardFonts.Helvetica);
	const bold = await doc.embedFont(StandardFonts.HelveticaBold);
	return { doc, w: new Writer(doc, font, bold) };
}

async function textPdf(opts: { issuer: string[]; title: string; sections: { heading?: string; text: string }[]; footer?: string }): Promise<Uint8Array> {
	const { doc, w } = await createPdf();
	doc.setTitle(safe(opts.title));
	w.text(opts.issuer.filter(Boolean).join('\n'), { size: 9, muted: true, gap: 18 });
	w.text(opts.title, { size: 18, bold: true, gap: 12 });
	for (const s of opts.sections) {
		if (!s.text.trim()) continue;
		if (s.heading) w.text(s.heading, { size: 12, bold: true, gap: 4 });
		w.text(s.text, { size: 10, gap: 12 });
	}
	if (opts.footer) {
		w.rule();
		w.text(opts.footer, { size: 8, muted: true });
	}
	return await doc.save();
}

interface InvoiceData {
	issuer: string[];
	taxLines: string[];
	number: string;
	date: string;
	customer: string[];
	stay: string;
	lines: { label: string; amount: string }[];
	total: string;
	paid: string;
	paidVia: string;
	open?: string;
	vatNotes: string[];
	footer: string;
}

async function invoicePdf(d: InvoiceData): Promise<Uint8Array> {
	const { doc, w } = await createPdf();
	doc.setTitle(safe(`Rechnung ${d.number}`));
	w.text(d.issuer.filter(Boolean).join('\n'), { size: 9, muted: true, gap: 4 });
	if (d.taxLines.length) w.text(d.taxLines.join('\n'), { size: 9, muted: true, gap: 18 });
	w.text('Rechnung an', { size: 9, bold: true, gap: 2 });
	w.text(d.customer.filter(Boolean).join('\n'), { size: 10, gap: 18 });
	w.text(`Rechnung ${d.number}`, { size: 18, bold: true, gap: 4 });
	w.text(`Rechnungsdatum: ${d.date}\nLeistungszeitraum: ${d.stay}`, { size: 10, muted: true, gap: 14 });
	w.row('Leistung', 'Betrag', { bold: true });
	w.rule();
	for (const l of d.lines) w.row(l.label, l.amount);
	w.rule();
	w.row('Gesamtbetrag', d.total, { bold: true, size: 11 });
	w.row(`Bezahlt (${d.paidVia})`, d.paid);
	if (d.open) w.row('Restbetrag (zahlbar vor Ort)', d.open, { bold: true });
	w.space(8);
	for (const n of d.vatNotes) w.text(n, { size: 9, muted: true, gap: 2 });
	w.space(16);
	w.rule();
	w.text(d.footer, { size: 8, muted: true });
	return await doc.save();
}

// Online payments with automatic split (path A): money goes to the hotel's own
// Stripe / PayPal / Mollie account, AuraWeb receives the platform commission (default 10 %).
// Actions: status | connect | refresh | mollie_callback | checkout | confirm
const corsHeaders = {
	'Access-Control-Allow-Origin': '*',
	'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
	'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) =>
	new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PROVIDERS = ['stripe', 'paypal', 'mollie'] as const;
type Provider = (typeof PROVIDERS)[number];
const METHOD_OF: Record<Provider, string> = { stripe: 'online_card', paypal: 'online_paypal', mollie: 'online_mollie' };
const PROVIDER_LABEL: Record<Provider, string> = { stripe: 'Kreditkarte (Stripe)', paypal: 'PayPal', mollie: 'Mollie' };

const round2 = (n: number) => Math.round(n * 100) / 100;
const cents = (n: number) => Math.round(n * 100);
const eur = (n: unknown) => Number(n ?? 0).toLocaleString('de-DE', { style: 'currency', currency: 'EUR' });
const fmtDate = (s: string) => new Date(`${s}T00:00:00`).toLocaleDateString('de-DE');
const env = (k: string) => Deno.env.get(k)?.trim() || '';

class HttpError extends Error {
	constructor(
		public status: number,
		message: string,
	) {
		super(message);
	}
}

function validUrl(u: unknown): string {
	try {
		const url = new URL(String(u));
		if (url.protocol !== 'https:' && url.protocol !== 'http:') throw new Error();
		return `${url.origin}${url.pathname}`.replace(/\/$/, '');
	} catch {
		throw new HttpError(400, 'Ungültige Rücksprungadresse');
	}
}

// ---------- Provider configuration ----------
const configured = (): Record<Provider, boolean> => ({
	stripe: !!env('STRIPE_SECRET_KEY'),
	paypal: !!(env('PAYPAL_CLIENT_ID') && env('PAYPAL_CLIENT_SECRET') && env('PAYPAL_PARTNER_ID')),
	mollie: !!(env('MOLLIE_API_KEY') && env('MOLLIE_CLIENT_ID') && env('MOLLIE_CLIENT_SECRET')),
});

const stripeClient = () => new Stripe(env('STRIPE_SECRET_KEY'), { httpClient: Stripe.createFetchHttpClient() });

const ppBase = () => (env('PAYPAL_ENV') === 'sandbox' ? 'https://api-m.sandbox.paypal.com' : 'https://api-m.paypal.com');
async function ppToken() {
	const res = await fetch(`${ppBase()}/v1/oauth2/token`, {
		method: 'POST',
		headers: { Authorization: `Basic ${btoa(`${env('PAYPAL_CLIENT_ID')}:${env('PAYPAL_CLIENT_SECRET')}`)}`, 'Content-Type': 'application/x-www-form-urlencoded' },
		body: 'grant_type=client_credentials',
	});
	if (!res.ok) throw new HttpError(502, 'PayPal ist nicht erreichbar.');
	return ((await res.json()) as { access_token: string }).access_token;
}
// deno-lint-ignore no-explicit-any
async function pp(path: string, method = 'GET', body?: unknown): Promise<any> {
	const headers: Record<string, string> = { Authorization: `Bearer ${await ppToken()}`, 'Content-Type': 'application/json' };
	if (env('PAYPAL_BN_CODE')) headers['PayPal-Partner-Attribution-Id'] = env('PAYPAL_BN_CODE');
	const res = await fetch(`${ppBase()}${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
	const data = await res.json().catch(() => ({}));
	if (!res.ok) {
		console.error('PayPal', path, res.status, JSON.stringify(data));
		throw new HttpError(502, 'PayPal hat die Anfrage abgelehnt.');
	}
	return data;
}

// deno-lint-ignore no-explicit-any
async function mollie(path: string, method = 'GET', body?: unknown, token = env('MOLLIE_API_KEY')): Promise<any> {
	const res = await fetch(`https://api.mollie.com/v2${path}`, {
		method,
		headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
		body: body ? JSON.stringify(body) : undefined,
	});
	const data = await res.json().catch(() => ({}));
	if (!res.ok) {
		console.error('Mollie', path, res.status, JSON.stringify(data));
		throw new HttpError(502, 'Mollie hat die Anfrage abgelehnt.');
	}
	return data;
}

// ---------- Server-side price check (never trust the client total) ----------
// deno-lint-ignore no-explicit-any
type Row = Record<string, any>;
function recompute(b: Row, p: Row, rooms: Row[], plans: Row[], offers: Row[]) {
	const nights = Math.round((new Date(`${b.check_out}T00:00:00Z`).getTime() - new Date(`${b.check_in}T00:00:00Z`).getTime()) / 86_400_000);
	const adults = Number(b.guests) || 1;
	const children = p.children_allowed ? Number(b.children) || 0 : 0;
	const room = rooms.find((r) => r.id === b.room_id) ?? null;
	const plan = plans.find((x) => x.id === b.rate_plan_id) ?? null;
	const nightly = Math.max(0, Number(room ? room.base_price : p.price_per_night) + Number(plan?.price_adjustment ?? 0));
	const roomTotal = nights * nightly;
	const extras = (Array.isArray(b.extras) ? b.extras : [])
		.map((x: Row) => offers.find((o) => o.id === x?.id))
		.filter(Boolean)
		.map((o: Row) => {
			const price = Number(o.price);
			const total = o.price_unit === 'per_night' ? price * Math.max(nights, 1) : o.price_unit === 'per_person' ? price * Math.max(adults + children, 1) : price;
			return { name: String(o.name), total };
		});
	const extrasTotal = extras.reduce((s: number, x: { total: number }) => s + x.total, 0);
	const field: Record<string, string> = { breakfast: 'meal_breakfast_price', half_board: 'meal_half_board_price', full_board: 'meal_full_board_price' };
	const mealPrice = b.meal_plan && p[field[b.meal_plan]] !== null && p[field[b.meal_plan]] !== undefined ? Number(p[field[b.meal_plan]]) : null;
	const mealSum = mealPrice !== null && nights > 0 ? round2(nights * (adults * mealPrice + (children * mealPrice * Number(p.meal_child_percent ?? 100)) / 100)) : 0;
	const subtotal = round2(roomTotal + extrasTotal + mealSum);
	const loyaltyPercent = Math.max(0, Math.min(50, Number(b.loyalty_percent) || 0));
	const loyaltyDiscount = round2((subtotal * loyaltyPercent) / 100);
	const total = round2(subtotal - loyaltyDiscount);
	// Discount reduces each part proportionally (for the VAT split)
	const roomNet = round2(roomTotal * (1 - loyaltyPercent / 100));
	return { nights, nightly, roomTotal, roomNet, room, plan, extras, mealSum, subtotal, loyaltyPercent, loyaltyDiscount, total };
}

const MEAL_LABEL: Record<string, string> = { breakfast: 'Frühstück', half_board: 'Halbpension', full_board: 'Vollpension' };

// ---------- Finalize a paid booking: status, invoice, documents, e-mails ----------
async function finalize(admin: SupabaseClient, payment: Row, origin: string) {
	const { data: claimed } = await admin
		.from('payments')
		.update({ status: 'paid', paid_at: new Date().toISOString() })
		.eq('id', payment.id)
		.eq('status', 'open')
		.select('id');
	if (!claimed?.length) return; // already processed

	const { data: prev } = await admin.from('bookings').select('status').eq('id', payment.booking_id).single();
	const { data: b } = await admin
		.from('bookings')
		.update({ payment_status: 'paid', amount_paid: payment.amount, status: prev?.status === 'cancelled' ? 'cancelled' : 'confirmed' })
		.eq('id', payment.booking_id)
		.select('*')
		.single();
	if (!b) return;
	const [{ data: p }, { data: tax }, rooms, plans, offers] = await Promise.all([
		admin.from('properties').select('*').eq('id', b.property_id).single(),
		admin.from('property_tax_details').select('*').eq('property_id', b.property_id).maybeSingle(),
		admin.from('rooms').select('*').eq('property_id', b.property_id),
		admin.from('rate_plans').select('*').eq('property_id', b.property_id),
		admin.from('offers').select('*').eq('property_id', b.property_id),
	]);
	if (!p) return;
	const q = recompute(b, p, rooms.data ?? [], plans.data ?? [], offers.data ?? []);
	const today = new Date().toLocaleDateString('de-DE');
	const stay = `${fmtDate(b.check_in)} – ${fmtDate(b.check_out)}`;
	const legalName = tax?.legal_name || p.name;
	const issuer = [legalName, legalName !== p.name ? p.name : '', p.address ?? '', [p.phone, p.email].filter(Boolean).join(' · ')];
	const taxLines = [tax?.vat_id ? `USt-IdNr.: ${tax.vat_id}` : '', tax?.tax_number ? `Steuernummer: ${tax.tax_number}` : ''].filter(Boolean);
	const customer = [
		b.customer_type === 'business' ? b.company_name : '',
		b.guest_name,
		b.billing_street,
		[b.billing_zip, b.billing_city].filter(Boolean).join(' '),
		b.billing_country,
		b.customer_type === 'business' && b.company_vat_id ? `USt-IdNr.: ${b.company_vat_id}` : '',
	];
	const lines = [
		{ label: `${b.room_name || 'Unterkunft'}${b.rate_plan_name ? ` (${b.rate_plan_name})` : ''} – ${q.nights} ${q.nights === 1 ? 'Nacht' : 'Nächte'} à ${eur(q.nightly)}`, amount: eur(q.roomTotal) },
		...(q.mealSum > 0 ? [{ label: `Verpflegung: ${MEAL_LABEL[b.meal_plan] ?? b.meal_plan}`, amount: eur(q.mealSum) }] : []),
		...q.extras.map((x: { name: string; total: number }) => ({ label: `Extra: ${x.name}`, amount: eur(x.total) })),
		...(q.loyaltyDiscount > 0
			? [{ label: `Stammgast-Rabatt ${q.loyaltyPercent.toLocaleString('de-DE')} %${b.loyalty_member_number ? ` (Kundenkarte ${b.loyalty_member_number})` : ''}`, amount: `−${eur(q.loyaltyDiscount)}` }]
			: []),
	];
	const total = Number(b.total_price);
	const paid = Number(payment.amount);
	const open = round2(total - paid);
	const otherGross = round2(total - q.roomNet);
	const vatNotes = tax?.small_business
		? ['Gemäß § 19 UStG wird keine Umsatzsteuer berechnet (Kleinunternehmerregelung).']
		: [
				'Alle Beträge inkl. gesetzlicher Umsatzsteuer.',
				`Enthaltene USt. 7 % (Beherbergung, ${eur(q.roomNet)}): ${eur(q.roomNet - q.roomNet / 1.07)}`,
				...(otherGross > 0 ? [`Enthaltene USt. 19 % (Verpflegung/Extras, ${eur(otherGross)}): ${eur(otherGross - otherGross / 1.19)}`] : []),
			];
	const footer = `${legalName}${p.address ? ` · ${p.address}` : ''}\nRechnungssteller ist die oben genannte Unterkunft. Zahlungsabwicklung über ${PROVIDER_LABEL[payment.provider as Provider]}.`;
	const number = b.invoice_number ?? `RE-${b.id.slice(0, 8)}`;

	const invoice = await invoicePdf({
		issuer,
		taxLines,
		number,
		date: today,
		customer,
		stay,
		lines,
		total: eur(total),
		paid: eur(paid),
		paidVia: PROVIDER_LABEL[payment.provider as Provider],
		open: open > 0.009 ? eur(open) : undefined,
		vatNotes,
		footer,
	});
	const isApt = p.business_type === 'apartment';
	const policyTitle = isApt ? 'Mietbedingungen' : 'Hotelrichtlinie';
	const withdrawal = await textPdf({
		issuer,
		title: 'Widerrufsbelehrung',
		sections: [
			{
				text:
					p.legal_withdrawal?.trim() ||
					`Hinweis zum Widerrufsrecht\n\nBei Verträgen über die ${isApt ? 'Vermietung von Ferienwohnungen' : 'Beherbergung'} zu einem bestimmten Termin oder Zeitraum besteht nach § 312g Abs. 2 Nr. 9 BGB kein gesetzliches Widerrufsrecht. Eine Stornierung ist nach den Storno- und Zahlungsbedingungen ${isApt ? 'der Ferienwohnung' : 'der Unterkunft'} möglich (siehe ${policyTitle}).`,
			},
		],
		footer: `Buchung vom ${new Date(b.created_at).toLocaleDateString('de-DE')} · Aufenthalt ${stay} · ${legalName}`,
	});
	const policy = await textPdf({
		issuer,
		title: policyTitle,
		sections: [
			{ heading: 'An- und Abreise', text: `Check-in ab ${p.check_in_time ?? '15:00'} Uhr, Check-out bis ${p.check_out_time ?? '11:00'} Uhr.` },
			{ heading: 'Storno-, Zahlungs- und Reisebedingungen', text: p.legal_travel_policy ?? '' },
			{ heading: 'Hausordnung', text: p.house_rules ?? '' },
			{ heading: 'Allgemeine Geschäftsbedingungen', text: p.legal_terms ?? '' },
		],
		footer: `${legalName} · Stand ${today}`,
	});

	// Keep the invoice in the guest portal
	const path = `${b.property_id}/${b.id}/Rechnung-${number}.pdf`;
	const up = await admin.storage.from('invoices').upload(path, invoice, { contentType: 'application/pdf', upsert: true });
	if (!up.error) await admin.from('invoices').insert({ booking_id: b.id, property_id: b.property_id, file_path: path, file_name: `Rechnung-${number}.pdf`, amount: paid });

	const pdf = (filename: string, content: Uint8Array): MailAttachment => ({ filename, content, contentType: 'application/pdf' });
	const rows: [string, string][] = [
		[isApt ? 'Ferienwohnung' : 'Unterkunft', p.name],
		['Zeitraum', stay],
		['Gäste', `${b.guests} Erwachsene${b.children > 0 ? ` · ${b.children} Kinder` : ''}`],
		...(b.room_name ? ([[isApt ? 'Wohnung' : 'Zimmer', b.room_name]] as [string, string][]) : []),
		['Rechnungsnummer', number],
		['Gesamtpreis', eur(total)],
		['Bezahlt', `${eur(paid)} (${PROVIDER_LABEL[payment.provider as Provider]})`],
		...(open > 0.009 ? ([['Restbetrag vor Ort', eur(open)]] as [string, string][]) : []),
		...(p.checkin_enabled ? ([['Check-in-PIN', String(b.checkin_pin)]] as [string, string][]) : []),
	];
	const branding = brandingOf(p);
	try {
		await sendMail({
			to: b.guest_email,
			...senderOf(p),
			subject: `Buchungsbestätigung und Rechnung ${number} – ${p.name}`,
			attachments: [pdf(`Rechnung-${number}.pdf`, invoice), pdf('Widerrufsbelehrung.pdf', withdrawal), pdf(`${policyTitle}.pdf`, policy)],
			html: renderEmail({
				branding,
				heading: 'Ihre Buchung ist bezahlt und bestätigt',
				intro: `Hallo ${b.guest_name},\nvielen Dank für Ihre Zahlung. Im Anhang finden Sie Ihre Rechnung, die Widerrufsbelehrung und ${isApt ? 'die Mietbedingungen' : 'die Hotelrichtlinie'} als PDF.`,
				rows,
				cta: origin ? { label: 'Buchung ansehen', url: `${origin}/gast` } : undefined,
			}),
		});
		if (p.email) {
			await sendMail({
				to: p.email,
				senderName: 'DineStays Buchungssystem',
				replyTo: b.guest_email,
				subject: `Neue bezahlte Buchung von ${b.guest_name}`,
				attachments: [pdf(`Rechnung-${number}.pdf`, invoice)],
				html: renderEmail({
					branding,
					heading: 'Neue bezahlte Buchung',
					intro: `${b.guest_name} (${b.guest_email}) hat online gebucht und bezahlt. Die Buchung wurde automatisch bestätigt.${b.customer_type === 'business' ? `\nFirmenbuchung: ${b.company_name}` : ''}`,
					rows: [...rows, ['Plattform-Provision', eur(payment.platform_fee)]],
					cta: origin ? { label: 'Im Unternehmensbereich öffnen', url: `${origin}/unternehmen` } : undefined,
				}),
			});
		}
	} catch (e) {
		console.error('mail', e);
	}
}

/** Asks the provider whether the payment is complete. */
async function checkPayment(admin: SupabaseClient, payment: Row, origin: string): Promise<'paid' | 'open' | 'failed'> {
	if (payment.status === 'paid') return 'paid';
	if (payment.status !== 'open' || !payment.provider_ref) return 'failed';
	let state: 'paid' | 'open' | 'failed' = 'open';
	if (payment.provider === 'stripe') {
		const s = await stripeClient().checkout.sessions.retrieve(payment.provider_ref);
		state = s.payment_status === 'paid' ? 'paid' : s.status === 'expired' ? 'failed' : 'open';
	} else if (payment.provider === 'paypal') {
		let order = await pp(`/v2/checkout/orders/${payment.provider_ref}`);
		if (order.status === 'APPROVED') order = await pp(`/v2/checkout/orders/${payment.provider_ref}/capture`, 'POST', {});
		state = order.status === 'COMPLETED' ? 'paid' : order.status === 'VOIDED' ? 'failed' : 'open';
	} else if (payment.provider === 'mollie') {
		const m = await mollie(`/payments/${payment.provider_ref}`);
		state = m.status === 'paid' ? 'paid' : ['failed', 'canceled', 'expired'].includes(m.status) ? 'failed' : 'open';
	}
	if (state === 'paid') await finalize(admin, payment, origin);
	if (state === 'failed') {
		await admin.from('payments').update({ status: 'failed' }).eq('id', payment.id).eq('status', 'open');
		await admin.from('bookings').update({ payment_status: 'failed' }).eq('id', payment.booking_id).neq('payment_status', 'paid');
	}
	return state;
}

async function setReady(admin: SupabaseClient, propertyId: string, patch: Row) {
	const { data: acc } = await admin.from('payment_accounts').upsert({ property_id: propertyId, ...patch }, { onConflict: 'property_id' }).select('*').single();
	const providers = PROVIDERS.filter((x) => acc?.[`${x}_ready`]);
	await admin.from('properties').update({ online_providers: providers }).eq('id', propertyId);
	return acc;
}

const publicAccount = (a: Row | null) =>
	a
		? { commission_percent: a.commission_percent, stripe: { connected: !!a.stripe_account_id, ready: a.stripe_ready }, paypal: { connected: !!a.paypal_merchant_id, ready: a.paypal_ready }, mollie: { connected: !!a.mollie_organization_id, ready: a.mollie_ready } }
		: { commission_percent: 10, stripe: { connected: false, ready: false }, paypal: { connected: false, ready: false }, mollie: { connected: false, ready: false } };

Deno.serve(async (req) => {
	if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
	const auth = req.headers.get('Authorization') ?? '';
	const token = auth.replace(/^Bearer\s+/i, '');
	if (!token) return json({ error: 'Nicht angemeldet' }, 401);
	const url = Deno.env.get('SUPABASE_URL')!;
	const db = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: auth } } });
	const { data: u } = await db.auth.getUser(token);
	const user = u?.user;
	if (!user) return json({ error: 'Nicht angemeldet' }, 401);
	// System writes (payment accounts, payment status) bypass client policies on purpose
	const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
	const origin = req.headers.get('origin') ?? '';

	let body: Row = {};
	try {
		body = await req.json();
	} catch {
		return json({ error: 'Ungültige Anfrage' }, 400);
	}
	const action = String(body.action ?? '');

	async function ownProperty(id: unknown) {
		if (!UUID.test(String(id))) throw new HttpError(400, 'Ungültige Anfrage');
		const { data: p } = await db.from('properties').select('*').eq('id', String(id)).maybeSingle();
		if (!p || p.owner_id !== user!.id) throw new HttpError(403, 'Keine Berechtigung');
		const { data: acc } = await admin.from('payment_accounts').select('*').eq('property_id', p.id).maybeSingle();
		return { p, acc };
	}
	const providerOf = (v: unknown): Provider => {
		if (!PROVIDERS.includes(v as Provider)) throw new HttpError(400, 'Unbekannter Zahlungsanbieter');
		return v as Provider;
	};

	try {
		if (action === 'status') {
			const { acc } = await ownProperty(body.property_id);
			return json({ account: publicAccount(acc), configured: configured() });
		}

		if (action === 'connect') {
			const { p, acc } = await ownProperty(body.property_id);
			const provider = providerOf(body.provider);
			if (!configured()[provider]) throw new HttpError(503, 'Dieser Zahlungsanbieter wird von DineStays gerade eingerichtet. Bitte später erneut versuchen.');
			const ret = validUrl(body.return_url);
			if (provider === 'stripe') {
				const stripe = stripeClient();
				let account = acc?.stripe_account_id as string | undefined;
				if (!account) {
					const a = await stripe.accounts.create({
						type: 'express',
						country: 'DE',
						email: p.email ?? user.email,
						business_profile: { name: p.name },
						capabilities: { card_payments: { requested: true }, transfers: { requested: true } },
						metadata: { property_id: p.id },
					});
					account = a.id;
					await setReady(admin, p.id, { stripe_account_id: account, stripe_ready: false });
				}
				const link = await stripe.accountLinks.create({
					account,
					refresh_url: `${ret}?zahlung_verbunden=stripe`,
					return_url: `${ret}?zahlung_verbunden=stripe`,
					type: 'account_onboarding',
				});
				return json({ url: link.url });
			}
			if (provider === 'paypal') {
				const ref = await pp('/v2/customer/partner-referrals', 'POST', {
					tracking_id: p.id,
					email: p.email ?? user.email,
					partner_config_override: { return_url: `${ret}?zahlung_verbunden=paypal` },
					operations: [
						{
							operation: 'API_INTEGRATION',
							api_integration_preference: {
								rest_api_integration: { integration_method: 'PAYPAL', integration_type: 'THIRD_PARTY', third_party_details: { features: ['PAYMENT', 'REFUND', 'PARTNER_FEE'] } },
							},
						},
					],
					products: ['EXPRESS_CHECKOUT'],
					legal_consents: [{ type: 'SHARE_DATA_CONSENT', granted: true }],
				});
				const link = (ref.links as { rel: string; href: string }[] | undefined)?.find((l) => l.rel === 'action_url');
				if (!link) throw new HttpError(502, 'PayPal hat keinen Anmeldelink geliefert.');
				return json({ url: link.href });
			}
			const redirect = env('MOLLIE_REDIRECT_URI') || ret;
			const q = new URLSearchParams({
				client_id: env('MOLLIE_CLIENT_ID'),
				redirect_uri: redirect,
				state: `mollie:${p.id}`,
				scope: 'organizations.read onboarding.read',
				response_type: 'code',
				approval_prompt: 'auto',
			});
			return json({ url: `https://my.mollie.com/oauth2/authorize?${q}` });
		}

		if (action === 'mollie_callback') {
			const { p } = await ownProperty(body.property_id);
			const code = String(body.code ?? '');
			if (!code || code.length > 200) throw new HttpError(400, 'Ungültiger Code');
			const redirect = env('MOLLIE_REDIRECT_URI') || validUrl(body.return_url);
			const res = await fetch('https://api.mollie.com/oauth2/tokens', {
				method: 'POST',
				headers: { Authorization: `Basic ${btoa(`${env('MOLLIE_CLIENT_ID')}:${env('MOLLIE_CLIENT_SECRET')}`)}`, 'Content-Type': 'application/x-www-form-urlencoded' },
				body: new URLSearchParams({ grant_type: 'authorization_code', code, redirect_uri: redirect }),
			});
			if (!res.ok) throw new HttpError(502, 'Mollie-Verbindung fehlgeschlagen. Bitte erneut verbinden.');
			const tok = ((await res.json()) as { access_token: string }).access_token;
			const org = await mollie('/organizations/me', 'GET', undefined, tok);
			const onboarding = await mollie('/onboarding/me', 'GET', undefined, tok).catch(() => ({ canReceivePayments: false }));
			// The merchant token is not stored – payments run with the platform key and routing.
			const acc = await setReady(admin, p.id, { mollie_organization_id: org.id, mollie_ready: !!onboarding.canReceivePayments });
			return json({ account: publicAccount(acc), configured: configured() });
		}

		if (action === 'refresh') {
			const { p, acc } = await ownProperty(body.property_id);
			const patch: Row = {};
			const cfg = configured();
			if (cfg.stripe && acc?.stripe_account_id) {
				const a = await stripeClient().accounts.retrieve(acc.stripe_account_id);
				patch.stripe_ready = !!a.charges_enabled;
			}
			if (cfg.paypal) {
				const partner = env('PAYPAL_PARTNER_ID');
				let merchant = acc?.paypal_merchant_id as string | undefined;
				if (!merchant) {
					const found = await pp(`/v1/customer/partners/${partner}/merchant-integrations?tracking_id=${p.id}`).catch(() => null);
					merchant = found?.merchant_id;
				}
				if (merchant) {
					const info = await pp(`/v1/customer/partners/${partner}/merchant-integrations/${merchant}`);
					patch.paypal_merchant_id = merchant;
					patch.paypal_ready = !!info.payments_receivable && !!info.primary_email_confirmed;
				}
			}
			const next = Object.keys(patch).length ? await setReady(admin, p.id, patch) : acc;
			return json({ account: publicAccount(next), configured: cfg });
		}

		if (action === 'checkout') {
			if (!UUID.test(String(body.booking_id))) throw new HttpError(400, 'Ungültige Anfrage');
			const provider = providerOf(body.provider);
			const ret = validUrl(body.return_url);
			const { data: b } = await db.from('bookings').select('*').eq('id', String(body.booking_id)).maybeSingle();
			if (!b || b.guest_id !== user.id) throw new HttpError(403, 'Keine Berechtigung');
			if (b.status === 'cancelled') throw new HttpError(400, 'Die Buchung ist storniert.');
			if (b.payment_status === 'paid') return json({ paid: true });
			const [{ data: p }, { data: acc }, rooms, plans, offers] = await Promise.all([
				admin.from('properties').select('*').eq('id', b.property_id).single(),
				admin.from('payment_accounts').select('*').eq('property_id', b.property_id).maybeSingle(),
				admin.from('rooms').select('*').eq('property_id', b.property_id),
				admin.from('rate_plans').select('*').eq('property_id', b.property_id),
				admin.from('offers').select('*').eq('property_id', b.property_id),
			]);
			if (!p || p.verification_status !== 'approved' || p.suspended) throw new HttpError(400, 'Diese Unterkunft nimmt derzeit keine Online-Zahlungen an.');
			if (!acc?.[`${provider}_ready`] || !configured()[provider]) throw new HttpError(400, 'Diese Zahlungsart ist für die Unterkunft nicht verfügbar.');
			const q = recompute(b, p, rooms.data ?? [], plans.data ?? [], offers.data ?? []);
			if (Math.abs(q.total - Number(b.total_price)) > 0.01) throw new HttpError(400, 'Der Preis hat sich geändert. Bitte starten Sie die Buchung neu.');
			const amount = Number(p.deposit_percent) > 0 ? round2((q.total * Number(p.deposit_percent)) / 100) : q.total;
			if (amount < 1) throw new HttpError(400, 'Der Betrag ist zu niedrig für eine Online-Zahlung.');
			const fee = round2((amount * Number(acc.commission_percent ?? 10)) / 100);
			const description = `${p.name}: ${fmtDate(b.check_in)} – ${fmtDate(b.check_out)}`.slice(0, 120);

			await admin.from('payments').update({ status: 'cancelled' }).eq('booking_id', b.id).eq('status', 'open');
			const { data: pay, error: payErr } = await admin
				.from('payments')
				.insert({ booking_id: b.id, property_id: p.id, provider, amount, platform_fee: fee })
				.select('*')
				.single();
			if (payErr || !pay) throw new HttpError(500, 'Zahlung konnte nicht angelegt werden.');
			const success = `${ret}?zahlung=${b.id}`;
			const cancel = `${ret}?zahlung_abbruch=${b.id}`;
			let ref = '';
			let redirect = '';

			if (provider === 'stripe') {
				const session = await stripeClient().checkout.sessions.create({
					mode: 'payment',
					customer_email: b.guest_email,
					line_items: [{ quantity: 1, price_data: { currency: 'eur', unit_amount: cents(amount), product_data: { name: description } } }],
					payment_intent_data: { application_fee_amount: cents(fee), transfer_data: { destination: acc.stripe_account_id }, metadata: { booking_id: b.id } },
					metadata: { booking_id: b.id, payment_id: pay.id },
					success_url: success,
					cancel_url: cancel,
				});
				ref = session.id;
				redirect = session.url ?? '';
			} else if (provider === 'paypal') {
				const order = await pp('/v2/checkout/orders', 'POST', {
					intent: 'CAPTURE',
					purchase_units: [
						{
							reference_id: b.id,
							custom_id: b.id,
							description,
							amount: { currency_code: 'EUR', value: amount.toFixed(2) },
							payee: { merchant_id: acc.paypal_merchant_id },
							payment_instruction: { disbursement_mode: 'INSTANT', platform_fees: [{ amount: { currency_code: 'EUR', value: fee.toFixed(2) } }] },
						},
					],
					payment_source: {
						paypal: { experience_context: { brand_name: String(p.name).slice(0, 120), user_action: 'PAY_NOW', shipping_preference: 'NO_SHIPPING', return_url: success, cancel_url: cancel } },
					},
				});
				ref = order.id;
				redirect = (order.links as { rel: string; href: string }[]).find((l) => l.rel === 'payer-action' || l.rel === 'approve')?.href ?? '';
			} else {
				const m = await mollie('/payments', 'POST', {
					amount: { currency: 'EUR', value: amount.toFixed(2) },
					description,
					redirectUrl: success,
					cancelUrl: cancel,
					metadata: { booking_id: b.id, payment_id: pay.id },
					routing: [{ amount: { currency: 'EUR', value: round2(amount - fee).toFixed(2) }, destination: { type: 'organization', organizationId: acc.mollie_organization_id } }],
				});
				ref = m.id;
				redirect = m._links?.checkout?.href ?? '';
			}
			if (!redirect) throw new HttpError(502, 'Der Zahlungsanbieter hat keine Zahlungsseite geliefert.');
			await admin.from('payments').update({ provider_ref: ref }).eq('id', pay.id);
			await admin.from('bookings').update({ payment_status: 'open', payment_method: METHOD_OF[provider] }).eq('id', b.id);
			return json({ url: redirect });
		}

		if (action === 'confirm') {
			if (!UUID.test(String(body.booking_id))) throw new HttpError(400, 'Ungültige Anfrage');
			const { data: b } = await db.from('bookings').select('id, guest_id, payment_status').eq('id', String(body.booking_id)).maybeSingle();
			if (!b) throw new HttpError(404, 'Buchung nicht gefunden');
			if (b.payment_status === 'paid') return json({ status: 'paid' });
			const { data: pay } = await admin.from('payments').select('*').eq('booking_id', b.id).order('created_at', { ascending: false }).limit(1).maybeSingle();
			if (!pay) return json({ status: 'none' });
			return json({ status: await checkPayment(admin, pay, origin) });
		}

		return json({ error: 'Unbekannte Aktion' }, 400);
	} catch (e) {
		if (e instanceof HttpError) return json({ error: e.message }, e.status);
		console.error('payments', e);
		return json({ error: 'Der Zahlungsdienst ist gerade nicht erreichbar. Bitte später erneut versuchen.' }, 502);
	}
});
