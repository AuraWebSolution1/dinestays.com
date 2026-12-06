import { Link } from 'react-router';
import { BedDouble, Coffee, Home, Map as MapIcon, UtensilsCrossed } from 'lucide-react';

export type PortalKind = 'hotel' | 'apartment' | 'restaurant' | 'cafe';

const PORTAL_TYPES: {id: PortalKind | 'map';label: string;href: string;icon: typeof BedDouble;}[] = [
{ id: 'hotel', label: 'Hotels', href: '/hotels', icon: BedDouble },
{ id: 'apartment', label: 'Ferienwohnungen', href: '/ferienwohnungen', icon: Home },
{ id: 'restaurant', label: 'Gasthäuser', href: '/gasthaeuser', icon: UtensilsCrossed },
{ id: 'cafe', label: 'Cafés', href: '/cafes', icon: Coffee },
{ id: 'map', label: 'Karte', href: '/karte', icon: MapIcon }];


/** Switch between the booking portals (Hotels, Ferienwohnungen, Gasthäuser, Cafés). */
export function PortalTypeTabs({ active }: {active: PortalKind | 'map';}) {
  return (
    <nav data-ev-id="ev_511b919cc6" aria-label="Art der Unterkunft" className="inline-flex max-w-full gap-1 overflow-x-auto rounded-lg bg-white/15 p-1 backdrop-blur">
			{PORTAL_TYPES.map((p) => {
        const on = p.id === active;
        return (
          <Link data-ev-id="ev_0d4709a66d"
          key={p.id}
          to={p.href}
          aria-current={on ? 'page' : undefined}
          className={`inline-flex min-h-10 shrink-0 items-center gap-2 rounded-md px-4 text-sm font-semibold transition ${on ? 'bg-white text-ink shadow-sm' : 'text-white hover:bg-white/20'}`}>
            
						<p.icon className="h-4 w-4" aria-hidden="true" /> {p.label}
					</Link>);

      })}
		</nav>);

}
