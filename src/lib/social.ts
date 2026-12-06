import { Facebook, Globe, Instagram, Linkedin, Music2, Twitter, Youtube, type LucideIcon } from 'lucide-react';
import type { Json } from '@/integrations/supabase/types';

export type SocialKey = 'facebook' | 'instagram' | 'tiktok' | 'youtube' | 'linkedin' | 'x' | 'website';

export const SOCIAL_PLATFORMS: { key: SocialKey; label: string; icon: LucideIcon; placeholder: string }[] = [
	{ key: 'facebook', label: 'Facebook', icon: Facebook, placeholder: 'https://facebook.com/ihr-hotel' },
	{ key: 'instagram', label: 'Instagram', icon: Instagram, placeholder: 'https://instagram.com/ihr-hotel' },
	{ key: 'tiktok', label: 'TikTok', icon: Music2, placeholder: 'https://tiktok.com/@ihr-hotel' },
	{ key: 'youtube', label: 'YouTube', icon: Youtube, placeholder: 'https://youtube.com/@ihr-hotel' },
	{ key: 'linkedin', label: 'LinkedIn', icon: Linkedin, placeholder: 'https://linkedin.com/company/ihr-hotel' },
	{ key: 'x', label: 'X (Twitter)', icon: Twitter, placeholder: 'https://x.com/ihr-hotel' },
	{ key: 'website', label: 'Weitere Website', icon: Globe, placeholder: 'https://…' },
];

export type SocialLinks = Partial<Record<SocialKey, string>>;

export function parseSocial(json: Json): SocialLinks {
	if (!json || typeof json !== 'object' || Array.isArray(json)) return {};
	const out: SocialLinks = {};
	for (const { key } of SOCIAL_PLATFORMS) {
		const v = (json as Record<string, Json | undefined>)[key];
		if (typeof v === 'string' && isSafeUrl(v)) out[key] = v;
	}
	return out;
}

export function isSafeUrl(v: string): boolean {
	try {
		return new URL(v).protocol === 'https:';
	} catch {
		return false;
	}
}
