import { useEffect, useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { AnimatedWords } from '@/components/AnimatedWords';
import { useHotelI18n } from '@/contexts/HotelI18nContext';

export interface Slide {
  id: string;
  src: string;
  title?: string | null;
  subtitle?: string | null;
}

const INTERVAL = 6000;

export function HeroSlider({
  slides,
  name,
  tagline,
  logo,
  priceLine,
  compact = false,
  children
}: {slides: Slide[];name: string;tagline?: string | null;logo?: string | null;priceLine: string;compact?: boolean;children?: ReactNode;}) {
  const { t } = useHotelI18n();
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [hover, setHover] = useState(false);
  const count = slides.length;

  useEffect(() => {
    if (count < 2 || !playing || hover) return;
    const t = window.setTimeout(() => setIndex((i) => (i + 1) % count), INTERVAL);
    return () => window.clearTimeout(t);
  }, [index, count, playing, hover]);

  const current = slides[index] ?? slides[0];
  const go = (d: number) => setIndex((i) => (i + d + count) % count);

  return (
    <section data-ev-id="ev_5b825b66ac"
    className="relative overflow-hidden bg-ink"
    aria-roledescription={t('Karussell')}
    aria-label={t('Bilder von {name}', { name })}>
      
			{slides.map((s, i) =>
      <img data-ev-id="ev_bea6882ef2"
      key={s.id}
      src={s.src}
      alt={s.title || t('{name} – Bild {n}', { name, n: i + 1 })}
      aria-hidden={i !== index}
      className={`absolute inset-0 h-full w-full object-cover transition-[opacity,transform] duration-1000 ease-out motion-reduce:transition-none ${
      i === index ? 'scale-100 opacity-100' : 'scale-105 opacity-0'}`
      }
      fetchPriority={i === 0 ? 'high' : undefined}
      loading={i === 0 ? 'eager' : 'lazy'} />

      )}
			<div data-ev-id="ev_9580a66e05" className="absolute inset-0 bg-gradient-to-t from-ink/90 via-ink/35 to-ink/10" />

			<div data-ev-id="ev_8f0d4bc151"
      className={compact ?
      'relative mx-auto flex min-h-[11rem] max-w-6xl flex-col justify-end gap-2 px-5 pb-5 pt-16 text-white sm:min-h-[13rem] lg:px-8' :
      'relative mx-auto flex min-h-[34rem] max-w-7xl flex-col justify-end gap-8 px-5 pb-8 pt-28 text-white sm:min-h-[40rem] lg:px-8 lg:pb-10'}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}>
        
				<div data-ev-id="ev_398c5a3976">
					{logo && !compact && <img data-ev-id="ev_c17d02a843" src={logo} alt={t('{name} Logo', { name })} className="mb-5 max-h-14 max-w-[12rem] object-contain drop-shadow" />}
					<div data-ev-id="ev_52e8299ac7" key={current?.id} className="animate-[hero-in_0.7s_ease-out] motion-reduce:animate-none">
						{compact ?
            <p data-ev-id="ev_86b2528e91" className="font-heading text-xl font-bold tracking-tight text-balance sm:text-2xl">{current?.title || name}</p> :
            <h1 data-ev-id="ev_8afef3547d" className="font-heading text-3xl font-bold tracking-tight text-balance sm:text-5xl"><AnimatedWords key={current?.id} text={current?.title || name} /></h1>
            }
						{(current?.subtitle || tagline) && <p data-ev-id="ev_ea9edfbdd6" className={compact ? 'mt-1 line-clamp-1 max-w-2xl text-sm text-white/85' : 'mt-2 max-w-2xl text-lg text-white/85 text-pretty'}>{current?.subtitle || tagline}</p>}
					</div>
					<p data-ev-id="ev_12f6fe25cf" className={compact ? 'mt-1 text-sm text-white/80' : 'mt-3 text-white/80'}>{priceLine}</p>
				</div>
				{children}
			</div>

			{count > 1 &&
      <div data-ev-id="ev_3755c01bd0" className={`absolute right-5 flex items-center gap-2 lg:right-8 ${compact ? 'top-3' : 'top-5'}`}>
					<div data-ev-id="ev_a372fd980f" className="mr-2 hidden gap-1.5 sm:flex" role="group" aria-label={t('Bild auswählen')}>
						{slides.map((s, i) =>
          <button data-ev-id="ev_ed4561b468"
          key={s.id}
          type="button"
          onClick={() => setIndex(i)}
          aria-label={t('Bild {n}', { n: i + 1 })}
          aria-current={i === index}
          className={`h-2 rounded-full transition-all ${i === index ? 'w-7 bg-accent' : 'w-2 bg-white/60 hover:bg-white'}`} />

          )}
					</div>
					{[
        { label: t('Vorheriges Bild'), icon: ChevronLeft, fn: () => go(-1) },
        { label: playing ? t('Automatik pausieren') : t('Automatik starten'), icon: playing ? Pause : Play, fn: () => setPlaying((p) => !p) },
        { label: t('Nächstes Bild'), icon: ChevronRight, fn: () => go(1) }].
        map((b) =>
        <button data-ev-id="ev_d0d1688499"
        key={b.label}
        type="button"
        onClick={b.fn}
        aria-label={b.label}
        className="grid h-11 w-11 place-items-center rounded-md bg-white/15 text-white backdrop-blur transition hover:bg-white/30">
          
							<b.icon className="h-5 w-5" aria-hidden="true" />
						</button>
        )}
				</div>
      }
		</section>);
}