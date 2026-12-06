import { useMemo, useState } from 'react';
import { Expand, Images } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/helpers';
import { GalleryLightbox } from '@/components/GalleryLightbox';
import { useHotelI18n } from '@/contexts/HotelI18nContext';
import { useLightboxLabels } from '@/hooks/use-lightbox-labels';
import { mediaUrl } from '@/lib/media';
import { cardCls } from '@/lib/ui';

/** Full photo gallery on the detail page of hotels, holiday flats and inns (same photos as on the portal tile). */
export function PropertyGallery({ property }: {property: Tables<'properties'>;}) {
  const { t } = useHotelI18n();
  const labels = useLightboxLabels();
  const [open, setOpen] = useState<number | null>(null);

  const photos = useMemo(() => {
    const list = (property.gallery_paths ?? []).
    map((p, i) => ({ src: mediaUrl(p), caption: property.gallery_captions?.[i] ?? '' })).
    filter((x): x is {src: string;caption: string;} => !!x.src);
    if (!list.length) return [];
    const cover = mediaUrl(property.showcase_image_path) ?? mediaUrl(property.cover_path);
    return cover && !list.some((x) => x.src === cover) ? [{ src: cover, caption: '' }, ...list] : list;
  }, [property.showcase_image_path, property.cover_path, property.gallery_paths, property.gallery_captions]);

  if (!photos.length) return null;
  const [first, ...rest] = photos;

  return (
    <section data-ev-id="ev_pg_root" id="galerie" className={`${cardCls} scroll-mt-6 p-6`} aria-labelledby="gallery-title">
      <div data-ev-id="ev_pg_head" className="mb-4 flex items-center justify-between gap-3">
        <h2 data-ev-id="ev_pg_title" id="gallery-title" className="flex items-center gap-2 font-heading text-xl font-semibold">
          <Images className="h-5 w-5 text-primary" aria-hidden="true" /> {t('Bildergalerie')}
        </h2>
        <button data-ev-id="ev_pg_all" type="button" onClick={() => setOpen(0)} className="inline-flex min-h-11 items-center gap-1.5 rounded-md px-3 text-sm font-semibold text-primary hover:bg-muted">
          <Expand className="h-4 w-4" aria-hidden="true" /> {t('Alle {n} Bilder ansehen', { n: String(photos.length) })}
        </button>
      </div>
      <ul data-ev-id="ev_pg_grid" className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:grid-rows-2">
        <li data-ev-id="ev_pg_main" className="col-span-2 sm:row-span-2">
          <Thumb src={first.src} caption={first.caption} label={first.caption || labels.show(1)} onClick={() => setOpen(0)} className="aspect-[4/3] sm:aspect-auto sm:h-full" />
        </li>
        {rest.map((p, i) =>
        <li data-ev-id="ev_pg_item" key={p.src}>
            <Thumb src={p.src} caption={p.caption} label={p.caption || labels.show(i + 2)} onClick={() => setOpen(i + 1)} className="aspect-[4/3]" />
          </li>
        )}
      </ul>
      {open != null &&
      <GalleryLightbox images={photos.map((p) => p.src)} captions={photos.map((p) => p.caption)} title={property.name} start={open} onClose={() => setOpen(null)} labels={labels} />
      }
    </section>);

}

function Thumb({ src, caption, label, onClick, className }: {src: string;caption: string;label: string;onClick: () => void;className: string;}) {
  return (
    <button data-ev-id="ev_pg_thumb" type="button" onClick={onClick} aria-label={label} className={`group relative block w-full overflow-hidden rounded-lg ${className}`}>
      <img data-ev-id="ev_pg_img" src={src} alt="" loading="lazy" className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.04] motion-reduce:transition-none" />
      {caption &&
      <span data-ev-id="ev_pg_cap" className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent px-3 pb-2 pt-6 text-left text-xs font-medium text-white sm:text-sm">
          {caption}
        </span>
      }
    </button>);

}
