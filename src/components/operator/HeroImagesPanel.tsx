import { useEffect, useRef, useState } from 'react';
import { ImageUp, Loader2, RotateCcw } from 'lucide-react';
import hotelImg from '@/assets/generated/hero-lobby.webp';
import apartmentImg from '@/assets/generated/apartment-living.webp';
import restaurantImg from '@/assets/generated/restaurant-hero.webp';
import cafeImg from '@/assets/generated/cafe-hero.webp';
import { ErrorNote } from '@/components/ui-bits';
import { btnPrimary, btnSecondary, cardCls } from '@/lib/ui';
import { loadHeroPaths, platformMediaUrl, resetHeroImage, uploadHeroImage, type HeroSlot } from '@/lib/hero-images';

const SLOTS: {slot: HeroSlot;label: string;page: string;fallback: string;}[] = [
{ slot: 'hotel', label: 'Hotels', page: '/hotels', fallback: hotelImg },
{ slot: 'apartment', label: 'Ferienwohnungen', page: '/ferienwohnungen', fallback: apartmentImg },
{ slot: 'restaurant', label: 'Gasthäuser', page: '/gasthaeuser', fallback: restaurantImg },
{ slot: 'cafe', label: 'Cafés', page: '/cafes', fallback: cafeImg }];


export function HeroImagesPanel({ readOnly }: {readOnly?: boolean;}) {
  const [paths, setPaths] = useState<Partial<Record<HeroSlot, string>>>({});
  const [busy, setBusy] = useState<HeroSlot | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const inputs = useRef<Partial<Record<HeroSlot, HTMLInputElement | null>>>({});

  useEffect(() => {
    loadHeroPaths().then(setPaths);
  }, []);

  async function onFile(slot: HeroSlot, file: File | undefined) {
    if (!file) return;
    setBusy(slot);
    setError(null);
    setNotice(null);
    const { path, error: err } = await uploadHeroImage(slot, file, paths[slot]);
    setBusy(null);
    if (err || !path) return setError(err ?? 'Hochladen fehlgeschlagen.');
    setPaths((p) => ({ ...p, [slot]: path }));
    setNotice('Hintergrund gespeichert. Er ist sofort auf der Portalseite sichtbar.');
  }

  async function onReset(slot: HeroSlot) {
    setBusy(slot);
    setError(null);
    setNotice(null);
    const { error: err } = await resetHeroImage(slot, paths[slot]);
    setBusy(null);
    if (err) return setError(err);
    setPaths((p) => {
      const next = { ...p };
      delete next[slot];
      return next;
    });
    setNotice('Standardbild wiederhergestellt.');
  }

  return (
    <section data-ev-id="ev_hero_panel" aria-labelledby="hero-panel-title" className="flex flex-col gap-4">
      <div data-ev-id="ev_hero_panel_head">
        <h2 data-ev-id="ev_hero_panel_title" id="hero-panel-title" className="font-heading text-xl font-semibold">Hero-Hintergründe</h2>
        <p data-ev-id="ev_hero_panel_intro" className="mt-1 max-w-3xl text-sm text-muted-foreground text-pretty">
          Eigene Hintergrundbilder für den Kopfbereich der Portalseiten. Empfohlen: Querformat, mindestens 1920 × 800 Pixel, JPG, PNG oder WebP bis 5 MB. Der Text liegt hell auf dem Bild – eher ruhige, nicht zu helle Motive wählen.
        </p>
      </div>
      <ErrorNote message={error} />
      {notice && <p data-ev-id="ev_hero_panel_notice" role="status" className="rounded-md bg-emerald-50 px-4 py-3 text-sm text-emerald-800 ring-1 ring-emerald-200">{notice}</p>}

      <ul data-ev-id="ev_hero_panel_list" className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {SLOTS.map(({ slot, label, page, fallback }) => {
          const custom = platformMediaUrl(paths[slot]);
          const isBusy = busy === slot;
          return (
            <li data-ev-id="ev_hero_panel_item" key={slot} className={`${cardCls} flex flex-col overflow-hidden`}>
              <div data-ev-id="ev_hero_panel_preview" className="relative aspect-[12/5] bg-muted">
                <img data-ev-id="ev_hero_panel_img" src={custom ?? fallback} alt={`Aktueller Hintergrund ${label}`} className="h-full w-full object-cover" />
                <div data-ev-id="ev_hero_panel_shade" className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/40 to-transparent" aria-hidden="true" />
                <span data-ev-id="ev_hero_panel_label" className="absolute bottom-3 left-4 font-heading text-xl font-semibold text-white">{label}</span>
                <span data-ev-id="ev_hero_panel_state" className={`absolute right-3 top-3 rounded-md px-2 py-0.5 text-xs font-semibold ${custom ? 'bg-primary text-primary-foreground' : 'bg-white/90 text-ink'}`}>
                  {custom ? 'Eigenes Bild' : 'Standard'}
                </span>
              </div>
              <div data-ev-id="ev_hero_panel_actions" className="flex flex-col gap-2 p-4">
                <a data-ev-id="ev_hero_panel_link" href={page} target="_blank" rel="noreferrer" className="text-sm font-medium text-primary hover:underline">
                  Seite {page} ansehen
                </a>
                {!readOnly &&
                <div data-ev-id="ev_hero_panel_btns" className="flex flex-wrap gap-2">
                    <input data-ev-id="ev_hero_panel_input"
                  ref={(el) => {inputs.current[slot] = el;}}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  tabIndex={-1}
                  aria-hidden="true"
                  onChange={(e) => {
                    onFile(slot, e.target.files?.[0]);
                    e.target.value = '';
                  }} />
                    <button data-ev-id="ev_hero_panel_upload" type="button" disabled={isBusy} onClick={() => inputs.current[slot]?.click()} className={`${btnPrimary} flex-1`}>
                      {isBusy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <ImageUp className="h-4 w-4" aria-hidden="true" />}
                      {custom ? 'Bild ersetzen' : 'Bild hochladen'}
                    </button>
                    {custom &&
                  <button data-ev-id="ev_hero_panel_reset" type="button" disabled={isBusy} onClick={() => onReset(slot)} className={btnSecondary}>
                        <RotateCcw className="h-4 w-4" aria-hidden="true" /> Standard
                      </button>
                  }
                  </div>
                }
              </div>
            </li>);

        })}
      </ul>
    </section>);

}
