import { supabase } from '@/integrations/supabase/client';
import type { Tables } from '@/integrations/supabase/helpers';

export type TaxDetails = Tables<'property_tax_details'>;

export const VERIFICATION_STATUS: Record<string, { label: string; className: string }> = {
	draft: { label: 'Nicht eingereicht', className: 'bg-muted text-muted-foreground ring-border' },
	submitted: { label: 'In Prüfung', className: 'bg-amber-50 text-amber-900 ring-amber-300' },
	approved: { label: 'Freigegeben', className: 'bg-primary/10 text-primary ring-primary/30' },
	rejected: { label: 'Abgelehnt', className: 'bg-red-50 text-red-800 ring-red-200' },
};

export const normalizeVat = (v: string) => v.toUpperCase().replace(/[\s.-]/g, '');
export const taxDigits = (v: string) => v.replace(/[^0-9]/g, '');

/** Steuernummer: 10–13 Ziffern, Leerzeichen und Schrägstriche erlaubt. */
export const taxNumberOk = (v: string) => /^[0-9 /]+$/.test(v.trim()) && taxDigits(v).length >= 10 && taxDigits(v).length <= 13;

/** EU-USt-IdNr.: Länderkürzel + 2–12 Zeichen; DE immer DE + 9 Ziffern. */
export function vatFormatOk(raw: string) {
	const v = normalizeVat(raw);
	if (v.startsWith('DE')) return /^DE[0-9]{9}$/.test(v);
	return /^[A-Z]{2}[A-Z0-9+*]{2,12}$/.test(v);
}

/** Prüfziffer deutscher USt-IdNr. (ISO 7064, MOD 11,10). */
export function deVatChecksumOk(raw: string) {
	const v = normalizeVat(raw);
	if (!/^DE[0-9]{9}$/.test(v)) return false;
	const d = v.slice(2).split('').map(Number);
	let product = 10;
	for (let i = 0; i < 8; i++) {
		let sum = (d[i] + product) % 10;
		if (sum === 0) sum = 10;
		product = (2 * sum) % 11;
	}
	let check = 11 - product;
	if (check === 10) check = 0;
	return check === d[8];
}

export interface CheckItem {
	label: string;
	state: 'ok' | 'fail' | 'open';
	hint?: string;
}

/** Automatic checks shown to the company and the operator. */
export function taxChecks(d: { tax_number: string; vat_id: string | null; small_business: boolean; vies_valid?: boolean | null; vies_checked_at?: string | null }): CheckItem[] {
	const items: CheckItem[] = [
		{
			label: 'Steuernummer im gültigen Format',
			state: taxNumberOk(d.tax_number) ? 'ok' : 'fail',
			hint: '10 bis 13 Ziffern, z. B. 12/345/67890',
		},
	];
	const vat = d.vat_id ? normalizeVat(d.vat_id) : '';
	if (!vat) {
		items.push(
			d.small_business
				? { label: 'Kleinunternehmer nach § 19 UStG – keine USt-IdNr. erforderlich', state: 'ok' }
				: { label: 'USt-IdNr. angegeben', state: 'fail', hint: 'Pflicht, außer Sie sind Kleinunternehmer' },
		);
		return items;
	}
	const formatOk = vatFormatOk(vat);
	items.push({ label: 'USt-IdNr. im gültigen Format', state: formatOk ? 'ok' : 'fail', hint: 'z. B. DE123456789' });
	if (formatOk && vat.startsWith('DE')) {
		items.push({ label: 'Prüfziffer der USt-IdNr. korrekt', state: deVatChecksumOk(vat) ? 'ok' : 'fail', hint: 'Bitte Nummer auf Tippfehler prüfen' });
	}
	if (formatOk) {
		items.push({
			label: 'USt-IdNr. im EU-Register (VIES) bestätigt',
			state: d.vies_valid === true ? 'ok' : d.vies_valid === false ? 'fail' : 'open',
			hint: d.vies_valid === false ? 'Das EU-Register kennt diese Nummer nicht' : d.vies_checked_at ? undefined : 'Register gerade nicht erreichbar – der Betreiber prüft manuell',
		});
	}
	return items;
}

export const checksPassed = (items: CheckItem[]) => items.every((i) => i.state !== 'fail');

/** Server-side check incl. EU VIES lookup; stores the result on the tax record. */
export async function runTaxCheck(propertyId: string): Promise<{ error: string | null }> {
	if (!supabase) return { error: 'Keine Verbindung zum Server.' };
	const { error } = await supabase.functions.invoke('tax-check', { body: { property_id: propertyId } });
	return { error: error ? 'Die automatische Prüfung konnte gerade nicht durchgeführt werden.' : null };
}
