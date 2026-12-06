import { useState, type FormEvent } from 'react';
import { Globe2, Loader2 } from 'lucide-react';
import { createSubdomain, SUBDOMAIN_BASE, subdomainLabel } from '@/lib/hostinger';
import { ErrorNote } from '@/components/ui-bits';
import { btnPrimary, cardCls, inputCls, labelCls } from '@/lib/ui';
import type { Property } from '@/components/operator/types';

const TYPE_LABEL: Record<string, string> = { hotel: 'Hotel', apartment: 'Ferienwohnung', restaurant: 'Gasthaus', cafe: 'Café' };

/** Operator: give every business its own subdomain under the platform's main domain (via Hostinger API key). */
export function SubdomainPanel({ properties, onUpdated }: {properties: Property[];onUpdated: (p: Property) => void;}) {
  const [propertyId, setPropertyId] = useState('');
  const [label, setLabel] = useState('');
  const [target, setTarget] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const sorted = [...properties].sort((a, b) => a.name.localeCompare(b.name, 'de'));
  const cleanLabel = subdomainLabel(label);

  function pick(id: string) {
    setPropertyId(id);
    setDone(null);
    const p = properties.find((x) => x.id === id);
    if (p) setLabel(subdomainLabel(p.slug || p.name));
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setDone(null);
    if (!propertyId) return setError('Bitte ein Unternehmen wählen.');
    if (!cleanLabel) return setError('Bitte einen Subdomain-Namen eingeben.');
    const p = properties.find((x) => x.id === propertyId);
    const fqdn = `${cleanLabel}.${SUBDOMAIN_BASE}`;
    if (p?.custom_domain && p.custom_domain !== fqdn && !window.confirm(`${p.name} ist aktuell ${p.custom_domain} zugeordnet. Durch ${fqdn} ersetzen?`)) return;
    setBusy(true);
    const { data, error: err } = await createSubdomain(propertyId, cleanLabel, target.trim());
    setBusy(false);
    if (err) return setError(err);
    if (data?.property) onUpdated(data.property);
    setDone(`${data?.domain ?? fqdn} wurde bei Hostinger angelegt. Die DNS-Umstellung kann bis zu 24 Stunden dauern.`);
  }

  return (
    <form data-ev-id="ev_b45b7c481f" onSubmit={submit} className={`${cardCls} flex flex-col gap-4 p-5`}>
      <div data-ev-id="ev_a7b866614f">
        <h2 data-ev-id="ev_4f382b3df9" className="flex items-center gap-2 font-heading text-lg font-semibold">
          <Globe2 className="h-5 w-5 text-primary" aria-hidden="true" /> Subdomain anlegen
        </h2>
        <p data-ev-id="ev_a34a14e532" className="mt-1 text-sm text-muted-foreground text-pretty">
          Jedes Unternehmen erhält eine eigene Adresse unter <strong data-ev-id="ev_cfdfb86314">{SUBDOMAIN_BASE}</strong>. Der Eintrag wird per API-Schlüssel direkt in Ihrem Hostinger-Konto gesetzt.
        </p>
      </div>
      <div data-ev-id="ev_dd88c9ff86" className="grid gap-4 sm:grid-cols-2">
        <label data-ev-id="ev_3bd7d274c3" className={`${labelCls} sm:col-span-2`}>
          Unternehmen
          <select data-ev-id="ev_c90e22170a" value={propertyId} onChange={(e) => pick(e.target.value)} className={inputCls}>
            <option data-ev-id="ev_9f64469d98" value="">– bitte wählen –</option>
            {sorted.map((p) =>
            <option data-ev-id="ev_1259ca2de4" key={p.id} value={p.id}>
                {p.name} ({TYPE_LABEL[p.business_type] ?? p.business_type}){p.custom_domain ? ` · ${p.custom_domain}` : ''}
              </option>
            )}
          </select>
        </label>
        <label data-ev-id="ev_9e2fd34c73" className={labelCls}>
          Subdomain
          <div data-ev-id="ev_ec7c20bdda" className="flex items-stretch">
            <input data-ev-id="ev_3950da69ce" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="alpenhof" spellCheck={false} autoComplete="off" className={`${inputCls} rounded-r-none`} />
            <span data-ev-id="ev_af6a5f9cf6" className="mt-1.5 flex items-center rounded-r-md border border-l-0 border-border bg-muted px-3 text-sm text-muted-foreground">.{SUBDOMAIN_BASE}</span>
          </div>
        </label>
        <label data-ev-id="ev_6c6db073cc" className={labelCls}>
          DNS-Ziel (IP oder Hostname)
          <input data-ev-id="ev_67f3ba5fc7" value={target} onChange={(e) => setTarget(e.target.value)} placeholder="z. B. 76.76.21.21" spellCheck={false} className={inputCls} />
        </label>
      </div>
      {cleanLabel && <p data-ev-id="ev_7561b8464d" className="text-sm text-ink/80">Neue Adresse: <code data-ev-id="ev_842cb625cb" className="font-semibold text-primary">https://{cleanLabel}.{SUBDOMAIN_BASE}</code></p>}
      <p data-ev-id="ev_44579e105a" className="text-xs text-muted-foreground text-pretty">
        Damit die Seite unter der Subdomain erscheint, muss die Subdomain zusätzlich im Studio unter Settings → Domains verbunden sein. Das dort angezeigte Ziel tragen Sie hier als DNS-Ziel ein.
      </p>
      <ErrorNote message={error} />
      <div data-ev-id="ev_fdff5f72a8" className="flex flex-wrap items-center gap-3">
        <button data-ev-id="ev_48718452f0" type="submit" disabled={busy} className={btnPrimary}>
          {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />} Subdomain bei Hostinger anlegen
        </button>
        {done && <span data-ev-id="ev_7f14edbf63" role="status" className="text-sm font-medium text-primary">{done}</span>}
      </div>
    </form>);

}