import { useState, type FormEvent } from 'react';
import { Search } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/helpers';
import { Toggle } from '@/components/ui-bits';
import { SaveBar } from '@/components/company/SaveBar';
import { ImageUpload } from '@/components/company/ImageUpload';
import { cardCls, inputCls, labelCls } from '@/lib/ui';
import { canonicalFor } from '@/lib/domains';
import { usePropertySave } from '@/hooks/use-property-save';

type Property = Tables<'properties'>;

function Counter({ value, max }: {value: string;max: number;}) {
  return <span data-ev-id="ev_4e9f9177ad" className={`text-xs ${value.length > max ? 'text-red-600' : 'text-muted-foreground'}`}>{value.length}/{max}</span>;
}

export function DomainSeoPanel({ property, onSaved }: {property: Property;onSaved: (p: Property) => void;}) {
  const { save, busy, error, setError, saved, setSaved } = usePropertySave(property, onSaved);
  const [form, setForm] = useState({
    seo_title: property.seo_title ?? '',
    seo_description: property.seo_description ?? '',
    seo_keywords: property.seo_keywords ?? '',
    seo_noindex: property.seo_noindex,
    og_image_path: property.og_image_path
  });

  function set<K extends keyof typeof form>(k: K, v: (typeof form)[K]) {
    setForm((f) => ({ ...f, [k]: v }));
    setSaved(false);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (form.seo_title.length > 60) return setError('Der Seitentitel darf höchstens 60 Zeichen lang sein.');
    if (form.seo_description.length > 160) return setError('Die Beschreibung darf höchstens 160 Zeichen lang sein.');
    await save({
      seo_title: form.seo_title.trim() || null,
      seo_description: form.seo_description.trim() || null,
      seo_keywords: form.seo_keywords.trim() || null,
      seo_noindex: form.seo_noindex,
      og_image_path: form.og_image_path
    });
  }

  const previewTitle = form.seo_title || `${property.name} – Direkt buchen`;
  const previewDesc = form.seo_description || property.tagline || property.description?.slice(0, 160) || 'Buchen Sie Ihren Aufenthalt direkt beim Gastgeber.';

  return (
    <form data-ev-id="ev_38b32908c8" onSubmit={submit} className="grid gap-6 lg:grid-cols-[1fr_24rem]">
			<div data-ev-id="ev_ff226372eb" className="flex flex-col gap-6">
				<section data-ev-id="ev_be2e5772e4" className={`${cardCls} flex flex-col gap-4 p-6`}>
					<div data-ev-id="ev_b0be31d71c">
						<h2 data-ev-id="ev_7e931594d2" className="flex items-center gap-2 font-heading text-lg font-semibold">
							<Search className="h-5 w-5 text-primary" aria-hidden="true" /> Suchmaschinen & Social-Sharing
						</h2>
						<p data-ev-id="ev_767674bb9c" className="mt-1 text-sm text-muted-foreground">So erscheint Ihre Seite bei Google und wenn sie auf Facebook, WhatsApp & Co. geteilt wird.</p>
					</div>
					<label data-ev-id="ev_94aa8ccae2" className={labelCls}>
						<span data-ev-id="ev_668ea2ad7f" className="flex justify-between">Seitentitel <Counter value={form.seo_title} max={60} /></span>
						<input data-ev-id="ev_157043eff2" value={form.seo_title} onChange={(e) => set('seo_title', e.target.value)} placeholder={`${property.name} – Hotel in …`} maxLength={70} className={inputCls} />
					</label>
					<label data-ev-id="ev_193f07e789" className={labelCls}>
						<span data-ev-id="ev_67f13d443a" className="flex justify-between">Beschreibung <Counter value={form.seo_description} max={160} /></span>
						<textarea data-ev-id="ev_ef57f2c5a7" rows={3} value={form.seo_description} onChange={(e) => set('seo_description', e.target.value)} maxLength={170} className={`${inputCls} resize-y`} placeholder="Was macht Ihr Haus besonders? Lage, Ausstattung, Angebote …" />
					</label>
					<label data-ev-id="ev_d443703775" className={labelCls}>
						Suchbegriffe (durch Komma getrennt)
						<input data-ev-id="ev_f40ccf1a95" value={form.seo_keywords} onChange={(e) => set('seo_keywords', e.target.value)} placeholder="Hotel Garmisch, Wellness, Familienurlaub" maxLength={300} className={inputCls} />
					</label>
					<ImageUpload
            propertyId={property.id}
            path={form.og_image_path}
            onChange={(p) => set('og_image_path', p)}
            label="Vorschaubild beim Teilen"
            hint="Empfohlen: 1200 × 630 Pixel. Ohne eigenes Bild wird Ihr Titelbild verwendet." />
          
					<Toggle
            checked={form.seo_noindex}
            onChange={(v) => set('seo_noindex', v)}
            label="Seite vor Suchmaschinen verbergen"
            description="Sinnvoll, solange Ihre Seite noch im Aufbau ist." />
          
				</section>
				<SaveBar busy={busy} saved={saved} error={error} />
			</div>

			<aside data-ev-id="ev_68a8212712" aria-label="Google-Vorschau" className="lg:sticky lg:top-6 lg:self-start">
				<p data-ev-id="ev_71d630d92f" className="mb-2 text-sm font-medium text-muted-foreground">Vorschau in der Google-Suche</p>
				<div data-ev-id="ev_1facc7cb87" className="rounded-xl border border-border bg-white p-5 shadow-sm">
					<p data-ev-id="ev_6d541ab334" className="truncate text-xs text-ink/70">{canonicalFor(property)}</p>
					<p data-ev-id="ev_db3f40752a" className="mt-1 line-clamp-2 text-lg leading-snug text-[#1a0dab]">{previewTitle}</p>
					<p data-ev-id="ev_bdcb91d95f" className="mt-1 line-clamp-3 text-sm text-ink/75">{previewDesc}</p>
				</div>
				{form.seo_noindex && <p data-ev-id="ev_bac607ff72" className="mt-3 text-sm font-medium text-red-700">Die Seite wird aktuell nicht in Suchmaschinen angezeigt.</p>}
			</aside>
		</form>);

}