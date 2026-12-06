import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router';
import { CalendarClock, Users } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/helpers';
import { supabase } from '@/integrations/supabase/client';
import { ErrorNote, Spinner } from '@/components/ui-bits';
import { btnSecondary, cardCls } from '@/lib/ui';
import { RES_STATUS, callReservations, isoDate } from '@/lib/restaurant';
import { GuestCheckinCard } from '@/components/GuestCheckinCard';

type Row = Tables<'table_reservations'> & {properties: {name: string;slug: string;} | null;};

/** Guest area: own table reservations with cancellation. */
export function GuestReservations() {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!supabase) return;
    const { data, error: err } = await supabase.from('table_reservations').select('*, properties(name, slug)').order('reservation_date', { ascending: false }).order('start_time');
    if (err) setError(err.message);
    setRows((data ?? []) as Row[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function cancel(id: string) {
    if (!window.confirm('Möchten Sie diese Reservierung wirklich stornieren?')) return;
    setBusyId(id);
    const { error: err } = await callReservations({ action: 'cancel', id });
    setBusyId(null);
    if (err) return setError(err);
    load();
  }

  if (loading) return <div data-ev-id="ev_e4f4502ef8" className="flex justify-center p-10"><Spinner /></div>;
  const today = isoDate();

  return (
    <div data-ev-id="ev_3d7d52c13d" className="flex flex-col gap-4">
			<ErrorNote message={error} />
			{rows.length === 0 ?
      <div data-ev-id="ev_4b55cb1a21" className={`${cardCls} p-8 text-center text-muted-foreground`}>
					<CalendarClock className="mx-auto h-8 w-8 text-primary" aria-hidden="true" />
					<p data-ev-id="ev_80d51d392b" className="mt-3">Sie haben noch keinen Tisch reserviert.</p>
				</div> :

      rows.map((r) => {
        const st = RES_STATUS[r.status] ?? RES_STATUS.confirmed;
        const upcoming = r.status === 'confirmed' && r.reservation_date >= today;
        const showQr = (r.status === 'confirmed' || r.status === 'completed') && r.reservation_date === today;
        return (
          <article data-ev-id="ev_fe3128ae7b" key={r.id} className={`${cardCls} flex flex-col gap-4 p-5`}>
          <div data-ev-id="ev_res_row_wrap" className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
							<div data-ev-id="ev_97a4b51a87">
								{r.properties ?
              <Link data-ev-id="ev_e36fd80601" to={`/gasthaus/${r.properties.slug}`} className="font-heading text-lg font-semibold hover:text-primary">{r.properties.name}</Link> :

              <p data-ev-id="ev_76a812183a" className="font-heading text-lg font-semibold">Gasthaus</p>
              }
								<p data-ev-id="ev_a12c17357d" className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink/85">
									<span data-ev-id="ev_65d0ebb156" className="flex items-center gap-1.5"><CalendarClock className="h-4 w-4 text-muted-foreground" aria-hidden="true" />{new Date(`${r.reservation_date}T12:00:00`).toLocaleDateString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' })}, {r.start_time.slice(0, 5)} Uhr</span>
									<span data-ev-id="ev_de627a3b53" className="flex items-center gap-1.5"><Users className="h-4 w-4 text-muted-foreground" aria-hidden="true" />{r.party_size} Personen</span>
								</p>
							</div>
							<div data-ev-id="ev_67e2e506ba" className="flex items-center gap-3">
								<span data-ev-id="ev_1a019df2f1" className={`inline-flex items-center rounded px-2 py-0.5 text-xs font-semibold ring-1 ring-inset ${st.className}`}>{st.label}</span>
								{upcoming &&
              <button data-ev-id="ev_b6ec3a7aa5" type="button" onClick={() => cancel(r.id)} disabled={busyId === r.id} className={btnSecondary}>
										{busyId === r.id ? 'Wird storniert …' : 'Stornieren'}
									</button>
              }
							</div>
          </div>
							{showQr &&
            <GuestCheckinCard token={r.checkin_token} checkedInAt={r.checked_in_at} checkedOutAt={r.checked_out_at} />
            }
							{upcoming && r.reservation_date > today &&
            <p data-ev-id="ev_res_qr_later" className="text-sm text-muted-foreground">Ihr QR-Code zum Ein- und Auschecken erscheint hier am Tag der Reservierung.</p>
            }
						</article>);

      })
      }
		</div>);

}