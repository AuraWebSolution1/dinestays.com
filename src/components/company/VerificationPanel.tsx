import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { BadgeCheck, Loader2, Send, ShieldAlert } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/helpers';
import { supabase } from '@/integrations/supabase/client';
import { ErrorNote, Spinner, Toggle } from '@/components/ui-bits';
import { Pill } from '@/components/operator/types';
import { TaxChecklist } from '@/components/TaxChecklist';
import { btnPrimary, btnSecondary, cardCls, inputCls, labelCls } from '@/lib/ui';
import { VERIFICATION_STATUS, checksPassed, normalizeVat, runTaxCheck, taxChecks, type TaxDetails } from '@/lib/tax';

type Property = Tables<'properties'>;

const dateFmt = new Intl.DateTimeFormat('de-DE', { dateStyle: 'medium', timeStyle: 'short' });

const STATUS_TEXT: Record<string, string> = {
  draft: 'Ihre Hotelseite ist noch nicht öffentlich. Hinterlegen Sie Ihre Steuerdaten und reichen Sie die Seite zur Freigabe ein.',
  submitted: 'Ihre Angaben wurden automatisch geprüft und liegen dem Plattformbetreiber zur Freigabe vor. Bis dahin ist Ihre Seite nicht öffentlich und nicht im Buchungsportal sichtbar.',
  approved: 'Ihre Hotelseite ist freigegeben, öffentlich erreichbar und im Buchungsportal buchbar.',
  rejected: 'Die Freigabe wurde abgelehnt. Bitte korrigieren Sie Ihre Angaben und reichen Sie erneut ein.'
};

