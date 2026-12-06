import type { Tables } from '@/integrations/supabase/helpers';

/**
 * DNS records that a hotel must add so that e-mails can be sent in its name
 * via the central AuraWeb SMTP server.
 * ⚠️ Replace these values with the exact values of your SMTP provider.
 */
export const MAIL_DNS = {
	spfInclude: 'include:_spf.auraweb-solution.de',
	dkimSelector: 'auraweb',
	dkimTarget: 'auraweb._domainkey.auraweb-solution.de',
	dmarcReport: 'dmarc@auraweb-solution.de',
};

export interface DnsRecord {
	type: string;
	name: string;
	value: string;
	purpose: string;
}

export function mailDnsRecords(domain: string): DnsRecord[] {
	return [
		{ type: 'TXT', name: '@', value: `v=spf1 ${MAIL_DNS.spfInclude} ~all`, purpose: 'SPF – erlaubt dem DineStays-Mailserver, für Ihre Domain zu senden. Gibt es schon einen SPF-Eintrag, ergänzen Sie nur den include-Teil.' },
		{ type: 'CNAME', name: `${MAIL_DNS.dkimSelector}._domainkey`, value: MAIL_DNS.dkimTarget, purpose: `DKIM – digitale Signatur für E-Mails von ${domain}.` },
		{ type: 'TXT', name: '_dmarc', value: `v=DMARC1; p=none; rua=mailto:${MAIL_DNS.dmarcReport}`, purpose: 'DMARC – Richtlinie für Empfänger-Server.' },
	];
}

const DOMAIN_RE = /^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/;
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i;

/** "https://www.Hotel.de/" → "www.hotel.de" */
export function normalizeDomain(input: string): string {
	return input.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '');
}

export const isValidDomain = (d: string) => DOMAIN_RE.test(d);
export const isValidEmail = (e: string) => EMAIL_RE.test(e);
export const emailDomain = (e: string) => e.split('@')[1]?.toLowerCase() ?? '';

const PLATFORM_HINTS = ['localhost', '127.0.0.1', 'sticklight', 'elementor', 'auraweb-solution.de', 'webcontainer', 'dinestays.com'];

/** True when the app runs on the platform's own host (not a hotel's custom domain). */
export function isPlatformHost(host: string): boolean {
	return PLATFORM_HINTS.some((h) => host.includes(h));
}

export function hostVariants(host: string): string[] {
	const bare = host.replace(/^www\./, '');
	return Array.from(new Set([host, bare, `www.${bare}`]));
}

/** Uses the hotel's own domain as canonical URL only once it is connected. */
import { propertyPath } from '@/lib/property-paths';

export function canonicalFor(p: Pick<Tables<'properties'>, 'custom_domain' | 'slug' | 'domain_status'> & {business_type?: string | null;}): string {
	return p.custom_domain && p.domain_status === 'active' ? `https://${p.custom_domain}/` : `${window.location.origin}${propertyPath(p.slug, p.business_type)}`;
}

const IPV4 = /^(\d{1,3}\.){3}\d{1,3}$/;

/** Website DNS records for a hotel domain, based on the target AuraWeb provides (IP or hostname). */
export function siteDnsRecords(domain: string, target: string): DnsRecord[] {
	const isWww = domain.startsWith('www.');
	const bare = domain.replace(/^www\./, '');
	if (IPV4.test(target)) {
		return [
			{ type: 'A', name: '@', value: target, purpose: `Leitet ${bare} auf Ihre Hotelseite.` },
			{ type: 'A', name: 'www', value: target, purpose: `Leitet www.${bare} auf Ihre Hotelseite.` },
		];
	}
	return [{ type: 'CNAME', name: isWww ? 'www' : domain.split('.')[0], value: target, purpose: `Leitet ${domain} auf Ihre Hotelseite.` }];
}
