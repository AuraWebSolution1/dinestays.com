import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';

export interface LightboxLabels {
  dialog: string;
  close: string;
  prev: string;
  next: string;
  image: (n: number, total: number) => string;
  show: (n: number) => string;
}

const DE_LABELS: LightboxLabels = {
  dialog: 'Bildergalerie',
  close: 'Galerie schließen',
  prev: 'Vorheriges Bild',
  next: 'Nächstes Bild',
  image: (n, total) => `Bild ${n} von ${total}`,
  show: (n) => `Bild ${n} anzeigen`
};

/** Fullscreen image viewer with arrows, thumbnails, keyboard and swipe support. */
export function GalleryLightbox({ images, captions, title, start = 0, onClose, labels = DE_LABELS }: {images: string[];captions?: string[];title: string;start?: number;onClose: () => void;labels?: LightboxLabels;}) {
  const [index, setIndex] = useState(start);
  const closeRef = useRef<HTMLButtonElement>(null);
  const touchX = useRef<number | null>(null);
  const count = images.length;
  const go = useCallback((d: number) => setIndex((i) => (i + d + count) % count), [count]);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') go(1);
      if (e.key === 'ArrowLeft') go(-1);
    };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose, go]);

  return (
    <div data-ev-id="ev_glb_root" role="dialog" aria-modal="true" aria-label={`${labels.dialog} ${title}`} className="fixed inset-0 z-[80] flex flex-col bg-black/95 text-white" onClick={onClose}>
      <div data-ev-id="ev_glb_top" className="flex items-center justify-between gap-4 px-4 py-3" onClick={(e) => e.stopPropagation()}>
        <p data-ev-id="ev_glb_title" className="min-w-0 truncate font-heading font-semibold">{title} <span data-ev-id="ev_glb_count" className="ml-2 text-sm font-normal text-white/70" aria-live="polite">{index + 1} / {count}</span></p>
        <button data-ev-id="ev_glb_close" ref={closeRef} type="button" onClick={onClose} aria-label={labels.close} className="grid h-11 w-11 shrink-0 place-items-center rounded-md hover:bg-white/10">
          <X className="h-6 w-6" aria-hidden="true" />
        </button>
      </div>
      <div data-ev-id="ev_glb_stage" className="relative flex min-h-0 flex-1 items-center justify-center px-2 sm:px-16"
      onClick={(e) => e.stopPropagation()}
      onTouchStart={(e) => touchX.current = e.touches[0].clientX}
      onTouchEnd={(e) => {
        if (touchX.current == null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
        touchX.current = null;
      }}>
        <figure data-ev-id="ev_glb_fig" className="flex max-h-full max-w-full flex-col items-center gap-3">
          <img data-ev-id="ev_glb_img" key={images[index]} src={images[index]} alt={captions?.[index] || `${title} – ${labels.image(index + 1, count)}`} className="max-h-[calc(100vh-14rem)] max-w-full rounded-md object-contain" />
          {captions?.[index] && <figcaption data-ev-id="ev_glb_cap" className="max-w-2xl text-center text-sm text-white/85 text-pretty">{captions[index]}</figcaption>}
        </figure>
        {count > 1 &&
        <>
            <button data-ev-id="ev_glb_prev" type="button" onClick={() => go(-1)} aria-label={labels.prev} className="absolute left-2 top-1/2 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full bg-white/15 backdrop-blur hover:bg-white/25 sm:left-4">
              <ChevronLeft className="h-6 w-6" aria-hidden="true" />
            </button>
            <button data-ev-id="ev_glb_next" type="button" onClick={() => go(1)} aria-label={labels.next} className="absolute right-2 top-1/2 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full bg-white/15 backdrop-blur hover:bg-white/25 sm:right-4">
              <ChevronRight className="h-6 w-6" aria-hidden="true" />
            </button>
          </>
        }
      </div>
      {count > 1 &&
      <div data-ev-id="ev_glb_thumbs" className="flex justify-center gap-2 overflow-x-auto px-4 py-4" onClick={(e) => e.stopPropagation()}>
          {images.map((src, i) =>
        <button data-ev-id="ev_glb_thumb" key={src} type="button" onClick={() => setIndex(i)} aria-label={labels.show(i + 1)} aria-current={i === index ? 'true' : undefined} className={`h-14 w-20 shrink-0 overflow-hidden rounded-md ring-2 transition ${i === index ? 'ring-white' : 'opacity-60 ring-transparent hover:opacity-100'}`}>
              <img data-ev-id="ev_glb_thumb_img" src={src} alt="" className="h-full w-full object-cover" />
            </button>
        )}
        </div>
      }
    </div>);

}
