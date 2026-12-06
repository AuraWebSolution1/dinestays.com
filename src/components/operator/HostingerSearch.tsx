import { useState, type FormEvent } from 'react';
import { CheckCircle2, Loader2, Search, ShoppingCart, XCircle } from 'lucide-react';
import { ErrorNote } from '@/components/ui-bits';
import { btnPrimary, btnSecondary, cardCls, inputCls, labelCls } from '@/lib/ui';
import { formatCents, purchaseDomain, searchDomains, type DomainOffer } from '@/lib/hostinger';
import type { Property } from '@/components/operator/types';

/** Domain search + purchase via Hostinger. Purchased domains are assigned to a hotel right away. */
export function HostingerSearch({ properties, onUpdated }: {properties: Property[];onUpdated: (p: Property) => void;}) {
  const requested = properties.find((p) => p.domain_status === 'requested');
  const [query, setQuery] = useState(requested?.custom_domain?.replace(/^www\./, '') ?? '');
  const [propertyId, setPropertyId] = useState(requested?.id ?? properties[0]?.id ?? '');
  const [results, setResults] = useState<DomainOffer[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [buying, setBuying] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  async function search(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setInfo(null);
    const { data, error: err } = await searchDomains(query);
    setBusy(false);
    if (err) return setError(err);
    setResults(data?.results ?? []);
  }

  async function buy(o: DomainOffer) {
    const prop = properties.find((p) => p.id === propertyId);
    if (!prop || !o.item_id) return;
    const ok = window.confirm(
      `${o.domain} jetzt kostenpflichtig bei Hostinger registrieren?\n\nPreis im 1. Jahr: ${formatCents(o.price, o.currency)}, danach ${formatCents(o.renewal, o.currency)} pro Jahr.\nAbgerechnet über die Standard-Zahlungsart Ihres Hostinger-Kontos.\nZuordnung: ${prop.name}`
    );
    if (!ok) return;
    setBuying(o.domain);
    setError(null);
    setInfo(null);
    const { data, error: err } = await purchaseDomain(prop.id, o.domain, o.item_id);
    setBuying(null);
    if (err) return setError(err);
    if (data?.pending) return setInfo(data.message ?? 'Zahlung wird verarbeitet.');
    if (data?.property) onUpdated(data.property);
    setInfo(`${o.domain} wurde registriert und ${prop.name} zugeordnet. Jetzt DNS-Ziel eintragen und „DNS bei Hostinger setzen“ klicken.`);
    setResults((r) => r?.map((x) => x.domain === o.domain ? { ...x, available: false } : x) ?? null);
  }

  return (
    <section data-ev-id="ev_5dc5571a8c" className={`${cardCls} flex flex-col gap-4 p-5`} aria-labelledby="hostinger-search">
			<div data-ev-id="ev_be25e60a2d">
				<h2 data-ev-id="ev_796ab9d11e" id="hostinger-search" className="font-heading text-lg font-semibold">Domain bei Hostinger suchen und kaufen</h2>
				<p data-ev-id="ev_90c10a0760" className="mt-1 text-sm text-muted-foreground">
					Ohne Endung werden .de, .com, .eu, .at, .ch und .net geprüft. Mit Endung erhalten Sie zusätzlich Alternativvorschläge.
				</p>
			</div>
			<form data-ev-id="ev_66b16e2044" onSubmit={search} className="grid gap-3 sm:grid-cols-[1fr_16rem_auto] sm:items-end">
				<label data-ev-id="ev_f5cf99cc1a" className={labelCls}>
					Domain
					<input data-ev-id="ev_36c134819c" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="hotel-alpenglanz.de" spellCheck={false} autoComplete="off" className={inputCls} />
				</label>
				<label data-ev-id="ev_97460effcf" className={labelCls}>
					Zuordnen zu
					<select data-ev-id="ev_e68f178271" value={propertyId} onChange={(e) => setPropertyId(e.target.value)} className={inputCls}>
						{properties.map((p) =>
            <option data-ev-id="ev_ba9f7058c9" key={p.id} value={p.id}>
								{p.name}{p.custom_domain ? ` (Wunsch: ${p.custom_domain})` : ''}
							</option>
            )}
					</select>
				</label>
				<button data-ev-id="ev_5b1e69ea34" type="submit" disabled={busy || !query.trim()} className={btnSecondary}>
					{busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Search className="h-4 w-4" aria-hidden="true" />} Prüfen
				</button>
			</form>

			<ErrorNote message={error} />
			{info && <p data-ev-id="ev_c98b06ecea" role="status" className="rounded-md bg-primary/5 px-4 py-3 text-sm font-medium text-primary">{info}</p>}

			{results && (
      results.length === 0 ?
      <p data-ev-id="ev_a2071dcf5c" className="text-sm text-muted-foreground">Keine Ergebnisse.</p> :

      <ul data-ev-id="ev_50e54060e7" className="flex flex-col divide-y divide-border rounded-md border border-border" aria-live="polite">
						{results.map((o) =>
        <li data-ev-id="ev_87b38b921e" key={o.domain} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
								<div data-ev-id="ev_d0ed50debf" className="flex min-w-0 items-center gap-2">
									{o.available ?
            <CheckCircle2 className="h-5 w-5 shrink-0 text-primary" aria-label="verfügbar" /> :
            <XCircle className="h-5 w-5 shrink-0 text-ink/30" aria-label="vergeben" />
            }
									<span data-ev-id="ev_ba70af0257" className="font-medium break-all">{o.domain}</span>
									{o.alternative && <span data-ev-id="ev_afa2651b03" className="text-xs text-muted-foreground">Vorschlag</span>}
								</div>
								{o.available ?
          <div data-ev-id="ev_57580e3bd4" className="flex items-center gap-3">
										<span data-ev-id="ev_a881754308" className="text-sm">
											<strong data-ev-id="ev_a5a8f32511">{formatCents(o.price, o.currency)}</strong>
											<span data-ev-id="ev_3793879bb2" className="text-muted-foreground"> / 1. Jahr</span>
										</span>
										<button data-ev-id="ev_f7976bf806" type="button" onClick={() => buy(o)} disabled={!o.item_id || !propertyId || buying !== null} className={btnPrimary}>
											{buying === o.domain ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <ShoppingCart className="h-4 w-4" aria-hidden="true" />}
											Kaufen
										</button>
									</div> :

          <span data-ev-id="ev_b51a49d065" className="text-sm text-muted-foreground">{o.restriction || 'Vergeben'}</span>
          }
							</li>
        )}
					</ul>)
      }
		</section>);

}