import { useMemo } from 'react';
import type { LightboxLabels } from '@/components/GalleryLightbox';
import { useHotelI18n } from '@/contexts/HotelI18nContext';

/** Lightbox labels in the guest's current language. */
export function useLightboxLabels(): LightboxLabels {
  const { t } = useHotelI18n();
  return useMemo(() => ({
    dialog: t('Bildergalerie'),
    close: t('Galerie schließen'),
    prev: t('Vorheriges Bild'),
    next: t('Nächstes Bild'),
    image: (n, total) => t('Bild {n} von {total}', { n: String(n), total: String(total) }),
    show: (n) => t('Bild {n} vergrößern', { n: String(n) })
  }), [t]);
}
