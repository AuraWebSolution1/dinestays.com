import { useEffect } from 'react';

/**
 * Blendet alle Elemente mit der Klasse `reveal` beim Scrollen ein.
 * Beobachtet auch nachträglich gerenderte Elemente (Seitenwechsel, Tabs, Daten).
 */
export function RevealObserver() {
	useEffect(() => {
		const show = (el: Element) => el.classList.add('is-visible');
		if (!('IntersectionObserver' in window)) {
			document.querySelectorAll('.reveal').forEach(show);
			return;
		}
		const io = new IntersectionObserver(
			(entries) => {
				for (const e of entries) {
					if (e.isIntersecting) {
						show(e.target);
						io.unobserve(e.target);
					}
				}
			},
			{ rootMargin: '0px 0px -8% 0px', threshold: 0.05 },
		);
		const scan = (root: ParentNode) => {
			if (root instanceof Element && root.matches('.reveal:not(.is-visible)')) io.observe(root);
			root.querySelectorAll('.reveal:not(.is-visible)').forEach((el) => io.observe(el));
		};
		scan(document);
		const mo = new MutationObserver((muts) => {
			for (const m of muts) m.addedNodes.forEach((n) => n instanceof Element && scan(n));
		});
		mo.observe(document.body, { childList: true, subtree: true });
		return () => {
			io.disconnect();
			mo.disconnect();
		};
	}, []);
	return null;
}
