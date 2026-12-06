import { useCallback, useEffect, useState } from 'react';
import { Check, MessageSquareQuote, X } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/helpers';
import { supabase } from '@/integrations/supabase/client';
import { ErrorNote, Spinner } from '@/components/ui-bits';
import { Stars } from '@/components/hotel/HotelReviews';
import { btnGhost, btnPrimary, btnSecondary, cardCls, inputCls } from '@/lib/ui';
import { formatDate } from '@/lib/format';

type Review = Tables<'property_reviews'>;
type Filter = 'pending' | 'approved' | 'rejected';
const FILTERS: {id: Filter;label: string;}[] = [
{ id: 'pending', label: 'Zu prüfen' },
{ id: 'approved', label: 'Veröffentlicht' },
{ id: 'rejected', label: 'Abgelehnt' }];


/** Hotel reviews guest ratings before they appear on the hotel page. */
export function ReviewsPanel({ property }: {property: Tables<'properties'>;}) {
  const [items, setItems] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<Filter>('pending');
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!supabase) return;
    const { data, error: err } = await supabase.from('property_reviews').select('*').eq('property_id', property.id).order('created_at', { ascending: false });
    if (err) setError(err.message);
    setItems(data ?? []);
    setLoading(false);
  }, [property.id]);

  useEffect(() => {
    load();
  }, [load]);

  async function update(id: string, patch: Partial<Pick<Review, 'status' | 'reply'>>) {
    if (!supabase) return false;
    const { error: err } = await supabase.from('property_reviews').update(patch).eq('id', id);
    if (err) {
      setError(err.message);
      return false;
    }
    load();
    return true;
  }

  const approved = items.filter((r) => r.status === 'approved');
  const avg = approved.length ? approved.reduce((s, r) => s + r.rating, 0) / approved.length : 0;
  const list = items.filter((r) => r.status === filter);

  return (
    <section data-ev-id="ev_169b89b1a9" className={`${cardCls} flex flex-col gap-5 p-6`}>
			<div data-ev-id="ev_5102eb4d33" className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
				<div data-ev-id="ev_30639f49a5">
					<h2 data-ev-id="ev_ec18579cbe" className="flex items-center gap-2 font-heading text-lg font-semibold">
						<MessageSquareQuote className="h-5 w-5 text-primary" aria-hidden="true" /> Gästebewertungen
					</h2>
					<p data-ev-id="ev_8ed577eb3c" className="mt-1 text-sm text-muted-foreground text-pretty">
						Gäste können nach einem bestätigten, abgeschlossenen Aufenthalt bewerten. Bewertungen erscheinen erst nach Ihrer Freigabe auf der Hotelseite. Den Text des Gastes können Sie nicht verändern, aber öffentlich antworten.
					</p>
				</div>
				{approved.length > 0 &&
        <div data-ev-id="ev_82cdef7cef" className="flex shrink-0 items-center gap-3 rounded-lg bg-muted px-4 py-2">
						<span data-ev-id="ev_40c0d39c00" className="font-heading text-2xl font-bold">{avg.toFixed(1).replace('.', ',')}</span>
						<Stars value={avg} />
					</div>
        }
			</div>

			<div data-ev-id="ev_b0979a1593" className="flex flex-wrap gap-2" role="tablist">
				{FILTERS.map((f) => {
          const n = items.filter((r) => r.status === f.id).length;
          return (
            <button data-ev-id="ev_01c29e0f8a" key={f.id} type="button" role="tab" aria-selected={filter === f.id} onClick={() => setFilter(f.id)} className={filter === f.id ? btnPrimary : btnSecondary}>
							{f.label} ({n})
						</button>);

        })}
			</div>
			<ErrorNote message={error} />

			{loading ?
      <Spinner /> :
      list.length === 0 ?
      <p data-ev-id="ev_5c7485650c" className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">Keine Bewertungen in dieser Ansicht.</p> :

      <ul data-ev-id="ev_e26b88d403" className="flex flex-col gap-4">
					{list.map((r) =>
        <ReviewItem key={r.id} review={r} onUpdate={(p) => update(r.id, p)} />
        )}
				</ul>
      }
		</section>);

}

