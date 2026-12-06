import { useState, type FormEvent } from 'react';
import { Scale } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/helpers';
import { SaveBar } from '@/components/company/SaveBar';
import { cardCls, inputCls, labelCls } from '@/lib/ui';
import { LEGAL_DOCS } from '@/lib/legal';
import { usePropertySave } from '@/hooks/use-property-save';

type Property = Tables<'properties'>;

export function LegalPanel({ property, onSaved }: {property: Property;onSaved: (p: Property) => void;}) {
  const { save, busy, error, saved, setSaved } = usePropertySave(property, onSaved);
  const [texts, setTexts] = useState<Record<string, string>>(() =>
  Object.fromEntries(LEGAL_DOCS.map((d) => [d.key, property[d.key] ?? '']))
  );

  async function submit(e: FormEvent) {
    e.preventDefault();
    await save(Object.fromEntries(LEGAL_DOCS.map((d) => [d.key, texts[d.key].trim() || null])));
  }

  return (
    <form data-ev-id="ev_11a0f8fcc0" onSubmit={submit} className="flex flex-col gap-6">
			<section data-ev-id="ev_7b0327df2a" className={`${cardCls} flex flex-col gap-5 p-6`}>
				<div data-ev-id="ev_6480f6d2f6">
					<h2 data-ev-id="ev_9b5d17caea" className="flex items-center gap-2 font-heading text-lg font-semibold">
						<Scale className="h-5 w-5 text-primary" aria-hidden="true" /> Rechtstexte
					</h2>
					<p data-ev-id="ev_2735ab5f6b" className="mt-1 text-sm text-muted-foreground">
						Ausgefüllte Texte werden automatisch im Footer Ihrer Hotelseite verlinkt. AGB und Reiserichtlinien müssen Gäste vor der Buchung akzeptieren. Sie sind für die
						Inhalte selbst verantwortlich – ein Impressum ist in Deutschland Pflicht.
					</p>
				</div>
				{LEGAL_DOCS.map((d) =>
        <label data-ev-id="ev_dbe44854be" key={d.key} className={labelCls}>
						{d.label}
						<span data-ev-id="ev_aeeb08fa3f" className="block text-xs font-normal text-muted-foreground">{d.hint}</span>
						<textarea data-ev-id="ev_d184908130"
          rows={8}
          value={texts[d.key]}
          onChange={(e) => {
            setTexts((t) => ({ ...t, [d.key]: e.target.value }));
            setSaved(false);
          }}
          className={`${inputCls} resize-y font-normal`} />
          
					</label>
        )}
			</section>
			<SaveBar busy={busy} saved={saved} error={error} />
		</form>);

}