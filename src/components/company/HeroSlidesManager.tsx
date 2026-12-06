import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, ImagePlus, Trash2 } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/helpers';
import { supabase } from '@/integrations/supabase/client';
import { ErrorNote, Spinner } from '@/components/ui-bits';
import { btnGhost, btnPrimary, cardCls, inputCls } from '@/lib/ui';
import { mediaUrl, removeMedia, uploadMedia } from '@/lib/media';

type Slide = Tables<'property_images'>;
const MAX_SLIDES = 8;

export function HeroSlidesManager({ propertyId }: {propertyId: string;}) {
  const [slides, setSlides] = useState<Slide[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    if (!supabase) return;
    const { data, error: err } = await supabase.
    from('property_images').
    select('*').
    eq('property_id', propertyId).
    eq('kind', 'hero').
    order('sort_order');
    if (err) setError(err.message);
    setSlides(data ?? []);
    setLoading(false);
  }, [propertyId]);

  useEffect(() => {
    load();
  }, [load]);

  async function addFiles(files: FileList | null) {
    if (!supabase || !files?.length) return;
    setBusy(true);
    setError(null);
    const list = Array.from(files).slice(0, MAX_SLIDES - slides.length);
    let order = slides.length;
    for (const file of list) {
      const res = await uploadMedia(propertyId, file);
      if (res.error || !res.path) {
        setError(res.error ?? 'Upload fehlgeschlagen.');
        continue;
      }
      const { data, error: err } = await supabase.
      from('property_images').
      insert({ property_id: propertyId, path: res.path, kind: 'hero', sort_order: order++ }).
      select().
      single();
      if (err) setError(err.message);
      if (data) setSlides((s) => [...s, data]);
    }
    setBusy(false);
    if (inputRef.current) inputRef.current.value = '';
  }

  async function updateText(slide: Slide, field: 'title' | 'subtitle', value: string) {
    if (!supabase) return;
    const { error: err } = await supabase.
    from('property_images').
    update(field === 'title' ? { title: value.trim() || null } : { subtitle: value.trim() || null }).
    eq('id', slide.id).
    eq('property_id', propertyId);
    if (err) setError(err.message);
  }

  async function move(index: number, dir: -1 | 1) {
    if (!supabase) return;
    const target = index + dir;
    if (target < 0 || target >= slides.length) return;
    const next = [...slides];
    [next[index], next[target]] = [next[target], next[index]];
    const ordered = next.map((s, i) => ({ ...s, sort_order: i }));
    setSlides(ordered);
    await Promise.all(
      [ordered[index], ordered[target]].map((s) =>
      supabase!.from('property_images').update({ sort_order: s.sort_order }).eq('id', s.id).eq('property_id', propertyId)
      )
    );
  }

  async function remove(slide: Slide) {
    if (!supabase || !window.confirm('Dieses Slider-Bild entfernen?')) return;
    const { error: err } = await supabase.from('property_images').delete().eq('id', slide.id).eq('property_id', propertyId);
    if (err) return setError(err.message);
    await removeMedia(slide.path);
    setSlides((s) => s.filter((x) => x.id !== slide.id));
  }

  return (
    <section data-ev-id="ev_546a90e06f" className={`${cardCls} flex flex-col gap-4 p-6`}>
			<div data-ev-id="ev_9c95373e03" className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
				<div data-ev-id="ev_1c56bf7af0">
					<h2 data-ev-id="ev_d08dddc56f" className="font-heading text-lg font-semibold">Hero-Slider</h2>
					<p data-ev-id="ev_17359688ea" className="text-sm text-muted-foreground">
						Bis zu {MAX_SLIDES} große Bilder oben auf Ihrer Hotelseite, jeweils mit optionaler Überschrift. Ohne Slider wird das Coverbild gezeigt.
					</p>
				</div>
				<button data-ev-id="ev_3b59cd62db" type="button" onClick={() => inputRef.current?.click()} disabled={busy || slides.length >= MAX_SLIDES} className={btnPrimary}>
					<ImagePlus className="h-4 w-4" aria-hidden="true" /> {busy ? 'Lädt hoch …' : 'Bilder hinzufügen'}
				</button>
				<input data-ev-id="ev_fce8547838"
        ref={inputRef}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        aria-label="Slider-Bilder hochladen"
        onChange={(e) => addFiles(e.target.files)} />
        
			</div>
			<ErrorNote message={error} />
			{loading ?
      <Spinner /> :
      slides.length === 0 ?
      <p data-ev-id="ev_9d5c0ee56c" className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">Noch keine Slider-Bilder.</p> :

      <ol data-ev-id="ev_55c21e785a" className="flex flex-col gap-3">
					{slides.map((s, i) =>
        <li data-ev-id="ev_7fe2be3f53" key={s.id} className="grid gap-3 rounded-lg border border-border p-3 sm:grid-cols-[9rem_1fr_auto] sm:items-center">
							<img data-ev-id="ev_5c4d834890" src={mediaUrl(s.path) ?? ''} alt={`Slide ${i + 1}`} className="aspect-[16/9] w-full rounded-md object-cover" />
							<div data-ev-id="ev_7cf6eb3cb8" className="grid gap-2">
								<input data-ev-id="ev_121964eb88"
            defaultValue={s.title ?? ''}
            onBlur={(e) => updateText(s, 'title', e.target.value)}
            placeholder="Überschrift (optional)"
            aria-label={`Überschrift Slide ${i + 1}`}
            className={`${inputCls} !mt-0`} />
            
								<input data-ev-id="ev_a6e11066df"
            defaultValue={s.subtitle ?? ''}
            onBlur={(e) => updateText(s, 'subtitle', e.target.value)}
            placeholder="Untertitel (optional)"
            aria-label={`Untertitel Slide ${i + 1}`}
            className={`${inputCls} !mt-0`} />
            
							</div>
							<div data-ev-id="ev_eecc8fc2b1" className="flex gap-1">
								<button data-ev-id="ev_ba79efb1c0" type="button" onClick={() => move(i, -1)} disabled={i === 0} className={btnGhost} aria-label="Nach oben">
									<ArrowUp className="h-4 w-4" aria-hidden="true" />
								</button>
								<button data-ev-id="ev_92b070c5c8" type="button" onClick={() => move(i, 1)} disabled={i === slides.length - 1} className={btnGhost} aria-label="Nach unten">
									<ArrowDown className="h-4 w-4" aria-hidden="true" />
								</button>
								<button data-ev-id="ev_0ee46f0f80" type="button" onClick={() => remove(s)} className={`${btnGhost} text-red-700`} aria-label="Entfernen">
									<Trash2 className="h-4 w-4" aria-hidden="true" />
								</button>
							</div>
						</li>
        )}
				</ol>
      }
			<p data-ev-id="ev_51b154f696" className="text-xs text-muted-foreground">Überschriften werden beim Verlassen des Feldes automatisch gespeichert.</p>
		</section>);

}