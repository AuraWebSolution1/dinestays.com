import { useCallback, useEffect, useState } from 'react';
import { LifeBuoy } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/helpers';
import { supabase } from '@/integrations/supabase/client';
import { Spinner } from '@/components/ui-bits';
import { TicketStatus, TicketThread } from '@/components/support/TicketThread';
import { TICKET_CATEGORIES } from '@/lib/support';
import { cardCls } from '@/lib/ui';
import type { OperatorPanelProps } from '@/components/operator/types';

type Filter = 'open' | 'answered' | 'closed' | 'all';

/** Operator inbox for company support tickets. */
export function SupportTicketsPanel({ properties, owners }: OperatorPanelProps) {
  const [tickets, setTickets] = useState<Tables<'support_tickets'>[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<Filter>('open');
  const [selected, setSelected] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!supabase) return;
    const { data } = await supabase.from('support_tickets').select('*').order('updated_at', { ascending: false });
    setTickets(data ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const list = filter === 'all' ? tickets : tickets.filter((t) => t.status === filter);
  const current = tickets.find((t) => t.id === selected) ?? null;
  const hotel = (id: string | null) => properties.find((p) => p.id === id)?.name ?? '–';
  const count = (s: Filter) => s === 'all' ? tickets.length : tickets.filter((t) => t.status === s).length;

  return (
    <section data-ev-id="ev_8c83b54a92" className={`${cardCls} flex flex-col gap-5 p-6`}>
			<div data-ev-id="ev_3068393d5d" className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
				<h2 data-ev-id="ev_53e88d8695" className="flex items-center gap-2 font-heading text-lg font-semibold">
					<LifeBuoy className="h-5 w-5 text-primary" aria-hidden="true" /> Support-Tickets der Unternehmen
				</h2>
				<div data-ev-id="ev_f4d138200e" className="flex flex-wrap gap-1 rounded-lg bg-muted p-1" role="tablist">
					{(['open', 'answered', 'closed', 'all'] as Filter[]).map((f) =>
          <button data-ev-id="ev_eab1350a69"
          key={f}
          type="button"
          role="tab"
          aria-selected={filter === f}
          onClick={() => setFilter(f)}
          className={`min-h-9 rounded-md px-3 text-sm font-medium ${filter === f ? 'bg-white text-ink shadow-sm' : 'text-muted-foreground hover:text-ink'}`}>
            
							{{ open: 'Offen', answered: 'Beantwortet', closed: 'Geschlossen', all: 'Alle' }[f]} ({count(f)})
						</button>
          )}
				</div>
			</div>
			{loading ?
      <Spinner /> :

      <div data-ev-id="ev_675e425bff" className="grid gap-5 lg:grid-cols-[20rem_1fr]">
					<ul data-ev-id="ev_a2dff0d0da" className="flex flex-col gap-2">
						{list.length === 0 && <li data-ev-id="ev_ed9c5130f1" className="rounded-lg border border-dashed border-border p-4 text-center text-sm text-muted-foreground">Keine Tickets.</li>}
						{list.map((t) =>
          <li data-ev-id="ev_950e9a7bd9" key={t.id}>
								<button data-ev-id="ev_c93dbb5337"
            type="button"
            onClick={() => setSelected(t.id)}
            className={`flex w-full flex-col gap-1 rounded-lg border p-3 text-left transition ${selected === t.id ? 'border-primary bg-secondary/60' : 'border-border hover:bg-muted'}`}>
              
									<span data-ev-id="ev_3c8e2d291d" className="line-clamp-1 font-medium">{t.subject}</span>
									<span data-ev-id="ev_06f9672391" className="text-xs text-muted-foreground">
										{hotel(t.property_id)} · {owners[t.owner_id]?.email ?? 'Unbekannt'}
									</span>
									<span data-ev-id="ev_8b172332a2" className="flex items-center gap-2 text-xs text-muted-foreground">
										<TicketStatus status={t.status} /> {TICKET_CATEGORIES[t.category]} · {new Date(t.updated_at).toLocaleDateString('de-DE')}
									</span>
								</button>
							</li>
          )}
					</ul>
					<div data-ev-id="ev_606b555fce" className="rounded-lg border border-border p-4">
						{current ? <TicketThread key={current.id} ticket={current} role="operator" onChanged={load} /> : <p data-ev-id="ev_53cba3dd6f" className="text-sm text-muted-foreground">Wählen Sie ein Ticket aus.</p>}
					</div>
				</div>
      }
		</section>);

}