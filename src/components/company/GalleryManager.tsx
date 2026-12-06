import { useRef, useState, type DragEvent } from 'react';
import { ArrowLeft, ArrowRight, GripVertical, ImagePlus, Star, Trash2 } from 'lucide-react';
import { Spinner } from '@/components/ui-bits';
import { mediaUrl, uploadMedia } from '@/lib/media';
import { btnGhost, btnSecondary, inputCls } from '@/lib/ui';

import { CAPTION_MAX, type GalleryItem } from '@/lib/gallery';

/**
 * Gallery manager: upload, sort (drag & drop or arrow buttons), set a title per photo,
 * mark a main photo and delete single photos. Changes are only persisted by the parent's save.
 */
export function GalleryManager({
  propertyId,
  items,
  onChange,
  max = 5,
  label = 'Bilder'
}: {propertyId: string;items: GalleryItem[];onChange: (items: GalleryItem[]) => void;max?: number;label?: string;}) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);
  const [status, setStatus] = useState('');
  const ref = useRef<HTMLInputElement>(null);
  const free = max - items.length;

  async function pick(files: FileList | null) {
    if (!files?.length) return;
    const list = Array.from(files).slice(0, free);
    if (ref.current) ref.current.value = '';
    setError(files.length > free ? `Es sind maximal ${max} Bilder möglich – ${files.length - free} wurde(n) nicht übernommen.` : null);
    setUploading(true);
    const added: GalleryItem[] = [];
    for (const f of list) {
      const res = await uploadMedia(propertyId, f);
      if (res.error) {
        setError(res.error);
        break;
      }
      if (res.path) added.push({ path: res.path, caption: '' });
    }
    setUploading(false);
    if (added.length) {
      onChange([...items, ...added].slice(0, max));
      setStatus(`${added.length} Bild(er) hinzugefügt.`);
    }
  }

  function moveTo(from: number, to: number) {
    if (from === to || to < 0 || to >= items.length) return;
    const n = [...items];
    const [it] = n.splice(from, 1);
    n.splice(to, 0, it);
    onChange(n);
    setStatus(`Bild jetzt an Position ${to + 1}.`);
  }

  function remove(i: number) {
    if (!window.confirm(`Bild ${i + 1}${items[i].caption ? ` „${items[i].caption}“` : ''} entfernen?`)) return;
    onChange(items.filter((_, x) => x !== i));
    setStatus(`Bild ${i + 1} entfernt.`);
  }

  function onDrop(e: DragEvent, to: number) {
    e.preventDefault();
    if (dragIndex != null) moveTo(dragIndex, to);
    setDragIndex(null);
    setOverIndex(null);
  }

  return (
    <div data-ev-id="ev_gm_root" className="flex flex-col gap-4">
      <ul data-ev-id="ev_gm_grid" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((it, i) =>
        <li data-ev-id="ev_gm_item"
        key={it.path}
        draggable
        onDragStart={() => setDragIndex(i)}
        onDragOver={(e) => {e.preventDefault();setOverIndex(i);}}
        onDragLeave={() => setOverIndex((o) => o === i ? null : o)}
        onDrop={(e) => onDrop(e, i)}
        onDragEnd={() => {setDragIndex(null);setOverIndex(null);}}
        className={`flex flex-col gap-2 rounded-xl border bg-card p-2.5 transition ${overIndex === i && dragIndex !== i ? 'border-primary ring-2 ring-primary/30' : 'border-border'} ${dragIndex === i ? 'opacity-50' : ''}`}>
            <div data-ev-id="ev_gm_thumb" className="relative overflow-hidden rounded-lg">
              <img data-ev-id="ev_gm_img" src={mediaUrl(it.path) ?? ''} alt={it.caption || `${label} ${i + 1}`} className="aspect-[4/3] w-full object-cover" draggable={false} />
              <span data-ev-id="ev_gm_num" className="absolute left-1.5 top-1.5 flex items-center gap-1 rounded bg-black/65 px-1.5 py-0.5 text-xs font-semibold text-white">
                <GripVertical className="h-3.5 w-3.5 cursor-grab" aria-hidden="true" /> {i + 1}
              </span>
              {i === 0 &&
            <span data-ev-id="ev_gm_main" className="absolute right-1.5 top-1.5 flex items-center gap-1 rounded bg-primary px-1.5 py-0.5 text-xs font-semibold text-primary-foreground">
                  <Star className="h-3 w-3" aria-hidden="true" /> Hauptbild
                </span>
            }
            </div>
            <label data-ev-id="ev_gm_cap_label" className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
              Bildtitel
              <input data-ev-id="ev_gm_cap"
            value={it.caption}
            maxLength={CAPTION_MAX}
            onChange={(e) => onChange(items.map((x, xi) => xi === i ? { ...x, caption: e.target.value } : x))}
            placeholder="z. B. Doppelbett mit Bergblick"
            className={`${inputCls} !min-h-10 text-sm`} />
            </label>
            <div data-ev-id="ev_gm_actions" className="flex items-center justify-between gap-1">
              <div data-ev-id="ev_gm_move" className="flex gap-1">
                <button data-ev-id="ev_gm_left" type="button" disabled={i === 0} onClick={() => moveTo(i, i - 1)} className={btnGhost} aria-label={`Bild ${i + 1} nach vorne`}><ArrowLeft className="h-4 w-4" aria-hidden="true" /></button>
                <button data-ev-id="ev_gm_right" type="button" disabled={i === items.length - 1} onClick={() => moveTo(i, i + 1)} className={btnGhost} aria-label={`Bild ${i + 1} nach hinten`}><ArrowRight className="h-4 w-4" aria-hidden="true" /></button>
                {i > 0 && <button data-ev-id="ev_gm_star" type="button" onClick={() => moveTo(i, 0)} className={btnGhost} aria-label={`Bild ${i + 1} als Hauptbild verwenden`} title="Als Hauptbild verwenden"><Star className="h-4 w-4" aria-hidden="true" /></button>}
              </div>
              <button data-ev-id="ev_gm_del" type="button" onClick={() => remove(i)} className={`${btnGhost} text-red-700`} aria-label={`Bild ${i + 1} löschen`}>
                <Trash2 className="h-4 w-4" aria-hidden="true" /> Löschen
              </button>
            </div>
          </li>
        )}
        {free > 0 &&
        <li data-ev-id="ev_gm_add_li">
            <button data-ev-id="ev_gm_add" type="button" onClick={() => ref.current?.click()} disabled={uploading} className="flex aspect-[4/3] h-full min-h-40 w-full flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-border bg-muted text-sm font-medium text-muted-foreground transition hover:border-primary hover:text-primary">
              {uploading ? <Spinner className="h-6 w-6" /> : <ImagePlus className="h-6 w-6" aria-hidden="true" />}
              {uploading ? 'Lädt hoch …' : `Bild hinzufügen (${items.length}/${max})`}
            </button>
          </li>
        }
      </ul>
      <input data-ev-id="ev_gm_file" ref={ref} type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" aria-label={`${label} hochladen`} onChange={(e) => pick(e.target.files)} />
      {error && <p data-ev-id="ev_gm_err" role="alert" className="text-sm text-red-700">{error}</p>}
      <p data-ev-id="ev_gm_status" className="sr-only" aria-live="polite">{status}</p>
      <div data-ev-id="ev_gm_foot" className="flex flex-wrap items-center justify-between gap-3">
        <p data-ev-id="ev_gm_hint" className="text-xs text-muted-foreground text-pretty">
          JPG, PNG oder WebP, max. 5 MB je Bild. Reihenfolge per Ziehen oder Pfeiltasten ändern – das erste Bild ist das Hauptbild. Änderungen werden erst beim Speichern übernommen.
        </p>
        {free > 0 && <button data-ev-id="ev_gm_add2" type="button" onClick={() => ref.current?.click()} disabled={uploading} className={btnSecondary}><ImagePlus className="h-4 w-4" aria-hidden="true" /> Bilder auswählen</button>}
      </div>
    </div>);

}
