import { useEffect, useState } from 'react';
import { BadgeCheck, ExternalLink, Loader2, RefreshCw, XCircle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { propertyPath } from '@/lib/property-paths';
import { sendNotify } from '@/lib/notify';
import { ErrorNote, Spinner } from '@/components/ui-bits';
import { TaxChecklist } from '@/components/TaxChecklist';
import { btnGhost, btnPrimary, btnSecondary, cardCls, inputCls, labelCls } from '@/lib/ui';
import { VERIFICATION_STATUS, runTaxCheck, taxChecks, type TaxDetails } from '@/lib/tax';
import { Pill, type OperatorPanelProps, type Property } from '@/components/operator/types';

const ORDER: Record<string, number> = { submitted: 0, rejected: 1, draft: 2, approved: 3 };

function Row({ property, tax, owner, onUpdated, onTax }: {property: Property;tax?: TaxDetails;owner?: string | null;onUpdated: (p: Property) => void;onTax: (t: TaxDetails) => void;}) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState(false);
  const [note, setNote] = useState('');
  const [mailInfo, setMailInfo] = useState<string | null>(null);
  const st = VERIFICATION_STATUS[property.verification_status] ?? VERIFICATION_STATUS.draft;

  async function decide(status: 'approved' | 'rejected') {
    if (!supabase) return;
    if (status === 'rejected' && !note.trim()) return setError('Bitte geben Sie einen Grund für die Ablehnung an.');
    setBusy(status);
    setError(null);
    setMailInfo(null);
    const { data, error: err } = await supabase.
    from('properties').
    update({ verification_status: status, verification_note: status === 'rejected' ? note.trim() : null }).
    eq('id', property.id).
    select().
    single();
    if (err) {
      setBusy(null);
      return setError(err.message);
    }
    const mailError = await sendNotify('verification_status', property.id);
    setBusy(null);
    setMailInfo(mailError ? `Status gespeichert, aber die E-Mail an das Hotel konnte nicht gesendet werden: ${mailError}` : 'Status gespeichert – das Hotel wurde per E-Mail informiert.');
    if (data) onUpdated(data);
    setRejecting(false);
    setNote('');
  }

  async function recheck() {
    if (!supabase) return;
    setBusy('check');
    const r = await runTaxCheck(property.id);
    const { data } = await supabase.from('property_tax_details').select('*').eq('property_id', property.id).maybeSingle();
    if (data) onTax(data);
    setError(r.error);
    setBusy(null);
  }

  return (
    <li data-ev-id="ev_9261ea3a6f" className={`${cardCls} flex flex-col gap-4 p-5`}>
			<div data-ev-id="ev_74359d819a" className="flex flex-wrap items-start justify-between gap-3">
				<div data-ev-id="ev_a33e943fcd" className="min-w-0">
					<a data-ev-id="ev_44283b9a1f" href={propertyPath(property.slug, property.business_type)} target="_blank" rel="noopener" className="inline-flex items-center gap-1.5 font-heading text-lg font-semibold text-ink hover:text-primary">
						{property.name} <ExternalLink className="h-4 w-4" aria-hidden="true" />
					</a>
					<p data-ev-id="ev_e6dd6aff1e" className="text-sm break-all text-muted-foreground">{owner ?? '–'}</p>
				</div>
				<Pill {...st} />
			</div>

			{tax ?
      <div data-ev-id="ev_7d05fae3e6" className="grid gap-4 md:grid-cols-2">
					<dl data-ev-id="ev_8ebed4f003" className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
						<dt data-ev-id="ev_317b3a5b85" className="text-muted-foreground">Name</dt>
						<dd data-ev-id="ev_9e65315519" className="font-medium">{tax.legal_name || '–'}</dd>
						<dt data-ev-id="ev_b4253ef8bd" className="text-muted-foreground">Steuernummer</dt>
						<dd data-ev-id="ev_097da78440" className="font-medium">{tax.tax_number}</dd>
						<dt data-ev-id="ev_d3b9520bd3" className="text-muted-foreground">USt-IdNr.</dt>
						<dd data-ev-id="ev_c98319d6c2" className="font-medium">{tax.vat_id || '–'}</dd>
						<dt data-ev-id="ev_d10a930111" className="text-muted-foreground">Kleinunternehmer</dt>
						<dd data-ev-id="ev_476ea72b78" className="font-medium">{tax.small_business ? 'Ja (§ 19 UStG)' : 'Nein'}</dd>
						{tax.vies_name &&
          <>
								<dt data-ev-id="ev_c208889772" className="text-muted-foreground">Laut EU-Register</dt>
								<dd data-ev-id="ev_6cf4716375" className="font-medium">{tax.vies_name}</dd>
							</>
          }
					</dl>
					<div data-ev-id="ev_7e5fcf0b0e" className="rounded-lg bg-muted p-4">
						<TaxChecklist items={taxChecks(tax)} />
					</div>
				</div> :

      <p data-ev-id="ev_65d6a06085" className="text-sm text-muted-foreground">Noch keine Steuerdaten hinterlegt.</p>
      }

			{rejecting &&
      <label data-ev-id="ev_122666e9e7" className={labelCls}>
					Grund der Ablehnung (sieht das Unternehmen)
					<textarea data-ev-id="ev_8ada37ea7e" rows={3} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} className={`${inputCls} resize-y`} />
				</label>
      }

			<ErrorNote message={error} />
			{mailInfo &&
      <p data-ev-id="ev_76168b84ce" role="status" className="text-sm font-medium text-ink/80">{mailInfo}</p>
      }
			<div data-ev-id="ev_f133d78e5c" className="flex flex-wrap gap-2">
				{tax?.vat_id &&
        <button data-ev-id="ev_1ef10a3719" type="button" onClick={recheck} disabled={busy !== null} className={btnSecondary}>
						{busy === 'check' ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <RefreshCw className="h-4 w-4" aria-hidden="true" />} EU-Register erneut prüfen
					</button>
        }
				{tax && property.verification_status !== 'approved' &&
        <button data-ev-id="ev_062e41eb0a" type="button" onClick={() => decide('approved')} disabled={busy !== null} className={btnPrimary}>
						{busy === 'approved' ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <BadgeCheck className="h-4 w-4" aria-hidden="true" />} Freigeben
					</button>
        }
				{rejecting ?
        <>
						<button data-ev-id="ev_12457dd25b" type="button" onClick={() => decide('rejected')} disabled={busy !== null} className={btnSecondary}>
							{busy === 'rejected' ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <XCircle className="h-4 w-4" aria-hidden="true" />} Ablehnung senden
						</button>
						<button data-ev-id="ev_e15da621d6" type="button" onClick={() => setRejecting(false)} className={btnGhost}>
							Abbrechen
						</button>
					</> :

        property.verification_status !== 'rejected' &&
        property.verification_status !== 'draft' &&
        <button data-ev-id="ev_45137be378" type="button" onClick={() => setRejecting(true)} disabled={busy !== null} className={btnGhost}>
							{property.verification_status === 'approved' ? 'Freigabe entziehen' : 'Ablehnen'}
						</button>

        }
			</div>
		</li>);

}

