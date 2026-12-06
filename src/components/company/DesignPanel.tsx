import { useState, type FormEvent } from 'react';
import { LayoutTemplate, Palette } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/helpers';
import { Toggle } from '@/components/ui-bits';
import { ImageUpload } from '@/components/company/ImageUpload';
import { HeroSlidesManager } from '@/components/company/HeroSlidesManager';
import { ColorField, SaveBar } from '@/components/company/SaveBar';
import { cardCls, inputCls, labelCls } from '@/lib/ui';
import { removeMedia } from '@/lib/media';
import { usePropertySave } from '@/hooks/use-property-save';

type Property = Tables<'properties'>;
const HEX = /^#[0-9a-fA-F]{6}$/;

export function DesignPanel({ property, onSaved }: {property: Property;onSaved: (p: Property) => void;}) {
  const { save, busy, error, setError, saved, setSaved } = usePropertySave(property, onSaved);
  const [form, setForm] = useState({
    tagline: property.tagline ?? '',
    logo_path: property.logo_path,
    cover_path: property.cover_path,
    brand_color: property.brand_color,
    accent_color: property.accent_color,
    booking_headline: property.booking_headline ?? '',
    booking_cta_label: property.booking_cta_label ?? '',
    booking_info_text: property.booking_info_text ?? '',
    booking_require_phone: property.booking_require_phone,
    booking_show_offers: property.booking_show_offers,
    children_allowed: property.children_allowed,
    children_max_age: String(property.children_max_age)
  });

  function set<K extends keyof typeof form>(k: K, v: (typeof form)[K]) {
    setForm((f) => ({ ...f, [k]: v }));
    setSaved(false);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!HEX.test(form.brand_color) || !HEX.test(form.accent_color)) return setError('Bitte geben Sie gültige Farben im Format #RRGGBB an.');
    const ok = await save({
      tagline: form.tagline.trim() || null,
      logo_path: form.logo_path,
      cover_path: form.cover_path,
      brand_color: form.brand_color,
      accent_color: form.accent_color,
      booking_headline: form.booking_headline.trim() || null,
      booking_cta_label: form.booking_cta_label.trim() || null,
      booking_info_text: form.booking_info_text.trim() || null,
      booking_require_phone: form.booking_require_phone,
      booking_show_offers: form.booking_show_offers,
      children_allowed: form.children_allowed,
      children_max_age: Math.min(17, Math.max(1, Math.floor(Number(form.children_max_age)) || 12))
    });
    if (ok) {
      if (property.logo_path && property.logo_path !== form.logo_path) await removeMedia(property.logo_path);
      if (property.cover_path && property.cover_path !== form.cover_path) await removeMedia(property.cover_path);
    }
  }

  return (
    <div data-ev-id="ev_ac74dcb286" className="flex flex-col gap-6">
			<form data-ev-id="ev_9a1e18854b" onSubmit={submit} className="flex flex-col gap-6">
				<section data-ev-id="ev_f737819402" className={`${cardCls} flex flex-col gap-5 p-6`}>
					<h2 data-ev-id="ev_85482f8b55" className="flex items-center gap-2 font-heading text-lg font-semibold">
						<Palette className="h-5 w-5 text-primary" aria-hidden="true" /> Marke & Bilder
					</h2>
					<div data-ev-id="ev_923a6d0545" className="grid gap-6 md:grid-cols-[14rem_1fr]">
						<ImageUpload
              propertyId={property.id}
              path={form.logo_path}
              onChange={(p) => set('logo_path', p)}
              label="Logo"
              aspect="aspect-[3/2]"
              fit="contain"
              hint="Am besten PNG mit transparentem Hintergrund" />
            
						<ImageUpload
              propertyId={property.id}
              path={form.cover_path}
              onChange={(p) => set('cover_path', p)}
              label="Coverbild"
              aspect="aspect-[21/9]"
              hint="Querformat, mind. 1920 px breit · erscheint in der Übersicht und als Hero-Bild ohne Slider" />
            
					</div>
					<label data-ev-id="ev_7cf59397c6" className={labelCls}>
						Slogan
						<input data-ev-id="ev_43bfea813c" value={form.tagline} onChange={(e) => set('tagline', e.target.value)} placeholder="z. B. Ihr Boutique-Hotel am Seeufer" maxLength={120} className={inputCls} />
					</label>
					<div data-ev-id="ev_fb1f458e6e" className="grid gap-4 sm:grid-cols-2">
						<ColorField label="Markenfarbe" value={form.brand_color} onChange={(v) => set('brand_color', v)} />
						<ColorField label="Akzentfarbe (Buttons)" value={form.accent_color} onChange={(v) => set('accent_color', v)} />
					</div>
					<div data-ev-id="ev_589f43965a" className="flex flex-wrap items-center gap-3 rounded-lg bg-muted p-4" aria-hidden="true">
						<span data-ev-id="ev_b0975afb3d" className="rounded-md px-4 py-2 text-sm font-semibold text-white" style={{ background: HEX.test(form.brand_color) ? form.brand_color : undefined }}>
							Markenfarbe
						</span>
						<span data-ev-id="ev_81667a6fc8" className="rounded-md px-4 py-2 text-sm font-semibold text-white" style={{ background: HEX.test(form.accent_color) ? form.accent_color : undefined }}>
							{form.booking_cta_label || 'Jetzt anfragen'}
						</span>
						<span data-ev-id="ev_039a9f0988" className="text-sm text-muted-foreground">Vorschau – gilt für Hotelseite und E-Mails</span>
					</div>
				</section>

				<section data-ev-id="ev_b300e5a6e2" className={`${cardCls} grid gap-5 p-6 sm:grid-cols-2`}>
					<h2 data-ev-id="ev_b6461a983f" className="flex items-center gap-2 font-heading text-lg font-semibold sm:col-span-2">
						<LayoutTemplate className="h-5 w-5 text-primary" aria-hidden="true" /> Buchungsmaske
					</h2>
					<label data-ev-id="ev_4b0cf492e8" className={labelCls}>
						Überschrift
						<input data-ev-id="ev_2cf30f9dfe" value={form.booking_headline} onChange={(e) => set('booking_headline', e.target.value)} placeholder="Anfrage senden" className={inputCls} />
					</label>
					<label data-ev-id="ev_d9db4daf57" className={labelCls}>
						Button-Text
						<input data-ev-id="ev_a1f1d742af" value={form.booking_cta_label} onChange={(e) => set('booking_cta_label', e.target.value)} placeholder="Unverbindlich anfragen" className={inputCls} />
					</label>
					<label data-ev-id="ev_36c804696a" className={`${labelCls} sm:col-span-2`}>
						Hinweistext unter dem Formular
						<textarea data-ev-id="ev_611c017f8d"
            rows={2}
            value={form.booking_info_text}
            onChange={(e) => set('booking_info_text', e.target.value)}
            placeholder="z. B. Haustiere auf Anfrage · Kurtaxe 2,50 € p. P./Nacht vor Ort"
            className={`${inputCls} resize-y`} />
            
					</label>
					<Toggle checked={form.booking_require_phone} onChange={(v) => set('booking_require_phone', v)} label="Telefonnummer abfragen" description="Pflichtfeld in der Buchungsmaske" />
					<Toggle checked={form.booking_show_offers} onChange={(v) => set('booking_show_offers', v)} label="Extras zum Mitbuchen anbieten" description="Ihre aktiven Angebote als Auswahl" />
					<Toggle checked={form.children_allowed} onChange={(v) => set('children_allowed', v)} label="Kinder in der Buchungsmaske abfragen" description="Gäste geben Erwachsene und Kinder getrennt an" />
					{form.children_allowed &&
          <label data-ev-id="ev_a5b2e518a5" className={labelCls}>
							Als Kind gilt bis einschließlich (Jahre)
							<input data-ev-id="ev_d2dfbffab0" type="number" min={1} max={17} value={form.children_max_age} onChange={(e) => set('children_max_age', e.target.value)} className={inputCls} />
						</label>
          }
				</section>

				<SaveBar busy={busy} saved={saved} error={error} />
			</form>

			<HeroSlidesManager propertyId={property.id} />
		</div>);

}