function ReviewItem({ review, onUpdate }: {review: Review;onUpdate: (p: Partial<Pick<Review, 'status' | 'reply'>>) => Promise<boolean>;}) {
  const [reply, setReply] = useState(review.reply ?? '');
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);

  async function run(p: Partial<Pick<Review, 'status' | 'reply'>>) {
    setBusy(true);
    const ok = await onUpdate(p);
    setBusy(false);
    if (ok) setEditing(false);
  }

  return (
    <li data-ev-id="ev_3c74ae86a0" className="flex flex-col gap-3 rounded-lg border border-border p-4">
			<div data-ev-id="ev_31b4b79bc5" className="flex flex-wrap items-center justify-between gap-2">
				<div data-ev-id="ev_31ac0b4559" className="flex items-center gap-3">
					<Stars value={review.rating} />
					<span data-ev-id="ev_d041990f11" className="text-sm font-medium">{review.author_name}</span>
				</div>
				<span data-ev-id="ev_6f42e95f9c" className="text-xs text-muted-foreground">{formatDate(review.created_at.slice(0, 10))}</span>
			</div>
			{review.title && <p data-ev-id="ev_63ee292bf1" className="font-semibold">{review.title}</p>}
			<p data-ev-id="ev_d6fad6122d" className="text-sm leading-relaxed whitespace-pre-line text-ink/85">{review.comment}</p>

			{editing ?
      <div data-ev-id="ev_81638f903c" className="flex flex-col gap-2">
					<textarea data-ev-id="ev_5f769caff4" rows={3} maxLength={1500} value={reply} onChange={(e) => setReply(e.target.value)} className={`${inputCls} resize-y`} aria-label="Antwort des Gastgebers" />
					<div data-ev-id="ev_281da04aa1" className="flex flex-wrap gap-2">
						<button data-ev-id="ev_03f6313402" type="button" disabled={busy} onClick={() => run({ reply: reply.trim() || null })} className={btnPrimary}>
							Antwort speichern
						</button>
						<button data-ev-id="ev_90e66d4b59" type="button" onClick={() => setEditing(false)} className={btnSecondary}>
							Abbrechen
						</button>
					</div>
				</div> :

      review.reply &&
      <div data-ev-id="ev_94bc4fda46" className="rounded-md border-l-4 border-primary bg-muted px-3 py-2 text-sm">
						<p data-ev-id="ev_d26f96cf21" className="font-semibold">Ihre Antwort</p>
						<p data-ev-id="ev_5418c5eaf3" className="mt-1 whitespace-pre-line">{review.reply}</p>
					</div>

      }

			<div data-ev-id="ev_98fefe0467" className="flex flex-wrap gap-2">
				{review.status !== 'approved' &&
        <button data-ev-id="ev_7235d7e52f" type="button" disabled={busy} onClick={() => run({ status: 'approved' })} className={btnPrimary}>
						<Check className="h-4 w-4" aria-hidden="true" /> Freigeben
					</button>
        }
				{review.status !== 'rejected' &&
        <button data-ev-id="ev_b174831199" type="button" disabled={busy} onClick={() => run({ status: 'rejected' })} className={`${btnSecondary} text-red-700`}>
						<X className="h-4 w-4" aria-hidden="true" /> {review.status === 'approved' ? 'Offline nehmen' : 'Ablehnen'}
					</button>
        }
				{!editing &&
        <button data-ev-id="ev_cec5e05549" type="button" onClick={() => setEditing(true)} className={btnGhost}>
						{review.reply ? 'Antwort bearbeiten' : 'Antworten'}
					</button>
        }
			</div>
		</li>);

}