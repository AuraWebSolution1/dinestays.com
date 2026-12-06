import { useState, type FormEvent } from 'react';
import { ExternalLink, Globe, Loader2, Search, Server } from 'lucide-react';
import { HostingerSearch } from '@/components/operator/HostingerSearch';
import { SubdomainPanel } from '@/components/operator/SubdomainPanel';
import { setHostingerDns } from '@/lib/hostinger';
import { supabase } from '@/integrations/supabase/client';
import { ErrorNote } from '@/components/ui-bits';
import { btnPrimary, btnSecondary, cardCls, inputCls, labelCls } from '@/lib/ui';
import { resolveDns } from '@/lib/dns-check';
import { DOMAIN_STATUS, Pill, type OperatorPanelProps, type Property } from '@/components/operator/types';

const ORDER: Record<string, number> = { requested: 0, error: 1, connecting: 2, active: 3 };
const dateFmt = new Intl.DateTimeFormat('de-DE', { dateStyle: 'medium', timeStyle: 'short' });

function DomainCard({ property, owner, onUpdated }: {property: Property;owner?: string | null;onUpdated: (p: Property) => void;}) {
  const [form, setForm] = useState({
    domain_status: property.domain_status,
    domain_dns_target: property.domain_dns_target ?? '',
    domain_note: property.domain_note ?? ''
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [dns, setDns] = useState<string[] | null>(null);
  const [checking, setChecking] = useState(false);
  const [dnsBusy, setDnsBusy] = useState(false);
  const [dnsInfo, setDnsInfo] = useState<string | null>(null);
  const domain = property.custom_domain!;
  const st = DOMAIN_STATUS[property.domain_status] ?? DOMAIN_STATUS.none;

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    setBusy(true);
    setError(null);
    setSaved(false);
    const { data, error: err } = await supabase.
    from('properties').
    update({
      domain_status: form.domain_status,
      domain_dns_target: form.domain_dns_target.trim() || null,
      domain_note: form.domain_note.trim() || null
    }).
    eq('id', property.id).
    select().
    single();
    setBusy(false);
    if (err) return setError(err.message);
    if (data) onUpdated(data);
    setSaved(true);
  }

  async function pushDns() {
    const target = form.domain_dns_target.trim();
    if (!target) return setError('Bitte zuerst ein DNS-Ziel eintragen.');
    setDnsBusy(true);
    setError(null);
    setDnsInfo(null);
    const { data, error: err } = await setHostingerDns(property.id, target);
    setDnsBusy(false);
    if (err) return setError(err);
    if (data?.property) onUpdated(data.property);
    setDnsInfo('DNS-Einträge bei Hostinger gesetzt. Die Umstellung kann bis zu 24 Stunden dauern.');
  }

  async function check() {
    setChecking(true);
    try {
      const [a, c] = await Promise.all([resolveDns(domain, 'A'), resolveDns(domain, 'CNAME')]);
      setDns([...c.map((v) => `CNAME → ${v}`), ...a.map((v) => `A → ${v}`)]);
    } catch {
      setDns([]);
    }
    setChecking(false);
  }

  const target = form.domain_dns_target.trim().toLowerCase();
  const matches = dns && target ? dns.some((r) => r.toLowerCase().endsWith(target)) : null;

  return (
    <form data-ev-id="ev_d49268ff81" onSubmit={save} className={`${cardCls} flex flex-col gap-4 p-5`}>
			<div data-ev-id="ev_d07fd56c98" className="flex flex-wrap items-start justify-between gap-3">
				<div data-ev-id="ev_b11f4eb64e" className="min-w-0">
					<p data-ev-id="ev_fd7c841a14" className="flex items-center gap-2 font-heading text-lg font-semibold break-all">
						<Globe className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" /> {domain}
					</p>
					<p data-ev-id="ev_3e2a5928fe" className="mt-0.5 text-sm text-muted-foreground">
						{property.name} · /hotel/{property.slug}
						{owner ? ` · ${owner}` : ''}
					</p>
					<p data-ev-id="ev_897c302954" className="mt-0.5 text-xs text-muted-foreground">
						Eingereicht: {property.domain_requested_at ? dateFmt.format(new Date(property.domain_requested_at)) : '–'}
						{property.domain_connected_at ? ` · Verbunden: ${dateFmt.format(new Date(property.domain_connected_at))}` : ''}
					</p>
				</div>
				<Pill {...st} />
			</div>

			<div data-ev-id="ev_eb28bdbc4f" className="grid gap-4 sm:grid-cols-2">
				<label data-ev-id="ev_ebcc7264e3" className={labelCls}>
					Status
					<select data-ev-id="ev_18ac928076" value={form.domain_status} onChange={(e) => {setForm((f) => ({ ...f, domain_status: e.target.value }));setSaved(false);}} className={inputCls}>
						<option data-ev-id="ev_8a1e94267a" value="requested">Eingereicht</option>
						<option data-ev-id="ev_5871a09a9e" value="connecting">Wird verbunden</option>
						<option data-ev-id="ev_d93e842160" value="active">Aktiv</option>
						<option data-ev-id="ev_87fba07358" value="error">Fehler</option>
					</select>
				</label>
				<label data-ev-id="ev_89c0f66cf2" className={labelCls}>
					DNS-Ziel (IP oder Hostname)
					<input data-ev-id="ev_3768637586" value={form.domain_dns_target} onChange={(e) => {setForm((f) => ({ ...f, domain_dns_target: e.target.value }));setSaved(false);}} placeholder="z. B. 76.76.21.21" spellCheck={false} className={inputCls} />
				</label>
				<label data-ev-id="ev_8b106826aa" className={`${labelCls} sm:col-span-2`}>
					Hinweis an das Hotel (optional)
					<textarea data-ev-id="ev_24f1bac528" rows={2} value={form.domain_note} onChange={(e) => {setForm((f) => ({ ...f, domain_note: e.target.value }));setSaved(false);}} maxLength={600} className={`${inputCls} resize-y`} />
				</label>
			</div>

			{dns &&
      <div data-ev-id="ev_69f0aee29f" aria-live="polite" className="rounded-md bg-muted px-4 py-3 text-sm">
					{dns.length === 0 ? <p data-ev-id="ev_2b470d2491">Keine A-/CNAME-Einträge gefunden.</p> : <ul data-ev-id="ev_4a933055e1" className="flex flex-col gap-1">{dns.map((r) => <li data-ev-id="ev_bb30a40a01" key={r}><code data-ev-id="ev_275e43a7d8" className="break-all">{r}</code></li>)}</ul>}
					{matches === true && <p data-ev-id="ev_66973b983e" className="mt-2 font-medium text-primary">Zeigt auf das hinterlegte Ziel.</p>}
					{matches === false && <p data-ev-id="ev_75f37745c0" className="mt-2 font-medium text-red-700">Zeigt noch nicht auf das hinterlegte Ziel.</p>}
				</div>
      }

			<ErrorNote message={error} />
			<div data-ev-id="ev_464a459712" className="flex flex-wrap items-center gap-2">
				<button data-ev-id="ev_98dec366cf" type="submit" disabled={busy} className={btnPrimary}>
					{busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />} Speichern
				</button>
				<button data-ev-id="ev_a63593b668" type="button" onClick={check} disabled={checking} className={btnSecondary}>
					{checking ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Search className="h-4 w-4" aria-hidden="true" />} DNS prüfen
				</button>
				{property.domain_status === 'active' &&
        <a data-ev-id="ev_9c76994c03" href={`https://${domain}`} target="_blank" rel="noopener" className={btnSecondary}>
						Öffnen <ExternalLink className="h-4 w-4" aria-hidden="true" />
					</a>
        }
				<button data-ev-id="ev_1556cf7c77" type="button" onClick={pushDns} disabled={dnsBusy} className={btnSecondary}>
					{dnsBusy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Server className="h-4 w-4" aria-hidden="true" />} DNS bei Hostinger setzen
				</button>
				{dnsInfo && <span data-ev-id="ev_cc7927dfef" role="status" className="text-sm font-medium text-primary">{dnsInfo}</span>}
				{saved && <span data-ev-id="ev_fbf97680b3" role="status" className="text-sm font-medium text-primary">Gespeichert</span>}
			</div>
		</form>);

}

export function DomainRequests({ properties, owners, onUpdated }: OperatorPanelProps) {
  const list = properties.filter((p) => p.custom_domain).sort((a, b) => (ORDER[a.domain_status] ?? 9) - (ORDER[b.domain_status] ?? 9));

  return (
    <div data-ev-id="ev_913b4796f2" className="flex flex-col gap-5">
			<div data-ev-id="ev_bd504c8e8d" className={`${cardCls} p-5 text-sm text-ink/80`}>
				<p data-ev-id="ev_e9c33c31cf" className="font-semibold text-ink">Ablauf</p>
				<ol data-ev-id="ev_a05c4dd000" className="mt-2 list-decimal pl-5 leading-relaxed">
					<li data-ev-id="ev_5e7eb411f5">Wunsch-Domain des Hotels unten bei Hostinger prüfen und kaufen – sie wird dem Hotel direkt zugeordnet.</li>
					<li data-ev-id="ev_9ecf46655e">Domain im Studio unter <strong data-ev-id="ev_82b494205b">Settings → Domains</strong> verbinden und das angezeigte DNS-Ziel übernehmen.</li>
					<li data-ev-id="ev_63e1cac77f">DNS-Ziel in der Domain-Karte eintragen und „DNS bei Hostinger setzen“ klicken.</li>
					<li data-ev-id="ev_003efff2c6">Wenn „DNS prüfen“ passt und die Seite erreichbar ist: Status „Aktiv“.</li>
				</ol>
			</div>
			{properties.length > 0 && <SubdomainPanel properties={properties} onUpdated={onUpdated} />}
			{properties.length > 0 && <HostingerSearch properties={properties} onUpdated={onUpdated} />}
			{list.length === 0 ?
      <p data-ev-id="ev_5e1cdd7dae" className={`${cardCls} p-10 text-center text-muted-foreground`}>Noch keine Domain-Anfragen.</p> :

      list.map((p) => <DomainCard key={`${p.id}-${p.updated_at}`} property={p} owner={owners[p.owner_id]?.email} onUpdated={onUpdated} />)
      }
		</div>);

}