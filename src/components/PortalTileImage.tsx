import { useMemo, useState } from 'react';
import { BedDouble, Images } from 'lucide-react';
import { GalleryLightbox } from '@/components/GalleryLightbox';
import { mediaUrl } from '@/lib/media';

export interface TileRoom {
  name: string;
  active: boolean;
  sort_order: number;
  gallery_paths: string[];
  gallery_captions: string[];
}

interface Photo {
  src: string;
  caption: string;
}

/**
 * Tile image on the portal lists: click opens the gallery with the business photos (with titles),
 * followed by the photos of every active room / flat. Room chips jump straight to that room's photos.
 */
export function PortalTileImage({
  cover,
  gallery,
  captions,
  rooms,
  name
}: {cover: string;gallery: string[] | null | undefined;captions?: string[] | null;rooms?: TileRoom[] | null;name: string;}) {
  const [open, setOpen] = useState<number | null>(null);

  const { photos, roomStarts } = useMemo(() => {
    const own: Photo[] = (gallery ?? []).
    map((p, i) => ({ src: mediaUrl(p) ?? '', caption: captions?.[i] ?? '' })).
    filter((x) => x.src);
    const list: Photo[] = own.some((x) => x.src === cover) ? own : [{ src: cover, caption: '' }, ...own];
    const starts: {name: string;start: number;count: number;}[] = [];
    [...(rooms ?? [])].
    filter((r) => r.active && r.gallery_paths?.length).
    sort((a, b) => a.sort_order - b.sort_order).
    forEach((r) => {
      const items = r.gallery_paths.
      map((p, i) => {
        const c = r.gallery_captions?.[i]?.trim();
        return { src: mediaUrl(p) ?? '', caption: c ? `${r.name} – ${c}` : r.name };
      }).
      filter((x) => x.src);
      if (!items.length) return;
      starts.push({ name: r.name, start: list.length, count: items.length });
      list.push(...items);
    });
    return { photos: list, roomStarts: starts };
  }, [cover, gallery, captions, rooms]);

  const total = photos.length;

  return (
    <>
      <button data-ev-id="ev_pti_btn" type="button" onClick={() => setOpen(0)} className="group relative block w-full overflow-hidden" aria-label={`Bilder von ${name} ansehen (${total})`}>
        <img data-ev-id="ev_pti_img" src={cover} alt="" loading="lazy" className="aspect-[16/10] w-full object-cover transition duration-300 group-hover:scale-[1.03] motion-reduce:transition-none" />
        <span data-ev-id="ev_pti_badge" className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-md bg-black/65 px-2.5 py-1.5 text-xs font-semibold text-white backdrop-blur">
          <Images className="h-3.5 w-3.5" aria-hidden="true" /> {total > 1 ? `${total} Bilder` : 'Vergrößern'}
        </span>
      </button>
      {roomStarts.length > 0 &&
      <ul data-ev-id="ev_pti_rooms" className="flex gap-1.5 overflow-x-auto border-b border-border px-5 py-2.5" aria-label={`Fotos der Zimmer und Wohnungen von ${name}`}>
          {roomStarts.map((r) =>
        <li data-ev-id="ev_pti_room" key={r.start} className="shrink-0">
              <button data-ev-id="ev_pti_room_btn" type="button" onClick={() => setOpen(r.start)} className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-border bg-muted/60 px-2.5 text-xs font-medium hover:border-primary hover:text-primary" aria-label={`Fotos von ${r.name} ansehen (${r.count})`}>
                <BedDouble className="h-3.5 w-3.5" aria-hidden="true" /> {r.name}
                <span data-ev-id="ev_pti_room_n" className="text-muted-foreground">{r.count}</span>
              </button>
            </li>
        )}
        </ul>
      }
      {open != null &&
      <GalleryLightbox images={photos.map((p) => p.src)} captions={photos.map((p) => p.caption)} title={name} start={open} onClose={() => setOpen(null)} />
      }
    </>);

}
