import { useState, type FormEvent } from 'react';
import { Images } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/helpers';
import { SaveBar } from '@/components/company/SaveBar';
import { GalleryManager } from '@/components/company/GalleryManager';
import { fromItems, toItems, type GalleryItem } from '@/lib/gallery';
import { usePropertySave } from '@/hooks/use-property-save';
import { removeMedia } from '@/lib/media';
import { cardCls } from '@/lib/ui';

type Property = Tables<'properties'>;
const MAX = 5;

const HINTS: Record<string, string> = {
  hotel: 'Zeigen Sie Zimmer, Bad, Frühstücksraum oder Aussicht.',
  apartment: 'Zeigen Sie Wohnzimmer, Küche, Schlafzimmer, Bad oder Balkon.',
  restaurant: 'Zeigen Sie Gaststube, Biergarten, Gerichte oder Ihr Team.'
};

/** Gallery manager for the property: up to 5 photos with titles, shown on portal tiles and the detail page. */
export function GalleryPanel({ property, onSaved }: {property: Property;onSaved: (p: Property) => void;}) {
  const { save, busy, error, saved, setSaved } = usePropertySave(property, onSaved);
  const [items, setItems] = useState<GalleryItem[]>(() => toItems(property.gallery_paths, property.gallery_captions));

  async function submit(e: FormEvent) {
    e.preventDefault();
    const old = property.gallery_paths ?? [];
    const next = fromItems(items);
    const ok = await save(next);
    if (ok) old.filter((p) => !next.gallery_paths.includes(p)).forEach((p) => removeMedia(p));
  }

  return (
    <form data-ev-id="ev_gp_form" onSubmit={submit} className="flex max-w-5xl flex-col gap-6">
      <section data-ev-id="ev_gp_card" className={`${cardCls} flex flex-col gap-5 p-6`}>
        <div data-ev-id="ev_gp_head">
          <h2 data-ev-id="ev_gp_title" className="flex items-center gap-2 font-heading text-lg font-semibold">
            <Images className="h-5 w-5 text-primary" aria-hidden="true" /> Galerie-Manager
          </h2>
          <p data-ev-id="ev_gp_text" className="mt-1 text-sm text-muted-foreground text-pretty">
            Bis zu {MAX} Bilder mit Titel. Sie erscheinen auf Ihrer Kachel im Buchungsportal und in der Bildergalerie Ihrer Detailseite. {HINTS[property.business_type] ?? HINTS.hotel}
          </p>
        </div>
        <GalleryManager propertyId={property.id} items={items} max={MAX} label="Galeriebild" onChange={(n) => {setItems(n);setSaved(false);}} />
      </section>
      <SaveBar busy={busy} saved={saved} error={error} />
    </form>);
}
