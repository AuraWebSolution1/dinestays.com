import type { MouseEvent } from 'react';

/** "Skip to content" link for keyboard and screen-reader users – works on every page by jumping to the first <main>. */
export function SkipLink() {
  function skip(e: MouseEvent<HTMLAnchorElement>) {
    const main = document.querySelector('main');
    if (!main) return;
    e.preventDefault();
    if (!main.id) main.id = 'main';
    main.setAttribute('tabindex', '-1');
    main.focus();
    main.scrollIntoView();
  }
  return (
    <a data-ev-id="ev_skiplink01"
    href="#main"
    onClick={skip}
    className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[100] focus:rounded-md focus:bg-black focus:px-4 focus:py-3 focus:font-semibold focus:text-white focus:shadow-lg">
      
      Zum Inhalt springen
    </a>);

}
