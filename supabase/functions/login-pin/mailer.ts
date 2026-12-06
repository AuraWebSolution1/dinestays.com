import nodemailer from 'npm:nodemailer@10.6.1';

export const corsHeaders = {
	'Access-Control-Allow-Origin': '*',
	'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
	'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

export function json(body: unknown, status = 200) {
	return new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
}

export function esc(s: unknown): string {
	return String(s ?? '')
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&#39;');
}

const HEX = /^#[0-9a-fA-F]{6}$/;

export interface Branding {
	name: string;
	primary?: string | null;
	accent?: string | null;
	logoUrl?: string | null;
	footer?: string | null;
}

export const AURA_BRANDING: Branding = { name: 'DineStays', primary: '#0e3b43', accent: '#e86a4f' };

/** Branded HTML layout. `rows` are label/value pairs; all values are escaped. */
export function renderEmail(opts: {
	branding: Branding;
	heading: string;
	intro: string;
	rows?: [string, string][];
	highlight?: string;
	cta?: { label: string; url: string };
}) {
	const { branding: b } = opts;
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
	const highlight = opts.highlight
		? `<div style="margin:24px 0;padding:18px;border-radius:10px;background:${accent}14;border:1px solid ${accent}55;text-align:center;font-size:32px;letter-spacing:10px;font-weight:700;color:${primary}">${esc(opts.highlight)}</div>`
		: '';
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
${highlight}
${rows ? `<table role="presentation" width="100%" style="margin-top:20px;border-top:1px solid #d8e2e3">${rows}</table>` : ''}
${cta}
</td></tr>
<tr><td style="padding:18px 28px;background:#f8fafa;font-size:12px;color:#5a6e72;line-height:1.5">${esc(b.footer || b.name)}<br/>Plattform entwickelt von <a href="https://auraweb-solution.de" style="color:${primary}">AuraWeb Solution</a></td></tr>
</table></td></tr></table></body></html>`;
}

let transporter: ReturnType<typeof nodemailer.createTransport> | null = null;

function getTransporter() {
	if (transporter) return transporter;
	const host = Deno.env.get('SMTP_HOST');
	const user = Deno.env.get('SMTP_USER');
	const pass = Deno.env.get('SMTP_PASSWORD');
	if (!host || !user || !pass) throw new Error('SMTP ist nicht konfiguriert');
	const port = Number(Deno.env.get('SMTP_PORT') ?? '465');
	transporter = nodemailer.createTransport({ host, port, secure: port === 465, auth: { user, pass } });
	return transporter;
}

export async function sendMail(opts: { to: string; subject: string; html: string; senderName?: string | null; replyTo?: string | null }) {
	const fromEmail = Deno.env.get('SMTP_FROM_EMAIL') ?? Deno.env.get('SMTP_USER');
	const name = (opts.senderName || 'DineStays').replace(/["<>\r\n]/g, '');
	await getTransporter().sendMail({
		from: `"${name}" <${fromEmail}>`,
		to: opts.to,
		subject: opts.subject.replace(/[\r\n]/g, ' '),
		html: opts.html,
		replyTo: opts.replyTo || undefined,
	});
}
