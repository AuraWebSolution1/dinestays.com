import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { StickyNote, Trash2 } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/helpers';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { ErrorNote, Spinner } from '@/components/ui-bits';
import { btnGhost, btnPrimary, inputCls } from '@/lib/ui';
import { formatDateTime } from '@/lib/format';

type Note = Tables<'booking_notes'>;

/** Internal notes on a booking – only visible to the company. */
export function BookingNotes({ bookingId, propertyId }: {bookingId: string;propertyId: string;}) {
  const { user } = useAuth();
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!supabase) return;
    const { data, error: err } = await supabase.from('booking_notes').select('*').eq('booking_id', bookingId).order('created_at');
    if (err) setError(err.message);
    setNotes(data ?? []);
    setLoading(false);
  }, [bookingId]);

  useEffect(() => {
    load();
  }, [load]);

  async function add(e: FormEvent) {
    e.preventDefault();
    if (!supabase || !user || !text.trim()) return;
    setBusy(true);
    const { data, error: err } = await supabase.
    from('booking_notes').
    insert({ booking_id: bookingId, property_id: propertyId, author_id: user.id, body: text.trim() }).
    select().
    single();
    setBusy(false);
    if (err) return setError(err.message);
    if (data) setNotes((n) => [...n, data]);
    setText('');
  }

  async function remove(id: string) {
    if (!supabase) return;
    const { error: err } = await supabase.from('booking_notes').delete().eq('id', id).eq('property_id', propertyId);
    if (err) return setError(err.message);
    setNotes((n) => n.filter((x) => x.id !== id));
  }

  return (
    <div data-ev-id="ev_f1f2212a93" className="flex flex-col gap-3 rounded-lg bg-amber-50/70 p-4 ring-1 ring-amber-200">
			<p data-ev-id="ev_dce9789783" className="flex items-center gap-2 text-sm font-semibold text-amber-900">
				<StickyNote className="h-4 w-4" aria-hidden="true" /> Interne Notizen <span data-ev-id="ev_456dfc1a1f" className="font-normal text-amber-800/80">– für Gäste nicht sichtbar</span>
			</p>
			<ErrorNote message={error} />
			{loading ?
      <Spinner className="h-5 w-5" /> :

      notes.length > 0 &&
      <ul data-ev-id="ev_e384198db6" className="flex flex-col gap-2">
						{notes.map((n) =>
        <li data-ev-id="ev_296037c382" key={n.id} className="flex items-start justify-between gap-3 rounded-md bg-white px-3 py-2 text-sm">
								<div data-ev-id="ev_7b5f07c101">
									<p data-ev-id="ev_fea09165f0" className="whitespace-pre-line">{n.body}</p>
									<p data-ev-id="ev_b26dadc593" className="mt-0.5 text-xs text-muted-foreground">{formatDateTime(n.created_at)}</p>
								</div>
								<button data-ev-id="ev_1b1bf2f8b6" type="button" onClick={() => remove(n.id)} className={`${btnGhost} !min-h-8 !px-2 text-red-700`} aria-label="Notiz löschen">
									<Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
								</button>
							</li>
        )}
					</ul>

      }
			<form data-ev-id="ev_48a794de08" onSubmit={add} className="flex flex-col gap-2 sm:flex-row">
				<input data-ev-id="ev_96fd2d0ca2"
        value={text}
        onChange={(e) => setText(e.target.value)}
        maxLength={2000}
        placeholder="z. B. Late Check-out zugesagt, Allergie: Nüsse"
        aria-label="Neue Notiz"
        className={`${inputCls} !mt-0 flex-1`} />
        
				<button data-ev-id="ev_a2afef0e41" type="submit" disabled={busy || !text.trim()} className={btnPrimary}>
					Notiz speichern
				</button>
			</form>
		</div>);

}