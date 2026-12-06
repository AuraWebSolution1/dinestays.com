import { useCallback, useEffect, useState } from 'react';
import { Download, FileText, RefreshCw } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/helpers';
import { supabase } from '@/integrations/supabase/client';
import { ErrorNote, Spinner } from '@/components/ui-bits';
import { btnSecondary, cardCls, inputCls, labelCls } from '@/lib/ui';
import { ACTION_LABEL, ENTITY_LABEL } from '@/lib/audit';

type Log = Tables<'audit_logs'>;
const dateFmt = new Intl.DateTimeFormat('de-DE', { dateStyle: 'short', timeStyle: 'medium' });
const today = () => new Date().toISOString().slice(0, 10);
const daysAgo = (n: number) => new Date(Date.now() - n * 86400000).toISOString().slice(0, 10);

function describe(l: Log): string {
  const d = (l.details ?? {}) as Record<string, unknown>;
  const parts: string[] = [];
  if (d.label) parts.push(String(d.label));
  if (d.old_status && d.status && d.old_status !== d.status) parts.push(`Status ${d.old_status} → ${d.status}`);else
  if (d.status && l.action !== 'update') parts.push(`Status ${d.status}`);
  if (Array.isArray(d.changed) && d.changed.length) parts.push(`Felder: ${d.changed.join(', ')}`);
  if (d.reason) parts.push(`Grund: ${d.reason}`);
  return parts.join(' · ');
}

