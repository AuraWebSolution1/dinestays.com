import { useEffect, useState, type FormEvent } from 'react';
import { Star } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/helpers';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { ErrorNote } from '@/components/ui-bits';
import { btnPrimary, btnSecondary, inputCls, labelCls } from '@/lib/ui';

type Review = Tables<'property_reviews'>;
const STATUS: Record<string, {label: string;cls: string;}> = {
  pending: { label: 'Ihre Bewertung wird vom Hotel geprüft.', cls: 'bg-amber-50 text-amber-900' },
  approved: { label: 'Ihre Bewertung ist auf der Hotelseite veröffentlicht. Danke!', cls: 'bg-green-50 text-green-900' },
  rejected: { label: 'Ihre Bewertung wurde vom Hotel nicht veröffentlicht.', cls: 'bg-muted text-muted-foreground' }
};

/** Lets a guest rate a completed stay. The hotel must approve it before it appears publicly. */
export function BookingReview({ booking }: {booking: Tables<'bookings'>;}) {
  const { user } = useAuth();
  const [review, setReview] = useState<Review | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [name, setName] = useState(() => {
    const parts = booking.guest_name.trim().split(/\s+/);
    return parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1][0]}.` : parts[0] ?? '';
  });
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase) return;
    supabase.
    from('property_reviews').
    select('*').
    eq('booking_id', booking.id).
    maybeSingle().
    then(({ data }) => {
      setReview(data);
      setLoaded(true);
    });
  }, [booking.id]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!supabase || !user) return;
    if (!rating) return setError('Bitte vergeben Sie 1 bis 5 Sterne.');
    if (comment.trim().length < 10) return setError('Bitte schreiben Sie mindestens 10 Zeichen.');
    setBusy(true);
    setError(null);
    const { data, error: err } = await supabase.
    from('property_reviews').
    insert({
      property_id: booking.property_id,
      booking_id: booking.id,
      guest_id: user.id,
      author_name: name.trim() || 'Gast',
      rating,
      title: title.trim() || null,
      comment: comment.trim()
    }).
    select().
    single();
    setBusy(false);
    if (err) return setError('Die Bewertung konnte nicht gespeichert werden. Bewertungen sind nur für abgeschlossene, bestätigte Aufenthalte möglich.');
    setReview(data);
    setOpen(false);
  }

  if (!loaded) return null;
  if (review) {
    const s = STATUS[review.status] ?? STATUS.pending;
    return <p data-ev-id="ev_d7d4e765f2" className={`rounded-md px-3 py-2 text-sm ${s.cls}`}>{s.label}</p>;
  }
  if (!open) {
    return (
      <button data-ev-id="ev_35ff1b5f32" type="button" onClick={() => setOpen(true)} className={`${btnSecondary} self-start`}>
				<Star className="h-4 w-4" aria-hidden="true" /> Aufenthalt bewerten
			</button>);

  }
  return (
    <form data-ev-id="ev_c0850cedb0" onSubmit={submit} className="flex flex-col gap-3 rounded-lg border border-border bg-muted/40 p-4">
			<fieldset data-ev-id="ev_ff0be7a30c">
				<legend data-ev-id="ev_609d4cb042" className={labelCls}>Ihre Bewertung</legend>
				<div data-ev-id="ev_113fc7f5a5" className="mt-1.5 flex gap-1">
					{[1, 2, 3, 4, 5].map((n) =>
          <button data-ev-id="ev_0b71d04b2e" key={n} type="button" onClick={() => setRating(n)} aria-label={`${n} Sterne`} aria-pressed={rating === n} className="grid h-10 w-10 place-items-center rounded-md hover:bg-white">
							<Star className={`h-6 w-6 ${n <= rating ? 'fill-amber-400 text-amber-400' : 'text-muted-foreground'}`} aria-hidden="true" />
						</button>
          )}
				</div>
			</fieldset>
			<label data-ev-id="ev_eafb153967" className={labelCls}>
				Angezeigter Name
				<input data-ev-id="ev_8e90c09444" required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} className={inputCls} />
			</label>
			<label data-ev-id="ev_0fa25cd608" className={labelCls}>
				Titel <span data-ev-id="ev_0e26aade99" className="font-normal text-muted-foreground">(optional)</span>
				<input data-ev-id="ev_f411f0465d" maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} className={inputCls} />
			</label>
			<label data-ev-id="ev_647d4193db" className={labelCls}>
				Ihr Erfahrungsbericht
				<textarea data-ev-id="ev_28b2394e4c" required minLength={10} maxLength={2000} rows={4} value={comment} onChange={(e) => setComment(e.target.value)} className={`${inputCls} resize-y`} />
			</label>
			<p data-ev-id="ev_dc57afabe2" className="text-xs text-muted-foreground">Ihre Bewertung erscheint erst nach Prüfung durch das Hotel auf dessen Webseite.</p>
			<ErrorNote message={error} />
			<div data-ev-id="ev_1b8e2f7777" className="flex flex-wrap gap-2">
				<button data-ev-id="ev_a110310b5d" type="submit" disabled={busy} className={btnPrimary}>
					{busy ? 'Wird gesendet …' : 'Bewertung absenden'}
				</button>
				<button data-ev-id="ev_284f34c87d" type="button" onClick={() => setOpen(false)} className={btnSecondary}>
					Abbrechen
				</button>
			</div>
		</form>);

}