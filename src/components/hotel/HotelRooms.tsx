import { useState } from 'react';
import { Coffee, Images, ShieldCheck, Users } from 'lucide-react';
import { GalleryLightbox } from '@/components/GalleryLightbox';
import { useLightboxLabels } from '@/hooks/use-lightbox-labels';
import type { Tables } from '@/integrations/supabase/helpers';
import { cardCls, btnSecondary } from '@/lib/ui';
import { formatEuro } from '@/lib/format';
import { mediaUrl } from '@/lib/media';
import roomImg from '@/assets/generated/room.webp';
import { useHotelI18n } from '@/contexts/HotelI18nContext';

export function HotelRooms({
  rooms,
  plans,
  selectedId,
  onSelect





}: {rooms: Tables<'rooms'>[];plans: Tables<'rate_plans'>[];selectedId: string;onSelect: (id: string) => void;}) {
  const { t } = useHotelI18n();
  const labels = useLightboxLabels();
  const [viewer, setViewer] = useState<{room: Tables<'rooms'>;start: number;} | null>(null);
  if (rooms.length === 0) return null;
  return (
    <section data-ev-id="ev_657fbc8eab" aria-labelledby="rooms-title" className="flex flex-col gap-4">
			<h2 data-ev-id="ev_3d81400949" id="rooms-title" className="font-heading text-2xl font-bold tracking-tight">
				{t('Zimmer & Preise')}
			</h2>
			<ul data-ev-id="ev_ff20007977" className="grid gap-5 md:grid-cols-2">
				{rooms.map((r) => {
          const roomPlans = plans.filter((p) => !p.room_id || p.room_id === r.id);
          const minAdj = roomPlans.length ? Math.min(0, ...roomPlans.map((p) => Number(p.price_adjustment))) : 0;
          const selected = selectedId === r.id;
          return (
            <li data-ev-id="ev_ecda75e342" key={r.id} className={`${cardCls} group flex flex-col overflow-hidden transition ${selected ? 'ring-2 ring-accent' : 'hover:shadow-lg'}`}>
							{(r.gallery_paths?.length ?? 0) > 0 ?
              <button data-ev-id="ev_hr_gal" type="button" onClick={() => setViewer({ room: r, start: 0 })} aria-label={t('Fotos von {name} ansehen ({n})', { name: r.name, n: String(r.gallery_paths.length) })} className="relative block aspect-[16/10] overflow-hidden bg-muted">
									<img data-ev-id="ev_hr_gal_img" src={mediaUrl(r.gallery_paths[0]) ?? roomImg} alt="" className="h-full w-full object-cover transition duration-500 group-hover:scale-105 motion-reduce:transition-none" loading="lazy" />
									<span data-ev-id="ev_hr_gal_badge" className="absolute bottom-2 right-2 inline-flex items-center gap-1.5 rounded-md bg-black/70 px-2.5 py-1 text-xs font-semibold text-white">
										<Images className="h-3.5 w-3.5" aria-hidden="true" /> {t('Bilder')} {r.gallery_paths.length}
									</span>
								</button> :
              <div data-ev-id="ev_6e8bc85644" className="aspect-[16/10] overflow-hidden bg-muted">
								<img data-ev-id="ev_b786253410"
                  src={mediaUrl(r.image_path) ?? roomImg}
                  alt={r.name}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105 motion-reduce:transition-none"
                  loading="lazy" />
							</div>
              }
							{(r.gallery_paths?.length ?? 0) > 1 &&
              <ul data-ev-id="ev_hr_strip" className="flex gap-1.5 px-5 pt-3">
									{r.gallery_paths.slice(1).map((p, i) =>
                <li data-ev-id="ev_hr_strip_li" key={p}>
											<button data-ev-id="ev_hr_strip_btn" type="button" onClick={() => setViewer({ room: r, start: i + 1 })} aria-label={r.gallery_captions?.[i + 1] || labels.show(i + 2)} className="block h-12 w-16 overflow-hidden rounded-md ring-1 ring-border hover:ring-2 hover:ring-primary">
												<img data-ev-id="ev_hr_strip_img" src={mediaUrl(p) ?? ''} alt="" className="h-full w-full object-cover" loading="lazy" />
											</button>
										</li>
                )}
								</ul>
              }
							<div data-ev-id="ev_363506a911" className="flex flex-1 flex-col gap-3 p-5">
								<div data-ev-id="ev_0bb28cc9c4" className="flex items-start justify-between gap-3">
									<h3 data-ev-id="ev_24b5743200" className="font-heading text-lg font-semibold">{r.name}</h3>
									<p data-ev-id="ev_7482a16d0f" className="shrink-0 text-right text-sm text-muted-foreground">
										{t('ab')} <strong data-ev-id="ev_537aaac6c2" className="font-heading text-lg text-ink">{formatEuro(Number(r.base_price) + minAdj)}</strong>
										<span data-ev-id="ev_090b4c90d5" className="block text-xs">{t('pro Nacht')}</span>
									</p>
								</div>
								<p data-ev-id="ev_8d0d616bf4" className="flex items-center gap-1.5 text-sm text-muted-foreground">
									<Users className="h-4 w-4" aria-hidden="true" /> {t(r.capacity === 1 ? 'für bis zu {n} Person' : 'für bis zu {n} Personen', { n: r.capacity })}
								</p>
								{r.description && <p data-ev-id="ev_b46964d4f7" className="text-sm leading-relaxed text-ink/80 text-pretty">{r.description}</p>}
								{roomPlans.length > 0 &&
                <ul data-ev-id="ev_e7933c454b" className="flex flex-col gap-1.5 border-t border-border pt-3 text-sm">
										{roomPlans.map((p) =>
                  <li data-ev-id="ev_334dc65b92" key={p.id} className="flex flex-wrap items-center justify-between gap-2">
												<span data-ev-id="ev_27894c9054" className="flex items-center gap-1.5">
													{p.name}
													{p.breakfast_included && <Coffee className="h-3.5 w-3.5 text-primary" aria-label={t('Frühstück inklusive')} />}
													{p.free_cancellation && <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" aria-label={t('Kostenlos stornierbar')} />}
												</span>
												<span data-ev-id="ev_9f463f18f9" className="font-semibold">{formatEuro(Number(r.base_price) + Number(p.price_adjustment))}</span>
											</li>
                  )}
									</ul>
                }
								<button data-ev-id="ev_533af22d30"
                type="button"
                onClick={() => {
                  onSelect(r.id);
                  document.getElementById('buchen')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
                aria-pressed={selected}
                className={`${btnSecondary} mt-auto ${selected ? '!border-accent !bg-accent !text-white' : ''}`}>
                  
									{selected ? t('Ausgewählt') : t('Dieses Zimmer wählen')}
								</button>
							</div>
						</li>);

        })}
			</ul>
			{viewer &&
      <GalleryLightbox
        images={viewer.room.gallery_paths.map((p) => mediaUrl(p) ?? '')}
        captions={viewer.room.gallery_captions}
        title={viewer.room.name}
        start={viewer.start}
        onClose={() => setViewer(null)}
        labels={labels} />
      }
		</section>);

}