function download(name: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

export function AuditLogPanel() {
  const [logs, setLogs] = useState<Log[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [from, setFrom] = useState(daysAgo(7));
  const [to, setTo] = useState(today());
  const [entity, setEntity] = useState('');
  const [query, setQuery] = useState('');

  const load = useCallback(async () => {
    if (!supabase) return;
    setLoading(true);
    setError(null);
    let q = supabase.
    from('audit_logs').
    select('*').
    gte('created_at', `${from}T00:00:00`).
    lte('created_at', `${to}T23:59:59.999`).
    order('created_at', { ascending: false }).
    limit(2000);
    if (entity) q = q.eq('entity', entity);
    const { data, error: err } = await q;
    if (err) setError(err.message);
    setLogs(data ?? []);
    setLoading(false);
  }, [from, to, entity]);

  useEffect(() => {
    load();
  }, [load]);

  const s = query.trim().toLowerCase();
  const shown = s ? logs.filter((l) => `${l.actor_email ?? ''} ${describe(l)} ${l.entity_id ?? ''}`.toLowerCase().includes(s)) : logs;

  function exportLog() {
    const lines = shown.map((l) => [new Date(l.created_at).toISOString(), (ACTION_LABEL[l.action] ?? l.action).toUpperCase(), ENTITY_LABEL[l.entity] ?? l.entity, l.entity_id ?? '-', l.actor_email ?? 'System', describe(l)].join(' | '));
    download(`dinestays-protokoll_${from}_${to}.log`, `# DineStays Plattform-Protokoll ${from} bis ${to}\n# Erstellt ${new Date().toISOString()}\n${lines.join('\n')}\n`, 'text/plain;charset=utf-8');
  }

  function exportCsv() {
    const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const rows = [['Zeitpunkt', 'Aktion', 'Bereich', 'ID', 'Benutzer', 'Details', 'Rohdaten']].concat(
      shown.map((l) => [new Date(l.created_at).toISOString(), ACTION_LABEL[l.action] ?? l.action, ENTITY_LABEL[l.entity] ?? l.entity, l.entity_id ?? '', l.actor_email ?? 'System', describe(l), JSON.stringify(l.details)])
    );
    download(`dinestays-protokoll_${from}_${to}.csv`, '\uFEFF' + rows.map((r) => r.map(esc).join(';')).join('\n'), 'text/csv;charset=utf-8');
  }

  return (
    <div data-ev-id="ev_851b8bc944" className="flex flex-col gap-5">
			<div data-ev-id="ev_7fe3eca2ec" className={`${cardCls} flex flex-col gap-4 p-5`}>
				<p data-ev-id="ev_dddfa369f5" className="text-sm text-ink/80">
					Alle Änderungen an Hotels, Buchungen, Steuerdaten, Zimmern, Rechnungen, Domains, Sperren und Rechtsseiten sowie jeder Login werden automatisch aufgezeichnet. Einträge können nicht geändert oder gelöscht werden.
				</p>
				<div data-ev-id="ev_2006667fdd" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
					<label data-ev-id="ev_1f7c385cc0" className={labelCls}>
						Von
						<input data-ev-id="ev_a17ef1c6d0" type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} className={inputCls} />
					</label>
					<label data-ev-id="ev_979e94d383" className={labelCls}>
						Bis
						<input data-ev-id="ev_58cdb89260" type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} className={inputCls} />
					</label>
					<label data-ev-id="ev_7f838f129c" className={labelCls}>
						Bereich
						<select data-ev-id="ev_497efd2d5a" value={entity} onChange={(e) => setEntity(e.target.value)} className={inputCls}>
							<option data-ev-id="ev_d03590570d" value="">Alle Bereiche</option>
							{Object.entries(ENTITY_LABEL).map(([k, v]) => <option data-ev-id="ev_1a255b7650" key={k} value={k}>{v}</option>)}
						</select>
					</label>
					<label data-ev-id="ev_0d084ea026" className={labelCls}>
						Suche
						<input data-ev-id="ev_9683b61e28" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="E-Mail, Name, Status" className={inputCls} />
					</label>
				</div>
				<div data-ev-id="ev_70d33ff3da" className="flex flex-wrap gap-2">
					<button data-ev-id="ev_59485ad800" type="button" onClick={load} disabled={loading} className={btnSecondary}>
						<RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" /> Aktualisieren
					</button>
					<button data-ev-id="ev_649b9b740c" type="button" onClick={exportLog} disabled={!shown.length} className={btnSecondary}>
						<FileText className="h-4 w-4" aria-hidden="true" /> Logdatei (.log)
					</button>
					<button data-ev-id="ev_b7022d5e9f" type="button" onClick={exportCsv} disabled={!shown.length} className={btnSecondary}>
						<Download className="h-4 w-4" aria-hidden="true" /> Excel/CSV
					</button>
				</div>
			</div>
			<ErrorNote message={error} />

			{loading ?
      <div data-ev-id="ev_df66b3b7bc" className="flex justify-center py-16"><Spinner /></div> :
      shown.length === 0 ?
      <p data-ev-id="ev_156b2a92df" className={`${cardCls} p-10 text-center text-muted-foreground`}>Keine Einträge im gewählten Zeitraum.</p> :

      <div data-ev-id="ev_302c834b9a" className={`${cardCls} overflow-x-auto`}>
					<table data-ev-id="ev_a64f0e75d2" className="w-full min-w-[46rem] text-left text-sm">
						<thead data-ev-id="ev_41b36bbfed" className="border-b border-border bg-muted text-xs text-muted-foreground">
							<tr data-ev-id="ev_8a91c1d53c">
								<th data-ev-id="ev_ad9c6d8aca" scope="col" className="px-4 py-2.5 font-semibold">Zeitpunkt</th>
								<th data-ev-id="ev_defe22a1cc" scope="col" className="px-4 py-2.5 font-semibold">Aktion</th>
								<th data-ev-id="ev_ecc1501d12" scope="col" className="px-4 py-2.5 font-semibold">Bereich</th>
								<th data-ev-id="ev_5d31da2884" scope="col" className="px-4 py-2.5 font-semibold">Benutzer</th>
								<th data-ev-id="ev_4865bef462" scope="col" className="px-4 py-2.5 font-semibold">Details</th>
							</tr>
						</thead>
						<tbody data-ev-id="ev_1b7dd60747" className="divide-y divide-border">
							{shown.map((l) =>
            <tr data-ev-id="ev_bfa990d294" key={l.id} className="align-top">
									<td data-ev-id="ev_d79e2a7288" className="px-4 py-2.5 whitespace-nowrap text-muted-foreground">{dateFmt.format(new Date(l.created_at))}</td>
									<td data-ev-id="ev_98c7136b91" className="px-4 py-2.5 font-medium whitespace-nowrap">{ACTION_LABEL[l.action] ?? l.action}</td>
									<td data-ev-id="ev_82ee8061e8" className="px-4 py-2.5 whitespace-nowrap">{ENTITY_LABEL[l.entity] ?? l.entity}</td>
									<td data-ev-id="ev_3d0b9ead72" className="px-4 py-2.5 break-all">{l.actor_email ?? 'System'}</td>
									<td data-ev-id="ev_a5a5378b11" className="px-4 py-2.5 break-words text-ink/80">{describe(l) || '–'}</td>
								</tr>
            )}
						</tbody>
					</table>
					{logs.length >= 2000 && <p data-ev-id="ev_cb94b7bb63" className="border-t border-border px-4 py-2.5 text-xs text-muted-foreground">Es werden die neuesten 2.000 Einträge angezeigt. Zeitraum eingrenzen für ältere Einträge.</p>}
				</div>
      }
		</div>);

}