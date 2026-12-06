import type { Tables } from '@/integrations/supabase/helpers';
import { cardCls } from '@/lib/ui';
import { HOTEL_TEXT_FIELDS } from '@/lib/hotel-texts';
import { useHotelI18n } from '@/contexts/HotelI18nContext';

/** Vom Hotel gepflegte Abschnitte „Über uns“, „Anreise“, „Hausregeln“. */
export function HotelTexts({ property }: {property: Tables<'properties'>;}) {
  const { t } = useHotelI18n();
  const filled = HOTEL_TEXT_FIELDS.filter((f) => property[f.key]?.trim());
  if (!filled.length) return null;
  return (
    <div data-ev-id="ev_5b22cd4be5" className="flex flex-col gap-6">
			{filled.map((f) =>
      <section data-ev-id="ev_64fadd6b5b" key={f.key} className={`${cardCls} reveal p-6`} aria-labelledby={`text-${f.key}`}>
					<h2 data-ev-id="ev_d188d1bda8" id={`text-${f.key}`} className="flex items-center gap-2 font-heading text-xl font-semibold">
						<f.icon className="h-5 w-5 text-primary" aria-hidden="true" /> {t(f.label)}
					</h2>
					<p data-ev-id="ev_8cc9bd8d59" className="mt-3 leading-relaxed whitespace-pre-line text-ink/85 text-pretty">{property[f.key]}</p>
				</section>
      )}
		</div>);

}