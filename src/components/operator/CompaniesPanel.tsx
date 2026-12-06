import { useEffect, useState } from 'react';
import { Ban, Loader2, LockOpen, Search } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { ErrorNote, Spinner } from '@/components/ui-bits';
import { btnGhost, btnPrimary, btnSecondary, cardCls, inputCls, labelCls } from '@/lib/ui';
import { functionError } from '@/lib/notify';
import { Pill, type Property } from '@/components/operator/types';

interface Company {
  id: string;
  email: string | null;
  full_name: string | null;
  created_at: string;
}
interface Suspension {
  user_id: string;
  reason: string | null;
  created_at: string;
}

const dateFmt = new Intl.DateTimeFormat('de-DE', { dateStyle: 'medium', timeStyle: 'short' });

export function CompaniesPanel({ properties, onPropertiesChanged }: {properties: Property[];onPropertiesChanged: (ownerId: string, suspended: boolean) => void;}) {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [suspensions, setSuspensions] = useState<Record<string, Suspension>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [locking, setLocking] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase) return;
    const db = supabase;
    (async () => {
      const [{ data: roles, error: rErr }, { data: susp }] = await Promise.all([
      db.from('user_roles').select('user_id').eq('role', 'company'),
      db.from('company_suspensions').select('user_id, reason, created_at')]
      );
      if (rErr) setError(rErr.message);
      const ids = (roles ?? []).map((r) => r.user_id);
      if (ids.length) {
        const { data: profiles } = await db.from('profiles').select('id, email, full_name, created_at').in('id', ids).order('created_at', { ascending: false });
        setCompanies(profiles ?? []);
      }
      setSuspensions(Object.fromEntries((susp ?? []).map((s) => [s.user_id, s])));
      setLoading(false);
    })();
  }, []);

  async function run(userId: string, action: 'lock' | 'unlock') {
    if (!supabase) return;
    if (action === 'unlock' && !window.confirm('Unternehmen entsperren? Login und Hotelseiten werden wieder freigegeben.')) return;
    setBusy(userId);
    setError(null);
    const { error: err } = await supabase.functions.invoke('company-admin', { body: { action, user_id: userId, reason } });
    setBusy(null);
    if (err) return setError(await functionError(err, 'Die Aktion ist fehlgeschlagen.'));
    setSuspensions((s) => {
      const next = { ...s };
      if (action === 'lock') next[userId] = { user_id: userId, reason: reason.trim() || null, created_at: new Date().toISOString() };else
      delete next[userId];
      return next;
    });
    onPropertiesChanged(userId, action === 'lock');
    setLocking(null);
    setReason('');
  }

  if (loading) return <div data-ev-id="ev_a41bef19dd" className="flex justify-center py-16"><Spinner /></div>;

  const q = query.trim().toLowerCase();
  const list = companies.filter((c) => {
    if (!q) return true;
    const hotels = properties.filter((p) => p.owner_id === c.id).map((p) => p.name).join(' ');
    return `${c.email ?? ''} ${c.full_name ?? ''} ${hotels}`.toLowerCase().includes(q);
  });

  return (
    <div data-ev-id="ev_58045dad4f" className="flex flex-col gap-5">
			<div data-ev-id="ev_1d66d6c7c9" className={`${cardCls} flex flex-col gap-3 p-5 text-sm text-ink/80`}>
				<p data-ev-id="ev_29514a3ffa">
					<strong data-ev-id="ev_9ab96c5c36" className="text-ink">Sperren</strong> blockiert sofort den Login des Unternehmens und nimmt alle seine Hotelseiten offline. Neue Buchungen sind dann nicht mehr möglich; bestehende Buchungen bleiben gespeichert. Jede Sperre wird im Protokoll festgehalten.
				</p>
				<label data-ev-id="ev_96b2f9045c" className={`${labelCls} max-w-md`}>
					Suchen
					<span data-ev-id="ev_0bdf775d91" className="relative block">
						<Search className="pointer-events-none absolute top-1/2 left-3 mt-0.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
						<input data-ev-id="ev_bc24e246fc" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="E-Mail, Name oder Hotel" className={`${inputCls} pl-9`} />
					</span>
				</label>
			</div>
			<ErrorNote message={error} />

			{list.length === 0 ?
      <p data-ev-id="ev_083fa30d6d" className={`${cardCls} p-10 text-center text-muted-foreground`}>Keine Unternehmen gefunden.</p> :

      <ul data-ev-id="ev_7ff69d0186" className="flex flex-col gap-3">
					{list.map((c) => {
          const hotels = properties.filter((p) => p.owner_id === c.id);
          const s = suspensions[c.id];
          return (
            <li data-ev-id="ev_5b85045f26" key={c.id} className={`${cardCls} flex flex-col gap-4 p-5 ${s ? 'border-red-200' : ''}`}>
								<div data-ev-id="ev_f3c2a15c78" className="flex flex-wrap items-start justify-between gap-3">
									<div data-ev-id="ev_66aee238be" className="min-w-0">
										<p data-ev-id="ev_74de9f9d0a" className="font-heading text-lg font-semibold break-all">{c.full_name || c.email}</p>
										<p data-ev-id="ev_07627b8aab" className="text-sm break-all text-muted-foreground">{c.email} · registriert {dateFmt.format(new Date(c.created_at))}</p>
										<p data-ev-id="ev_f232866194" className="mt-1 text-sm">
											{hotels.length ? hotels.map((h) => h.name).join(', ') : <span data-ev-id="ev_6dfb965b98" className="text-muted-foreground">Noch kein Hotel angelegt</span>}
										</p>
									</div>
									{s ?
                <Pill label="Gesperrt" className="bg-red-50 text-red-800 ring-red-200" /> :
                <Pill label="Aktiv" className="bg-primary/10 text-primary ring-primary/30" />
                }
								</div>

								{s &&
              <p data-ev-id="ev_1dad7d19e1" className="rounded-md bg-red-50 px-4 py-3 text-sm text-red-800">
										Gesperrt seit {dateFmt.format(new Date(s.created_at))}
										{s.reason ? ` – ${s.reason}` : ''}
									</p>
              }

								{locking === c.id ?
              <div data-ev-id="ev_261a4a49f8" className="flex flex-col gap-3 rounded-md border border-border p-4">
										<label data-ev-id="ev_1e15d9c65c" className={labelCls}>
											Grund der Sperre (intern, optional)
											<textarea data-ev-id="ev_23d3fe5f8d" rows={2} maxLength={1000} value={reason} onChange={(e) => setReason(e.target.value)} className={`${inputCls} resize-y`} />
										</label>
										<div data-ev-id="ev_db2e59022e" className="flex flex-wrap gap-2">
											<button data-ev-id="ev_74a18d851e" type="button" onClick={() => run(c.id, 'lock')} disabled={busy === c.id} className={`${btnPrimary} bg-red-700 hover:bg-red-800`}>
												{busy === c.id ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Ban className="h-4 w-4" aria-hidden="true" />} Jetzt sperren
											</button>
											<button data-ev-id="ev_9c48c3ddf7" type="button" onClick={() => {setLocking(null);setReason('');}} className={btnGhost}>Abbrechen</button>
										</div>
									</div> :
              s ?
              <div data-ev-id="ev_2feb4b7d24">
										<button data-ev-id="ev_f410d43fa3" type="button" onClick={() => run(c.id, 'unlock')} disabled={busy === c.id} className={btnSecondary}>
											{busy === c.id ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <LockOpen className="h-4 w-4" aria-hidden="true" />} Entsperren
										</button>
									</div> :

              <div data-ev-id="ev_fc4c9817d7">
										<button data-ev-id="ev_c9e6977af1" type="button" onClick={() => setLocking(c.id)} className={`${btnSecondary} text-red-700`}>
											<Ban className="h-4 w-4" aria-hidden="true" /> Unternehmen sperren
										</button>
									</div>
              }
							</li>);

        })}
				</ul>
      }
		</div>);

}