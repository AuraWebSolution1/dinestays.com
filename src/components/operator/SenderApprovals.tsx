import { useState } from 'react';
import { BadgeCheck, CheckCircle2, Loader2, Mail, Search, XCircle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { ErrorNote } from '@/components/ui-bits';
import { btnGhost, btnPrimary, btnSecondary, cardCls } from '@/lib/ui';
import { emailDomain } from '@/lib/domains';
import { checkMailDns, type MailDnsCheck } from '@/lib/dns-check';
import { Pill, type OperatorPanelProps, type Property } from '@/components/operator/types';

function CheckItem({ ok, label }: {ok: boolean;label: string;}) {
  return (
    <li data-ev-id="ev_f23aa24709" className={`flex items-center gap-1.5 ${ok ? 'text-primary' : 'text-red-700'}`}>
			{ok ? <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> : <XCircle className="h-4 w-4" aria-hidden="true" />}
			{label} {ok ? 'gefunden' : 'fehlt'}
		</li>);

}

function SenderRow({ property, owner, onUpdated }: {property: Property;owner?: string | null;onUpdated: (p: Property) => void;}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [dns, setDns] = useState<MailDnsCheck | null>(null);
  const domain = emailDomain(property.sender_email ?? '');

  async function setVerified(v: boolean) {
    if (!supabase) return;
    if (v && dns && !(dns.spf && dns.dkim) && !window.confirm('SPF oder DKIM wurden nicht gefunden. Trotzdem freischalten?')) return;
    setBusy(true);
    setError(null);
    const { data, error: err } = await supabase.from('properties').update({ sender_verified: v }).eq('id', property.id).select().single();
    setBusy(false);
    if (err) return setError(err.message);
    if (data) onUpdated(data);
  }

  async function check() {
    setChecking(true);
    setDns(await checkMailDns(domain));
    setChecking(false);
  }

  return (
    <li data-ev-id="ev_375596e6b5" className={`${cardCls} flex flex-col gap-4 p-5`}>
			<div data-ev-id="ev_2317cf644c" className="flex flex-wrap items-start justify-between gap-3">
				<div data-ev-id="ev_e6e8726476" className="min-w-0">
					<p data-ev-id="ev_3d8272b23d" className="flex items-center gap-2 font-heading text-lg font-semibold break-all">
						<Mail className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" /> {property.sender_email}
					</p>
					<p data-ev-id="ev_1690728ef8" className="mt-0.5 text-sm text-muted-foreground">
						{property.name}
						{owner ? ` · ${owner}` : ''}
					</p>
				</div>
				{property.sender_verified ?
        <Pill label="Freigeschaltet" className="bg-primary/10 text-primary ring-primary/30" /> :

        <Pill label="Wartet auf Prüfung" className="bg-amber-50 text-amber-900 ring-amber-300" />
        }
			</div>

			{dns &&
      <div data-ev-id="ev_f6d79ceae1" aria-live="polite" className="rounded-md bg-muted px-4 py-3 text-sm">
					{dns.error ?
        <p data-ev-id="ev_e7fad6ca89" className="text-red-700">{dns.error}</p> :

        <ul data-ev-id="ev_7688c440a4" className="flex flex-wrap gap-x-5 gap-y-1 font-medium">
							<CheckItem ok={dns.spf} label="SPF" />
							<CheckItem ok={dns.dkim} label="DKIM" />
							<CheckItem ok={dns.dmarc} label="DMARC" />
						</ul>
        }
				</div>
      }

			<ErrorNote message={error} />
			<div data-ev-id="ev_d7493c5622" className="flex flex-wrap gap-2">
				<button data-ev-id="ev_689b6cb5c8" type="button" onClick={check} disabled={checking} className={btnSecondary}>
					{checking ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Search className="h-4 w-4" aria-hidden="true" />} DNS von {domain} prüfen
				</button>
				{property.sender_verified ?
        <button data-ev-id="ev_cea96ba6a2" type="button" onClick={() => setVerified(false)} disabled={busy} className={btnGhost}>
						Freigabe zurücknehmen
					</button> :

        <button data-ev-id="ev_121a497be7" type="button" onClick={() => setVerified(true)} disabled={busy} className={btnPrimary}>
						{busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <BadgeCheck className="h-4 w-4" aria-hidden="true" />} Freischalten
					</button>
        }
			</div>
		</li>);

}

export function SenderApprovals({ properties, owners, onUpdated }: OperatorPanelProps) {
  const list = properties.filter((p) => p.sender_email).sort((a, b) => Number(a.sender_verified) - Number(b.sender_verified));

  return (
    <div data-ev-id="ev_0367de19a9" className="flex flex-col gap-5">
			<p data-ev-id="ev_f0dd626aa2" className={`${cardCls} p-5 text-sm text-ink/80`}>
				Freigeschaltete Adressen werden als Absender für alle E-Mails des Hotels verwendet. Nur freischalten, wenn SPF und DKIM korrekt gesetzt sind – sonst landen E-Mails im Spam oder werden abgelehnt.
			</p>
			{list.length === 0 ?
      <p data-ev-id="ev_9f28668a65" className={`${cardCls} p-10 text-center text-muted-foreground`}>Noch keine Absenderadressen eingereicht.</p> :

      <ul data-ev-id="ev_e112021aee" className="flex flex-col gap-4">
					{list.map((p) => <SenderRow key={p.id} property={p} owner={owners[p.owner_id]?.email} onUpdated={onUpdated} />)}
				</ul>
      }
		</div>);

}