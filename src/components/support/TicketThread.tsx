import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Send } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/helpers';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { ErrorNote, Spinner } from '@/components/ui-bits';
import { btnPrimary, btnSecondary, inputCls } from '@/lib/ui';

import { TICKET_CATEGORIES, TICKET_STATUS } from '@/lib/support';

export function TicketStatus({ status }: {status: string;}) {
  const s = TICKET_STATUS[status] ?? TICKET_STATUS.open;
  return <span data-ev-id="ev_5c1b3137bc" className={`inline-flex items-center rounded px-2 py-0.5 text-xs font-semibold whitespace-nowrap ring-1 ring-inset ${s.cls}`}>{s.label}</span>;
}

/** Message history of a support ticket with reply box (company or operator side). */
export function TicketThread({ ticket, role, onChanged }: {ticket: Tables<'support_tickets'>;role: 'company' | 'operator';onChanged: () => void;}) {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Tables<'support_messages'>[]>([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!supabase) return;
    const { data } = await supabase.from('support_messages').select('*').eq('ticket_id', ticket.id).order('created_at');
    setMessages(data ?? []);
    setLoading(false);
  }, [ticket.id]);

  useEffect(() => {
    setLoading(true);
    load();
  }, [load]);

  async function send(e: FormEvent) {
    e.preventDefault();
    if (!supabase || !user || !text.trim()) return;
    setBusy(true);
    setError(null);
    const { error: err } = await supabase.from('support_messages').insert({ ticket_id: ticket.id, sender_id: user.id, sender_role: role, body: text.trim() });
    setBusy(false);
    if (err) return setError(err.message);
    setText('');
    load();
    onChanged();
  }

  async function setStatus(status: 'open' | 'closed') {
    if (!supabase) return;
    const { error: err } = await supabase.from('support_tickets').update({ status }).eq('id', ticket.id);
    if (err) return setError(err.message);
    onChanged();
  }

  return (
    <div data-ev-id="ev_e4222c9f65" className="flex flex-col gap-4">
			<div data-ev-id="ev_6fa6119a47" className="flex flex-wrap items-start justify-between gap-3">
				<div data-ev-id="ev_3c492ab8cb" className="min-w-0">
					<h3 data-ev-id="ev_8e79cc439b" className="font-heading text-lg font-semibold text-balance">{ticket.subject}</h3>
					<p data-ev-id="ev_60acef9d51" className="mt-0.5 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
						<TicketStatus status={ticket.status} /> {TICKET_CATEGORIES[ticket.category] ?? ticket.category} · {new Date(ticket.created_at).toLocaleString('de-DE')}
					</p>
				</div>
				{ticket.status === 'closed' ?
        <button data-ev-id="ev_0fa446fb0b" type="button" onClick={() => setStatus('open')} className={btnSecondary}>
						Wieder öffnen
					</button> :

        <button data-ev-id="ev_693ba4fdbc" type="button" onClick={() => setStatus('closed')} className={btnSecondary}>
						Ticket schließen
					</button>
        }
			</div>
			{loading ?
      <Spinner /> :

      <ol data-ev-id="ev_033885addd" className="flex flex-col gap-3">
					{messages.map((m) => {
          const mine = m.sender_role === role;
          return (
            <li data-ev-id="ev_c05d1932ea" key={m.id} className={`max-w-[85%] rounded-lg px-4 py-3 text-sm ${mine ? 'self-end bg-primary text-primary-foreground' : 'self-start border border-border bg-white'}`}>
								<p data-ev-id="ev_32aff25858" className={`mb-1 text-xs font-semibold ${mine ? 'text-primary-foreground/80' : 'text-muted-foreground'}`}>
									{m.sender_role === 'operator' ? 'DineStays Support' : 'Unternehmen'} · {new Date(m.created_at).toLocaleString('de-DE')}
								</p>
								<p data-ev-id="ev_deacdfce7d" className="whitespace-pre-line break-words">{m.body}</p>
							</li>);

        })}
				</ol>
      }
			<form data-ev-id="ev_755b70808f" onSubmit={send} className="flex flex-col gap-3">
				<label data-ev-id="ev_df8c25ff8c" className="sr-only" htmlFor={`reply-${ticket.id}`}>
					Antwort
				</label>
				<textarea data-ev-id="ev_7b94708f2c" id={`reply-${ticket.id}`} rows={4} maxLength={5000} value={text} onChange={(e) => setText(e.target.value)} placeholder="Ihre Nachricht …" className={`${inputCls} mt-0 resize-y`} />
				<ErrorNote message={error} />
				<button data-ev-id="ev_5ff63ffc48" type="submit" disabled={busy || !text.trim()} className={`${btnPrimary} self-end`}>
					<Send className="h-4 w-4" aria-hidden="true" /> {busy ? 'Wird gesendet …' : 'Senden'}
				</button>
			</form>
		</div>);

}