import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

export type HeroSlot = 'hotel' | 'apartment' | 'restaurant' | 'cafe';

const BUCKET = 'platform-media';
const ALLOWED = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_BYTES = 5 * 1024 * 1024;
const CACHE_KEY = 'dinestays-hero-';

export function platformMediaUrl(path: string | null | undefined): string | null {
  if (!path || !supabase) return null;
  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}

function readCache(slot: HeroSlot): string | null | undefined {
  try {
    const v = window.localStorage.getItem(CACHE_KEY + slot);
    return v === null ? undefined : v || null;
  } catch {
    return undefined;
  }
}

function writeCache(slot: HeroSlot, url: string | null) {
  try {
    window.localStorage.setItem(CACHE_KEY + slot, url ?? '');
  } catch {
    /* storage unavailable */
  }
}

/** Loads all custom hero paths (operator panel). */
export async function loadHeroPaths(): Promise<Partial<Record<HeroSlot, string>>> {
  if (!supabase) return {};
  const { data } = await supabase.from('platform_hero_images').select('slot, image_path');
  return Object.fromEntries((data ?? []).map((r) => [r.slot, r.image_path]));
}

/**
 * Returns the hero background for a portal: the operator's upload if present, otherwise the fallback.
 * `undefined` while the first load is still running and nothing is cached (avoids flashing the default image).
 */
export function useHeroImage(slot: HeroSlot, fallback: string): string | undefined {
  const [custom, setCustom] = useState<string | null | undefined>(() => typeof window === 'undefined' ? undefined : readCache(slot));

  useEffect(() => {
    if (!supabase) {
      setCustom(null);
      return;
    }
    let active = true;
    setCustom(readCache(slot));
    supabase.
    from('platform_hero_images').
    select('image_path').
    eq('slot', slot).
    maybeSingle().
    then(({ data }) => {
      if (!active) return;
      const url = platformMediaUrl(data?.image_path);
      writeCache(slot, url);
      setCustom(url);
    });
    return () => {
      active = false;
    };
  }, [slot]);

  if (custom === undefined) return undefined;
  return custom ?? fallback;
}

export async function uploadHeroImage(slot: HeroSlot, file: File, previousPath?: string): Promise<{path?: string;error?: string;}> {
  if (!supabase) return { error: 'Nicht verbunden.' };
  if (!ALLOWED.includes(file.type)) return { error: 'Bitte laden Sie ein JPG-, PNG- oder WebP-Bild hoch.' };
  if (file.size > MAX_BYTES) return { error: 'Das Bild ist größer als 5 MB.' };
  const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
  const path = `hero/${slot}-${crypto.randomUUID()}.${ext}`;
  const { error: upErr } = await supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type });
  if (upErr) return { error: upErr.message };
  const { error } = await supabase.
  from('platform_hero_images').
  upsert({ slot, image_path: path, updated_at: new Date().toISOString() }, { onConflict: 'slot' });
  if (error) {
    await supabase.storage.from(BUCKET).remove([path]);
    return { error: error.message };
  }
  if (previousPath) await supabase.storage.from(BUCKET).remove([previousPath]);
  writeCache(slot, platformMediaUrl(path));
  return { path };
}

/** Uploads a background image for the embeddable booking mask; returns its storage path for the URL. */
export async function uploadWidgetBackground(file: File): Promise<{path?: string;error?: string;}> {
  if (!supabase) return { error: 'Nicht verbunden.' };
  if (!ALLOWED.includes(file.type)) return { error: 'Bitte laden Sie ein JPG-, PNG- oder WebP-Bild hoch.' };
  if (file.size > MAX_BYTES) return { error: 'Das Bild ist größer als 5 MB.' };
  const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
  const path = `widget/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type });
  if (error) return { error: /row-level security|unauthorized/i.test(error.message) ? 'Keine Berechtigung zum Hochladen.' : error.message };
  return { path };
}

export async function resetHeroImage(slot: HeroSlot, path?: string): Promise<{error?: string;}> {
  if (!supabase) return { error: 'Nicht verbunden.' };
  const { error } = await supabase.from('platform_hero_images').delete().eq('slot', slot);
  if (error) return { error: error.message };
  if (path) await supabase.storage.from(BUCKET).remove([path]);
  writeCache(slot, null);
  return {};
}
