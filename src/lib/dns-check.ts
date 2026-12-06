import { MAIL_DNS } from '@/lib/domains';

const TYPE_CODES: Record<string, number> = { A: 1, CNAME: 5, TXT: 16 };

/** Public DNS lookup via Google DNS-over-HTTPS. */
export async function resolveDns(name: string, type: 'A' | 'CNAME' | 'TXT'): Promise<string[]> {
	const res = await fetch(`https://dns.google/resolve?name=${encodeURIComponent(name)}&type=${type}`);
	const json = (await res.json()) as { Answer?: { type: number; data: string }[] };
	return (json.Answer ?? []).filter((a) => a.type === TYPE_CODES[type]).map((a) => a.data.replace(/^"|"$/g, '').replace(/"\s*"/g, '').replace(/\.$/, ''));
}

export interface MailDnsCheck {
	spf: boolean;
	dkim: boolean;
	dmarc: boolean;
	error?: string;
}

export async function checkMailDns(domain: string): Promise<MailDnsCheck> {
	try {
		const include = MAIL_DNS.spfInclude.replace(/^include:/, '').toLowerCase();
		const [txt, dkim, dmarc] = await Promise.all([
			resolveDns(domain, 'TXT'),
			resolveDns(`${MAIL_DNS.dkimSelector}._domainkey.${domain}`, 'CNAME'),
			resolveDns(`_dmarc.${domain}`, 'TXT'),
		]);
		return {
			spf: txt.some((t) => t.toLowerCase().startsWith('v=spf1') && t.toLowerCase().includes(include)),
			dkim: dkim.some((c) => c.toLowerCase() === MAIL_DNS.dkimTarget.toLowerCase()),
			dmarc: dmarc.some((t) => t.toLowerCase().startsWith('v=dmarc1')),
		};
	} catch {
		return { spf: false, dkim: false, dmarc: false, error: 'DNS-Abfrage fehlgeschlagen.' };
	}
}
