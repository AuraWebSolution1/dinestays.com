import { useState, type FormEvent } from 'react';
import { BookOpenText } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/helpers';
import { SaveBar } from '@/components/company/SaveBar';
import { cardCls, inputCls, labelCls } from '@/lib/ui';
import { HOTEL_TEXT_FIELDS, type HotelTextKey } from '@/lib/hotel-texts';
import { usePropertySave } from '@/hooks/use-property-save';

type Property = Tables<'properties'>;

export function HotelTextsPanel({ property, onSaved }: {property: Property;onSaved: (p: Property) => void;}) {
  const { save, busy, error, saved, setSaved } = usePropertySave(property, onSaved);
  const [texts, setTexts] = useState<Record<HotelTextKey, string>>(
    () => Object.fromEntries(HOTEL_TEXT_FIELDS.map((f) => [f.key, property[f.key] ?? ''])) as Record<HotelTextKey, string>
  );

  async function submit(e: FormEvent) {
    e.preventDefault();
    await save(Object.fromEntries(HOTEL_TEXT_FIELDS.map((f) => [f.key, texts[f.key].trim() || null])));
  }

  return (
    <form data-ev-id="ev_ba203ab324" onSubmit={submit} className="flex flex-col gap-6">
			<section data-ev-id="ev_95422e3bdf" className={`${cardCls} flex flex-col gap-5 p-6`}>
				<div data-ev-id="ev_57bc11b029">
					<h2 data-ev-id="ev_6638f32965" className="flex items-center gap-2 font-heading text-lg font-semibold">
						<BookOpenText className="h-5 w-5 text-primary" aria-hidden="true" /> Texte der Hotelseite
					</h2>
					<p data-ev-id="ev_7d90875885" className="mt-1 text-sm text-muted-foreground text-pretty">
						Diese Abschnitte erscheinen auf Ihrer öffentlichen Hotelseite unterhalb der Begrüßung. Leere Felder werden nicht angezeigt.
					</p>
				</div>
				{HOTEL_TEXT_FIELDS.map((f) =>
        <label data-ev-id="ev_3b24fc7f8a" key={f.key} className={labelCls}>
						{f.label}
						<span data-ev-id="ev_78bfb557e9" className="block text-xs font-normal text-muted-foreground">{f.hint}</span>
						<textarea data-ev-id="ev_2f7dd6cdfb"
          rows={7}
          maxLength={f.max}
          value={texts[f.key]}
          placeholder={f.placeholder}
          onChange={(e) => {
            setTexts((t) => ({ ...t, [f.key]: e.target.value }));
            setSaved(false);
          }}
          className={`${inputCls} resize-y font-normal`} />
          
						<span data-ev-id="ev_64f3de2362" className="block text-right text-xs font-normal text-muted-foreground">
							{texts[f.key].length} / {f.max}
						</span>
					</label>
        )}
			</section>
			<SaveBar busy={busy} saved={saved} error={error} />
		</form>);

}