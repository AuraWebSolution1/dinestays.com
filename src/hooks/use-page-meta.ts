import { useEffect } from 'react';

interface PageMeta {
	title: string;
	description?: string | null;
	canonical?: string;
	image?: string | null;
	keywords?: string | null;
	noindex?: boolean;
	jsonLd?: Record<string, unknown> | null;
}

type Restore = () => void;

function upsert(selector: string, create: () => HTMLElement, attr: string, value: string): Restore {
	let el = document.head.querySelector<HTMLElement>(selector);
	const existed = !!el;
	const prev = el?.getAttribute(attr) ?? null;
	if (!el) {
		el = create();
		document.head.appendChild(el);
	}
	el.setAttribute(attr, value);
	return () => {
		if (!el) return;
		if (!existed) el.remove();
		else if (prev !== null) el.setAttribute(attr, prev);
	};
}

function meta(key: 'name' | 'property', id: string, value: string): Restore {
	return upsert(
		`meta[${key}="${id}"]`,
		() => {
			const m = document.createElement('meta');
			m.setAttribute(key, id);
			return m;
		},
		'content',
		value,
	);
}

/** Sets title, description, canonical, Open Graph, Twitter, robots and JSON-LD for a page. */
export function usePageMeta({ title, description, canonical, image, keywords, noindex, jsonLd }: PageMeta) {
	const ld = jsonLd ? JSON.stringify(jsonLd) : null;
	useEffect(() => {
		const prevTitle = document.title;
		document.title = title;
		const img = image || '/og-image.jpeg';
		const restores: Restore[] = [
			meta('property', 'og:title', title),
			meta('property', 'og:type', 'website'),
			meta('property', 'og:image', img),
			meta('name', 'twitter:card', 'summary_large_image'),
			meta('name', 'twitter:title', title),
			meta('name', 'twitter:image', img),
			meta('name', 'robots', noindex ? 'noindex, nofollow' : 'index, follow'),
		];
		if (description) {
			restores.push(meta('name', 'description', description), meta('property', 'og:description', description), meta('name', 'twitter:description', description));
		}
		if (keywords) restores.push(meta('name', 'keywords', keywords));
		if (canonical) {
			restores.push(meta('property', 'og:url', canonical));
			restores.push(
				upsert(
					'link[rel="canonical"]',
					() => {
						const l = document.createElement('link');
						l.rel = 'canonical';
						return l;
					},
					'href',
					canonical,
				),
			);
		}
		let script: HTMLScriptElement | null = null;
		if (ld) {
			script = document.createElement('script');
			script.type = 'application/ld+json';
			script.textContent = ld;
			document.head.appendChild(script);
		}
		return () => {
			document.title = prevTitle;
			restores.forEach((r) => r());
			script?.remove();
		};
	}, [title, description, canonical, image, keywords, noindex, ld]);
}
