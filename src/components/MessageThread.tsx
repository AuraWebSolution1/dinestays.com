import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Send } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/helpers';
import { formatDateTime } from '@/lib/format';
import { btnPrimary, inputCls } from '@/lib/ui';
import { ErrorNote } from '@/components/ui-bits';

interface Props {
  title: string;
  subtitle?: string;
  messages: Tables<'messages'>[];
  viewer: 'guest' | 'company';
  onSend: (body: string) => Promise<string | null>;
}

export function MessageThread({ title, subtitle, messages, viewer, onSend }: Props) {
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages.length]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!body.trim()) return;
    setBusy(true);
    setError(null);
    const err = await onSend(body.trim());
    setBusy(false);
    if (err) setError(err);else
    setBody('');
  }

  return (
    <div data-ev-id="ev_ec355f3db9" className="flex h-full min-h-[28rem] flex-col rounded-xl border border-border bg-white">
			<div data-ev-id="ev_fbfdd376ab" className="border-b border-border px-5 py-4">
				<h2 data-ev-id="ev_6e463eaf9b" className="font-heading text-lg font-semibold">{title}</h2>
				{subtitle && <p data-ev-id="ev_8089f8e3a3" className="text-sm text-muted-foreground">{subtitle}</p>}
			</div>
			<div data-ev-id="ev_5dc726cc0e" ref={listRef} className="flex max-h-[28rem] flex-1 flex-col gap-3 overflow-y-auto p-5" aria-live="polite">
				{messages.length === 0 && <p data-ev-id="ev_f844abfafb" className="m-auto text-sm text-muted-foreground">Noch keine Nachrichten. Schreiben Sie die erste.</p>}
				{messages.map((m) => {
          const own = m.sender_role === viewer;
          return (
            <div data-ev-id="ev_02d8969ecb" key={m.id} className={`flex max-w-[85%] flex-col gap-1 ${own ? 'items-end self-end' : 'items-start self-start'}`}>
							<div data-ev-id="ev_8ed3325ea0" className={`rounded-lg px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${own ? 'bg-primary text-white' : 'bg-muted text-ink'}`}>
								{m.subject && <p data-ev-id="ev_6659f780eb" className="mb-1 font-semibold">{m.subject}</p>}
								{m.body}
							</div>
							<span data-ev-id="ev_f2fceefeef" className="text-xs text-muted-foreground">
								{m.sender_role === 'company' ? 'Unternehmen' : m.guest_name || 'Gast'} · {formatDateTime(m.created_at)}
							</span>
						</div>);

        })}
			</div>
			<form data-ev-id="ev_d1fe960113" onSubmit={submit} className="flex flex-col gap-3 border-t border-border p-4">
				<ErrorNote message={error} />
				<label data-ev-id="ev_f3d15d5e38" className="sr-only" htmlFor="reply">
					Antwort schreiben
				</label>
				<textarea data-ev-id="ev_2a8ff93bb7"
        id="reply"
        rows={3}
        maxLength={5000}
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder="Nachricht schreiben …"
        className={`${inputCls} mt-0 resize-y`} />
        
				<button data-ev-id="ev_432a50b9dd" type="submit" disabled={busy || !body.trim()} className={`${btnPrimary} self-end`}>
					<Send className="h-4 w-4" aria-hidden="true" />
					{busy ? 'Wird gesendet …' : 'Senden'}
				</button>
			</form>
		</div>);

}