export function VerificationRequests({ properties, owners, onUpdated }: OperatorPanelProps) {
  const [tax, setTax] = useState<Record<string, TaxDetails>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase) return;
    supabase.
    from('property_tax_details').
    select('*').
    then(({ data, error: err }) => {
      if (err) setError(err.message);
      setTax(Object.fromEntries((data ?? []).map((t) => [t.property_id, t])));
      setLoading(false);
    });
  }, []);

  if (loading) return <Spinner />;
  const list = [...properties].sort((a, b) => (ORDER[a.verification_status] ?? 9) - (ORDER[b.verification_status] ?? 9));

  return (
    <div data-ev-id="ev_36ec32ff7f" className="flex flex-col gap-5">
			<p data-ev-id="ev_08e4028bbd" className={`${cardCls} p-5 text-sm text-pretty text-ink/80`}>
				Format, Prüfziffer und EU-Register (VIES) werden automatisch geprüft. Die Steuernummer lässt sich nicht online abfragen – bitte mit dem Impressum abgleichen. Erst nach Ihrer Freigabe ist die Hotelseite öffentlich und buchbar.
			</p>
			<ErrorNote message={error} />
			{list.length === 0 ?
      <p data-ev-id="ev_309de8891b" className={`${cardCls} p-10 text-center text-muted-foreground`}>Noch keine Unterkünfte angelegt.</p> :

      <ul data-ev-id="ev_cc8fcc2acf" className="flex flex-col gap-4">
					{list.map((p) =>
        <Row key={p.id} property={p} tax={tax[p.id]} owner={owners[p.owner_id]?.email} onUpdated={onUpdated} onTax={(t) => setTax((m) => ({ ...m, [t.property_id]: t }))} />
        )}
				</ul>
      }
		</div>);

}