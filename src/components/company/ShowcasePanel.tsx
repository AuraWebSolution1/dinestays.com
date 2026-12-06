import { useState, type FormEvent } from 'react';
import { ExternalLink, Megaphone } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/helpers';
import { SaveBar } from '@/components/company/SaveBar';
import { ImageUpload } from '@/components/company/ImageUpload';
import { Toggle } from '@/components/ui-bits';
import { cardCls, inputCls, labelCls } from '@/lib/ui';
import { usePropertySave } from '@/hooks/use-property-save';

type Property = Tables<'properties'>;
const MAX = 240;

/** Lets a hotel opt in to the partner slider on the platform home page. */
export function ShowcasePanel({ property, onSaved }: {property: Property;onSaved: (p: Property) => void;}) {
  const { save, busy, error, setError, saved, setSaved } = usePropertySave(property, onSaved);
  const [enabled, setEnabled] = useState(property.showcase_enabled);
  const [text, setText] = useState(property.showcase_text ?? '');
  const [image, setImage] = useState<string | null>(property.showcase_image_path);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (enabled && !image && !property.cover_path) return setError('Bitte laden Sie ein Vorstellungsbild hoch oder hinterlegen Sie ein Coverbild unter „Design & Slider“.');
    await save({ showcase_enabled: enabled, showcase_text: text.trim() || null, showcase_image_path: image });
  }

  return (
    <form data-ev-id="ev_6801b623e9" onSubmit={submit} className="flex max-w-3xl flex-col gap-6">
			<section data-ev-id="ev_8d03986a9a" className={`${cardCls} flex flex-col gap-5 p-6`}>
				<div data-ev-id="ev_340224a521">
					<h2 data-ev-id="ev_7b0f9b32fb" className="flex items-center gap-2 font-heading text-lg font-semibold">
						<Megaphone className="h-5 w-5 text-primary" aria-hidden="true" /> Auf der Startseite vorstellen
					</h2>
					<p data-ev-id="ev_a51a58748d" className="mt-1 text-sm text-muted-foreground">
						Präsentieren Sie Ihre Unterkunft im Partner-Slider auf der Startseite von DineStays. Besucher gelangen per Klick direkt auf Ihre Hotelseite.
					</p>
				</div>
				<Toggle
          checked={enabled}
          onChange={(v) => {
            setEnabled(v);
            setSaved(false);
          }}
          label="Im Partner-Slider anzeigen"
          description="Sie können die Vorstellung jederzeit wieder ausblenden." />
				
				<label data-ev-id="ev_a8cb2c4292" className={labelCls}>
					Kurzvorstellung
					<textarea data-ev-id="ev_9cd8878847"
          value={text}
          maxLength={MAX}
          rows={3}
          onChange={(e) => {
            setText(e.target.value);
            setSaved(false);
          }}
          placeholder="z. B. Familiengeführtes Boutique-Hotel mit Wellnessbereich und Blick auf die Zugspitze."
          className={inputCls} />
					
					<span data-ev-id="ev_f70e493f07" className="mt-1 block text-right text-xs text-muted-foreground">{text.length}/{MAX}</span>
				</label>
				<ImageUpload
          propertyId={property.id}
          path={image}
          onChange={(p) => {
            setImage(p);
            setSaved(false);
          }}
          label="Vorstellungsbild"
          hint="Querformat, mind. 1200 px breit. Ohne eigenes Bild wird Ihr Coverbild verwendet."
          aspect="aspect-[4/3]" />
				
				<a data-ev-id="ev_113e6f5688" href="/#partner" target="_blank" rel="noopener" className="inline-flex w-fit items-center gap-1.5 text-sm font-medium text-primary hover:underline">
					Partner-Slider auf der Startseite ansehen <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
				</a>
			</section>
			<SaveBar busy={busy} saved={saved} error={error} />
		</form>);
}