import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Tables } from '@/integrations/supabase/helpers';
import { supabase } from '@/integrations/supabase/client';
import { notify } from '@/lib/notify';
import { useAuth } from '@/contexts/AuthContext';
import { ErrorNote, Spinner } from '@/components/ui-bits';
import { MessageThread } from '@/components/MessageThread';
import { cardCls } from '@/lib/ui';
import { formatDateTime } from '@/lib/format';

type Message = Tables<'messages'>;

interface Thread {
  guestId: string;
  guestName: string;
  guestEmail: string;
  messages: Message[];
  last: Message;
}

export function MessagesPanel({ property }: {property: Tables<'properties'>;}) {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!supabase) return;
    const { data, error: err } = await supabase.
    from('messages').
    select('*').
    eq('property_id', property.id).
    order('created_at', { ascending: true });
    if (err) setError(err.message);else
    setMessages(data ?? []);
    setLoading(false);
  }, [property.id]);

  useEffect(() => {
    load();
  }, [load]);

  const threads = useMemo(() => {
    const map = new Map<string, Thread>();
    for (const m of messages) {
      const t = map.get(m.guest_id);
      if (t) {
        t.messages.push(m);
        t.last = m;
        if (!t.guestName && m.guest_name) t.guestName = m.guest_name;
        if (!t.guestEmail && m.guest_email) t.guestEmail = m.guest_email;
      } else {
        map.set(m.guest_id, { guestId: m.guest_id, guestName: m.guest_name ?? '', guestEmail: m.guest_email ?? '', messages: [m], last: m });
      }
    }
    return [...map.values()].sort((a, b) => b.last.created_at.localeCompare(a.last.created_at));
  }, [messages]);

  const active = threads.find((t) => t.guestId === selected) ?? threads[0];

  async function send(body: string) {
    if (!supabase || !user || !active) return 'Nicht verbunden.';
    const { data, error: err } = await supabase.
    from('messages').
    insert({
      property_id: property.id,
      guest_id: active.guestId,
      sender_id: user.id,
      sender_role: 'company',
      guest_name: active.guestName,
      guest_email: active.guestEmail,
      body
    }).
    select().
    single();
    if (err) return err.message;
    if (data) {
      setMessages((list) => [...list, data]);
      notify('message', data.id);
    }
    return null;
  }

  if (loading) {
    return (
      <div data-ev-id="ev_00e067f8b6" className="flex justify-center p-10">
				<Spinner />
			</div>);

  }

  if (threads.length === 0) {
    return (
      <div data-ev-id="ev_2673b47b5f" className={`${cardCls} p-10 text-center text-muted-foreground`}>
				<ErrorNote message={error} />
				Noch keine Nachrichten. Gäste können Sie über das Kontaktformular auf Ihrer Hotelseite erreichen.
			</div>);

  }

  return (
    <div data-ev-id="ev_861944ceb6" className="grid gap-6 lg:grid-cols-[20rem_1fr]">
			<div data-ev-id="ev_3eb1d2c667" className={`${cardCls} overflow-hidden`}>
				<ul data-ev-id="ev_71d0253b04" className="divide-y divide-border">
					{threads.map((t) => {
            const isActive = t.guestId === active?.guestId;
            return (
              <li data-ev-id="ev_689d8d41b0" key={t.guestId}>
								<button data-ev-id="ev_8e4e863094"
                type="button"
                onClick={() => setSelected(t.guestId)}
                aria-current={isActive}
                className={`flex w-full flex-col gap-0.5 px-5 py-4 text-left transition ${isActive ? 'bg-secondary' : 'hover:bg-muted'}`}>
                  
									<span data-ev-id="ev_e17880d2fa" className="flex items-center justify-between gap-2">
										<span data-ev-id="ev_dd78a24612" className="truncate font-semibold">{t.guestName || t.guestEmail || 'Gast'}</span>
										{t.last.sender_role === 'guest' && <span data-ev-id="ev_6779f6755f" className="h-2 w-2 shrink-0 rounded-full bg-accent" aria-label="Wartet auf Antwort" />}
									</span>
									<span data-ev-id="ev_3a55ad5c6e" className="truncate text-sm text-muted-foreground">{t.last.body}</span>
									<span data-ev-id="ev_6fed5fb66c" className="text-xs text-muted-foreground">{formatDateTime(t.last.created_at)}</span>
								</button>
							</li>);

          })}
				</ul>
			</div>
			{active &&
      <MessageThread
        title={active.guestName || 'Gast'}
        subtitle={active.guestEmail}
        messages={active.messages}
        viewer="company"
        onSend={send} />

      }
		</div>);

}