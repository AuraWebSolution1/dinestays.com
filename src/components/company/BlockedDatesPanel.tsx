import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { CalendarX, Plus, Trash2 } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/helpers';
import { supabase } from '@/integrations/supabase/client';
import { ErrorNote, Spinner } from '@/components/ui-bits';
import { btnGhost, btnPrimary, cardCls, inputCls, labelCls } from '@/lib/ui';
import { formatDate, todayISO } from '@/lib/format';

type Block = Tables<'property_blocked_dates'>;
type RoomRef = {id: string;name: string;};

/** Lets the company block days (whole property or single room) for online bookings. */
export function BlockedDatesPanel({ property }: {property: Tables<'properties'>;}) {
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [rooms, setRooms] = useState<RoomRef[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [roomId, setRoomId] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!supabase) return;
    const [b, r] = await Promise.all([
    supabase.from('property_blocked_dates').select('*').eq('property_id', property.id).order('start_date'),
    supabase.from('rooms').select('id, name').eq('property_id', property.id).order('sort_order')]
    );
    const err = b.error ?? r.error;
    if (err) setError(err.message);
    setBlocks(b.data ?? []);
    setRooms(r.data ?? []);
    setLoading(false);
  }, [property.id]);

  useEffect(() => {
    load();
  }, [load]);

  async function add(e: FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    setError(null);
    const to = end || start;
    if (!start) return setError('Bitte wählen Sie ein Startdatum.');
    if (to < start) return setError('Das Enddatum muss nach dem Startdatum liegen.');
    setBusy(true);
    const { data, error: err } = await supabase.
    from('property_blocked_dates').
    insert({ property_id: property.id, room_id: roomId || null, start_date: start, end_date: to, reason: reason.trim() || null }).
    select().
    single();
    setBusy(false);
    if (err) return setError(err.message);
    if (data) setBlocks((list) => [...list, data].sort((a, b) => a.start_date.localeCompare(b.start_date)));
    setStart('');
    setEnd('');
    setReason('');
  }

  async function remove(id: string) {
    if (!supabase) return;
    const { error: err } = await supabase.from('property_blocked_dates').delete().eq('id', id).eq('property_id', property.id);
    if (err) return setError(err.message);
    setBlocks((list) => list.filter((b) => b.id !== id));
  }

  const today = todayISO();
  const upcoming = blocks.filter((b) => b.end_date >= today);
  const roomName = (id: string | null) => id ? rooms.find((r) => r.id === id)?.name ?? 'Zimmer' : 'Gesamte Unterkunft';

  return (
    <div data-ev-id="ev_4c620ccb11" className="flex flex-col gap-6">
			<form data-ev-id="ev_5d37a6d768" onSubmit={add} className={`${cardCls} flex flex-col gap-4 p-6`}>
				<div data-ev-id="ev_324f7dcb69">
					<h2 data-ev-id="ev_e956bf73e7" className="flex items-center gap-2 font-heading text-lg font-semibold">
						<CalendarX className="h-5 w-5 text-primary" aria-hidden="true" /> Tage sperren
					</h2>
					<p data-ev-id="ev_3bb4744ab1" className="mt-1 text-sm text-muted-foreground">
						Gesperrte Tage erscheinen im Belegungskalender als ausgebucht und können online nicht angefragt werden. Selbst eingetragene Buchungen bleiben möglich.
					</p>
				</div>
				<div data-ev-id="ev_a9c8c92ed9" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
					<label data-ev-id="ev_6878ec764d" className={labelCls}>
						Von
						<input data-ev-id="ev_43dea3dc48" type="date" required min={today} value={start} onChange={(e) => setStart(e.target.value)} className={inputCls} />
					</label>
					<label data-ev-id="ev_fe721a6207" className={labelCls}>
						Bis einschließlich
						<input data-ev-id="ev_18585de6cb" type="date" min={start || today} value={end} onChange={(e) => setEnd(e.target.value)} className={inputCls} />
					</label>
					<label data-ev-id="ev_9c87433130" className={labelCls}>
						Bereich
						<select data-ev-id="ev_40d436d351" value={roomId} onChange={(e) => setRoomId(e.target.value)} className={inputCls}>
							<option data-ev-id="ev_007f26d2e3" value="">Gesamte Unterkunft</option>
							{rooms.map((r) =>
              <option data-ev-id="ev_8d0bd4e9e5" key={r.id} value={r.id}>
									{r.name}
								</option>
              )}
						</select>
					</label>
					<label data-ev-id="ev_f5fdb87049" className={labelCls}>
						Grund (intern)
						<input data-ev-id="ev_570ba29494" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="z. B. Renovierung" className={inputCls} />
					</label>
				</div>
				<ErrorNote message={error} />
				<div data-ev-id="ev_e0fa691c66">
					<button data-ev-id="ev_27cec485eb" type="submit" disabled={busy} className={btnPrimary}>
						<Plus className="h-4 w-4" aria-hidden="true" /> {busy ? 'Wird gesperrt …' : 'Zeitraum sperren'}
					</button>
				</div>
			</form>

			<section data-ev-id="ev_cbcc474385" className={`${cardCls} overflow-hidden`}>
				<h3 data-ev-id="ev_ea7db77707" className="border-b border-border px-6 py-4 font-heading font-semibold">Aktuelle Sperrungen</h3>
				{loading ?
        <div data-ev-id="ev_5dd92930ae" className="flex justify-center p-8">
						<Spinner />
					</div> :
        upcoming.length === 0 ?
        <p data-ev-id="ev_fc35a4e183" className="p-8 text-center text-muted-foreground">Keine gesperrten Tage.</p> :

        <ul data-ev-id="ev_9b78dc154d" className="divide-y divide-border">
						{upcoming.map((b) =>
          <li data-ev-id="ev_4b6fa1a3ec" key={b.id} className="flex flex-wrap items-center gap-4 px-6 py-4">
								<div data-ev-id="ev_a9e1c120ff" className="min-w-0 flex-1">
									<p data-ev-id="ev_370dee7d31" className="font-medium">
										{formatDate(b.start_date)}
										{b.end_date !== b.start_date ? ` – ${formatDate(b.end_date)}` : ''}
									</p>
									<p data-ev-id="ev_adc1df69fc" className="text-sm text-muted-foreground">
										{roomName(b.room_id)}
										{b.reason ? ` · ${b.reason}` : ''}
									</p>
								</div>
								<button data-ev-id="ev_42fcaa770e" type="button" onClick={() => remove(b.id)} className={`${btnGhost} text-red-700`}>
									<Trash2 className="h-4 w-4" aria-hidden="true" /> Freigeben
								</button>
							</li>
          )}
					</ul>
        }
			</section>
		</div>);

}