export function VerificationPanel({ property, onSaved }: {property: Property;onSaved: (p: Property) => void;}) {
  const [tax, setTax] = useState<TaxDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ legal_name: '', tax_number: '', vat_id: '', small_business: false });
  const [busy, setBusy] = useState<'save' | 'submit' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const propertyId = property.id;
  useEffect(() => {
    if (!supabase) return;
    supabase.
    from('property_tax_details').
    select('*').
    eq('property_id', propertyId).
    maybeSingle().
    then(({ data, error: err }) => {
      if (err) setError(err.message);
      if (data) {
        setTax(data);
        setForm({ legal_name: data.legal_name ?? '', tax_number: data.tax_number, vat_id: data.vat_id ?? '', small_business: data.small_business });
      }
      setLoading(false);
    });
  }, [propertyId]);

  const dirty =
  !tax ||
  form.tax_number.trim() !== tax.tax_number ||
  normalizeVat(form.vat_id) !== (tax.vat_id ?? '') ||
  form.small_business !== tax.small_business ||
  form.legal_name.trim() !== (tax.legal_name ?? '');

  const checks = useMemo(
    () =>
    taxChecks({
      tax_number: form.tax_number,
      vat_id: form.vat_id.trim() || null,
      small_business: form.small_business,
      vies_valid: dirty ? null : tax?.vies_valid,
      vies_checked_at: dirty ? null : tax?.vies_checked_at
    }),
    [form, tax, dirty]
  );
  const passed = checksPassed(checks);
  const status = property.verification_status;
  const st = VERIFICATION_STATUS[status] ?? VERIFICATION_STATUS.draft;
  const canSubmit = !dirty && passed && (status === 'draft' || status === 'rejected');

  function set<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((f) => ({ ...f, [key]: value }));
    setInfo(null);
  }

  async function reload() {
    if (!supabase) return;
    const [t, p] = await Promise.all([
    supabase.from('property_tax_details').select('*').eq('property_id', propertyId).maybeSingle(),
    supabase.from('properties').select('*').eq('id', propertyId).single()]
    );
    if (t.data) setTax(t.data);
    if (p.data) onSaved(p.data);
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    setError(null);
    setInfo(null);
    if (!passed && checks.some((c) => c.state === 'fail' && !c.label.includes('VIES'))) {
      return setError('Bitte korrigieren Sie die rot markierten Angaben.');
    }
    if (status === 'approved' && !window.confirm('Geänderte Steuerdaten müssen erneut freigegeben werden. Ihre Seite ist bis dahin nicht öffentlich. Fortfahren?')) return;
    setBusy('save');
    const { error: err } = await supabase.from('property_tax_details').upsert({
      property_id: propertyId,
      legal_name: form.legal_name.trim() || null,
      tax_number: form.tax_number.trim(),
      vat_id: normalizeVat(form.vat_id) || null,
      small_business: form.small_business
    });
    if (err) {
      setBusy(null);
      return setError(err.message.includes('vat_required') ? 'Bitte geben Sie Ihre USt-IdNr. an oder wählen Sie die Kleinunternehmerregelung.' : 'Die Angaben konnten nicht gespeichert werden. Bitte prüfen Sie das Format.');
    }
    const check = await runTaxCheck(propertyId);
    await reload();
    setBusy(null);
    setInfo(check.error ?? 'Gespeichert und automatisch geprüft.');
  }

  async function submit() {
    if (!supabase) return;
    setError(null);
    setBusy('submit');
    const { data, error: err } = await supabase.from('properties').update({ verification_status: 'submitted' }).eq('id', propertyId).select().single();
    setBusy(null);
    if (err) return setError(err.message);
    if (data) onSaved(data);
  }

  if (loading) return <Spinner />;

  return (
    <div data-ev-id="ev_bedca8f730" className="flex flex-col gap-6">
			<section data-ev-id="ev_de1b5995f3" className={`${cardCls} flex flex-col gap-3 p-6`}>
				<div data-ev-id="ev_fd5a62e0bf" className="flex flex-wrap items-center justify-between gap-3">
					<h2 data-ev-id="ev_8069cdd636" className="flex items-center gap-2 font-heading text-lg font-semibold">
						<BadgeCheck className="h-5 w-5 text-primary" aria-hidden="true" /> Freigabe der Hotelseite
					</h2>
					<Pill {...st} />
				</div>
				<p data-ev-id="ev_af7c67ef14" className="text-sm text-pretty text-ink/80">{STATUS_TEXT[status] ?? STATUS_TEXT.draft}</p>
				{status === 'rejected' && property.verification_note &&
        <p data-ev-id="ev_dd7d39c9d4" className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
						<ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
						<span data-ev-id="ev_db3ee8fbce">
							<span data-ev-id="ev_dea7a34d8a" className="font-semibold">Hinweis des Betreibers:</span> {property.verification_note}
						</span>
					</p>
        }
				{status === 'submitted' && property.verification_submitted_at &&
        <p data-ev-id="ev_6f292d1d28" className="text-xs text-muted-foreground">Eingereicht am {dateFmt.format(new Date(property.verification_submitted_at))}</p>
        }
				{status === 'approved' && property.verified_at && <p data-ev-id="ev_7c6b354557" className="text-xs text-muted-foreground">Freigegeben am {dateFmt.format(new Date(property.verified_at))}</p>}
			</section>

			<form data-ev-id="ev_d2c54d37d8" onSubmit={save} className={`${cardCls} grid gap-5 p-6 sm:grid-cols-2`}>
				<h2 data-ev-id="ev_b19d9c3bf4" className="font-heading text-lg font-semibold sm:col-span-2">Steuerliche Angaben</h2>
				<label data-ev-id="ev_50be630e09" className={`${labelCls} sm:col-span-2`}>
					Name des Unternehmens bzw. Inhabers (optional)
					<input data-ev-id="ev_11cffcf5bc" value={form.legal_name} onChange={(e) => set('legal_name', e.target.value)} placeholder="z. B. Pension Sonnenhof, Inh. Maria Muster" className={inputCls} />
				</label>
				<label data-ev-id="ev_8bddd50e48" className={labelCls}>
					Steuernummer *
					<input data-ev-id="ev_54b36ad1d1" required value={form.tax_number} onChange={(e) => set('tax_number', e.target.value)} placeholder="12/345/67890" inputMode="numeric" className={inputCls} />
				</label>
				<label data-ev-id="ev_99e1559bd5" className={labelCls}>
					{form.small_business ? 'USt-IdNr. (optional)' : 'USt-IdNr. *'}
					<input data-ev-id="ev_a00371f1eb" required={!form.small_business} value={form.vat_id} onChange={(e) => set('vat_id', e.target.value)} placeholder="DE123456789" className={`${inputCls} uppercase`} />
				</label>
				<div data-ev-id="ev_9a649b32b8" className="sm:col-span-2">
					<Toggle
            checked={form.small_business}
            onChange={(v) => set('small_business', v)}
            label="Kleinunternehmer nach § 19 UStG"
            description="Sie weisen keine Umsatzsteuer aus. Eine USt-IdNr. ist dann nicht erforderlich – die Steuernummer bleibt Pflicht." />
          
				</div>

				<div data-ev-id="ev_d7b9f6a7c6" className="rounded-lg bg-muted p-4 sm:col-span-2">
					<p data-ev-id="ev_1f4e574baf" className="mb-3 text-sm font-semibold text-ink">Automatische Prüfung</p>
					<TaxChecklist items={checks} />
					{!dirty && tax?.vies_name && <p data-ev-id="ev_d999c669b4" className="mt-3 text-xs text-muted-foreground">Im EU-Register eingetragen auf: {tax.vies_name}</p>}
					{dirty && <p data-ev-id="ev_0c1c5f4a22" className="mt-3 text-xs text-muted-foreground">Speichern Sie, um die Nummer im EU-Register abzufragen.</p>}
				</div>

				<div data-ev-id="ev_1db954840e" className="flex flex-col gap-3 sm:col-span-2">
					<ErrorNote message={error} />
					{info &&
          <p data-ev-id="ev_845a51efed" role="status" className="text-sm font-medium text-primary">
							{info}
						</p>
          }
					<div data-ev-id="ev_ea951013d4" className="flex flex-wrap justify-end gap-3">
						<button data-ev-id="ev_f8499091bb" type="submit" disabled={busy !== null || !dirty} className={btnSecondary}>
							{busy === 'save' && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />} Speichern & prüfen
						</button>
						{(status === 'draft' || status === 'rejected') &&
            <button data-ev-id="ev_f694c3c630" type="button" onClick={submit} disabled={busy !== null || !canSubmit} className={btnPrimary}>
								{busy === 'submit' ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Send className="h-4 w-4" aria-hidden="true" />} Zur Freigabe einreichen
							</button>
            }
					</div>
					{(status === 'draft' || status === 'rejected') && !canSubmit && !dirty && !passed &&
          <p data-ev-id="ev_2fe20915ff" className="text-right text-xs text-muted-foreground">Einreichen ist möglich, sobald alle Prüfungen bestanden sind.</p>
          }
				</div>
			</form>
		</div>);

}