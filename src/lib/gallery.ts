export interface GalleryItem {
  path: string;
  caption: string;
}

export const CAPTION_MAX = 80;

/** Builds editable items from the parallel path / caption arrays stored in the DB. */
export function toItems(paths: string[] | null | undefined, captions: string[] | null | undefined): GalleryItem[] {
  return (paths ?? []).map((path, i) => ({ path, caption: captions?.[i] ?? '' }));
}

export function fromItems(items: GalleryItem[]) {
  return {
    gallery_paths: items.map((i) => i.path),
    gallery_captions: items.map((i) => i.caption.trim().slice(0, CAPTION_MAX))
  };
}
