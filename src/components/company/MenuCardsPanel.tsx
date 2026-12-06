import { useRef, useState, type FormEvent } from 'react';
import { ExternalLink, FileText, Trash2, Upload, Wine, UtensilsCrossed } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/helpers';
import { SaveBar } from '@/components/company/SaveBar';
import { Spinner } from '@/components/ui-bits';
import { btnGhost, btnSecondary, cardCls } from '@/lib/ui';
import { mediaUrl, removeMedia, uploadDocument } from '@/lib/media';
import { usePropertySave } from '@/hooks/use-property-save';

type Property = Tables<'properties'>;

/** Gasthaus: upload food and drinks menu as PDF, shown on the public page. */
export function MenuCardsPanel({ property, onSaved }: {property: Property;onSaved: (p: Property) => void;}) {
  const { save, busy, error, setError, saved, setSaved } = usePropertySave(property, onSaved);
  const [food, setFood] = useState<string | null>(property.menu_path);
  const [drinks, setDrinks] = useState<string | null>(property.drinks_menu_path);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const oldFood = property.menu_path;
    const oldDrinks = property.drinks_menu_path;
    const ok = await save({ menu_path: food, drinks_menu_path: drinks });
    if (ok === false) return;
    // Remove replaced files so no outdated menus stay online
    if (oldFood && oldFood !== food) removeMedia(oldFood);
    if (oldDrinks && oldDrinks !== drinks) removeMedia(oldDrinks);
  }

  return (
    <form data-ev-id="ev_6767b55357" onSubmit={submit} className="flex flex-col gap-6">
      <section data-ev-id="ev_e9fba22c06" className={`${cardCls} flex flex-col gap-2 p-6`}>
        <h2 data-ev-id="ev_96ab6b5be9" className="font-heading text-lg font-semibold">Speise- & Getränkekarte</h2>
        <p data-ev-id="ev_c3e55916a9" className="text-sm text-muted-foreground text-pretty">
          Laden Sie Ihre Karten als PDF hoch. Gäste können sie auf Ihrer Gasthaus-Seite direkt öffnen. Haben Sie nur eine gemeinsame Karte, laden Sie diese als Speisekarte hoch.
        </p>
      </section>
      <div data-ev-id="ev_3f3758f951" className="grid gap-6 md:grid-cols-2">
        <PdfField
          propertyId={property.id}
          icon={UtensilsCrossed}
          title="Speisekarte"
          path={food}
          onChange={(p) => {
            setFood(p);
            setSaved(false);
          }}
          onError={setError} />
        <PdfField
          propertyId={property.id}
          icon={Wine}
          title="Getränkekarte"
          path={drinks}
          onChange={(p) => {
            setDrinks(p);
            setSaved(false);
          }}
          onError={setError} />
      </div>
      <SaveBar busy={busy} saved={saved} error={error} />
    </form>);

}

function PdfField({ propertyId, icon: Icon, title, path, onChange, onError }: {propertyId: string;icon: typeof FileText;title: string;path: string | null;onChange: (p: string | null) => void;onError: (e: string | null) => void;}) {
  const ref = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const url = mediaUrl(path);

  async function pick(file: File | undefined) {
    if (!file) return;
    if (ref.current) ref.current.value = '';
    if (file.type !== 'application/pdf') return onError('Bitte laden Sie eine PDF-Datei hoch.');
    onError(null);
    setUploading(true);
    const res = await uploadDocument(propertyId, file);
    setUploading(false);
    if (res.error) return onError(res.error);
    if (res.path) onChange(res.path);
  }

  return (
    <section data-ev-id="ev_d91948a7e8" className={`${cardCls} flex flex-col gap-4 p-6`}>
      <h3 data-ev-id="ev_02606b8f16" className="flex items-center gap-2 font-heading font-semibold">
        <Icon className="h-5 w-5 text-primary" aria-hidden="true" /> {title}
      </h3>
      <div data-ev-id="ev_c0c8d4b81a" className="flex min-h-24 items-center gap-3 rounded-lg border border-dashed border-border bg-muted px-4 py-4">
        <FileText className={`h-8 w-8 shrink-0 ${url ? 'text-primary' : 'text-muted-foreground/50'}`} aria-hidden="true" />
        {url ?
        <a data-ev-id="ev_aac9dab4fc" href={url} target="_blank" rel="noopener" className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
            {title} ansehen <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a> :

        <p data-ev-id="ev_7861551f51" className="text-sm text-muted-foreground">Noch keine {title} hochgeladen.</p>
        }
      </div>
      <input data-ev-id="ev_a933740902" ref={ref} type="file" accept="application/pdf" className="sr-only" aria-label={`${title} hochladen`} onChange={(e) => pick(e.target.files?.[0])} />
      <div data-ev-id="ev_ceeaff685e" className="flex flex-wrap items-center gap-2">
        <button data-ev-id="ev_ae300b13e1" type="button" onClick={() => ref.current?.click()} disabled={uploading} className={btnSecondary}>
          {uploading ? <Spinner className="h-4 w-4 border-2" /> : <Upload className="h-4 w-4" aria-hidden="true" />} {url ? 'PDF ersetzen' : 'PDF hochladen'}
        </button>
        {url &&
        <button data-ev-id="ev_5e5c5233ea" type="button" onClick={() => onChange(null)} className={`${btnGhost} text-red-700`}>
            <Trash2 className="h-4 w-4" aria-hidden="true" /> Entfernen
          </button>
        }
      </div>
      <p data-ev-id="ev_825dfda13f" className="text-xs text-muted-foreground">Nur PDF, max. 10 MB. Nach dem Hochladen bitte speichern.</p>
    </section>);

}