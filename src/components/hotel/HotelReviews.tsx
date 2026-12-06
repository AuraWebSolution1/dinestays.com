import { useState } from 'react';
import { MessageSquareQuote, Star } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/helpers';
import { cardCls } from '@/lib/ui';
import { formatDate } from '@/lib/format';
import { useHotelI18n } from '@/contexts/HotelI18nContext';

export type PublicReview = Pick<Tables<'property_reviews'>, 'id' | 'author_name' | 'rating' | 'title' | 'comment' | 'reply' | 'created_at'>;
export const PUBLIC_REVIEW_COLUMNS = 'id, author_name, rating, title, comment, reply, created_at';

export function Stars({ value, size = 'h-4 w-4' }: {value: number;size?: string;}) {
  return (
    <span data-ev-id="ev_d8b40347ce" className="flex items-center gap-0.5" aria-label={`${value} / 5`}>
			{[1, 2, 3, 4, 5].map((n) =>
      <Star key={n} className={`${size} ${n <= Math.round(value) ? 'fill-amber-400 text-amber-400' : 'text-border'}`} aria-hidden="true" />
      )}
		</span>);

}

/** Approved guest reviews (only released by the hotel). */
export function HotelReviews({ reviews, name }: {reviews: PublicReview[];name: string;}) {
  const { t } = useHotelI18n();
  const [all, setAll] = useState(false);
  if (!reviews.length) return null;
  const avg = reviews.reduce((s, r) => s + r.rating, 0) / reviews.length;
  const shown = all ? reviews : reviews.slice(0, 4);

  return (
    <section data-ev-id="ev_387a4656ed" className={`${cardCls} flex flex-col gap-6 p-6`} aria-labelledby="reviews-title">
			<div data-ev-id="ev_7004216008" className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
				<div data-ev-id="ev_b120da5291">
					<h2 data-ev-id="ev_f8971ceac9" id="reviews-title" className="flex items-center gap-2 font-heading text-xl font-semibold">
						<MessageSquareQuote className="h-5 w-5 text-primary" aria-hidden="true" /> {t('Gästebewertungen')}
					</h2>
					<p data-ev-id="ev_099b33b80d" className="mt-1 text-sm text-muted-foreground text-pretty">{t('Echte Bewertungen von Gästen mit bestätigtem Aufenthalt im {name}.', { name })}</p>
				</div>
				<div data-ev-id="ev_42ac2605f7" className="flex items-center gap-4 rounded-lg bg-muted px-4 py-3">
					<span data-ev-id="ev_1f19a65ca3" className="font-heading text-3xl font-bold">{avg.toFixed(1).replace('.', ',')}</span>
					<div data-ev-id="ev_263f56d13e" className="flex flex-col gap-1">
						<Stars value={avg} />
						<span data-ev-id="ev_c274a11399" className="text-xs text-muted-foreground">{t('{n} Bewertungen', { n: reviews.length })}</span>
					</div>
				</div>
			</div>

			<ul data-ev-id="ev_daa9014276" className="grid gap-4 md:grid-cols-2">
				{shown.map((r) =>
        <li data-ev-id="ev_0aab87c556" key={r.id} className="flex flex-col gap-3 rounded-lg border border-border p-4">
						<div data-ev-id="ev_a8a43dbc48" className="flex items-center justify-between gap-3">
							<Stars value={r.rating} />
							<span data-ev-id="ev_25dc3ef1c4" className="text-xs text-muted-foreground">{formatDate(r.created_at.slice(0, 10))}</span>
						</div>
						{r.title && <h3 data-ev-id="ev_25024bcd00" className="font-heading font-semibold text-balance">{r.title}</h3>}
						<p data-ev-id="ev_5cd611f4d9" className="text-sm leading-relaxed whitespace-pre-line text-ink/85 text-pretty">{r.comment}</p>
						<p data-ev-id="ev_c5a1a3c5f6" className="text-sm font-medium">– {r.author_name}</p>
						{r.reply &&
          <div data-ev-id="ev_098ce3df32" className="rounded-md border-l-4 border-primary bg-muted px-3 py-2 text-sm">
								<p data-ev-id="ev_357fb875ec" className="font-semibold">{t('Antwort des Gastgebers')}</p>
								<p data-ev-id="ev_9228d49432" className="mt-1 whitespace-pre-line text-ink/80">{r.reply}</p>
							</div>
          }
					</li>
        )}
			</ul>
			{reviews.length > 4 &&
      <button data-ev-id="ev_199d590cd8" type="button" onClick={() => setAll((v) => !v)} className="self-start text-sm font-semibold text-primary hover:underline">
					{all ? t('Weniger anzeigen') : t('Alle {n} Bewertungen anzeigen', { n: reviews.length })}
				</button>
      }
		</section>);

}