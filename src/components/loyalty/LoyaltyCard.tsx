import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { BadgePercent } from 'lucide-react';
import { cardBackground, visitsMissing } from '@/lib/loyalty';

export interface LoyaltyCardProps {
  propertyName: string;
  title?: string | null;
  design: string;
  brandColor: string;
  memberNumber: string;
  guestName?: string | null;
  visits: number;
  minVisits: number;
  percent: number;
  showQr?: boolean;
}

/** Digital member card with regular-guest discount, styled per property. */
export function LoyaltyCard(p: LoyaltyCardProps) {
  const [qr, setQr] = useState<string | null>(null);
  const missing = visitsMissing(p.visits, p.minVisits);
  const active = missing === 0;

  useEffect(() => {
    if (!p.showQr) return;
    let alive = true;
    QRCode.toDataURL(p.memberNumber, { margin: 1, width: 180 }).then((url: string) => alive && setQr(url));
    return () => {
      alive = false;
    };
  }, [p.memberNumber, p.showQr]);

  return (
    <div data-ev-id="ev_4084bee003"
    className="relative flex aspect-[1.586/1] w-full max-w-md flex-col justify-between overflow-hidden rounded-2xl p-5 text-white shadow-[0_12px_32px_-12px_rgba(0,0,0,0.45)] sm:p-6"
    style={{ background: cardBackground(p.design, p.brandColor) }}
    role="group"
    aria-label={`Kundenkarte ${p.propertyName}`}>
			<div data-ev-id="ev_e014ae1803" className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-white/10" aria-hidden="true" />
			<div data-ev-id="ev_448ac19ee5" className="pointer-events-none absolute -bottom-20 -left-10 h-44 w-44 rounded-full bg-white/5" aria-hidden="true" />

			<div data-ev-id="ev_67faa89128" className="relative flex items-start justify-between gap-3">
				<div data-ev-id="ev_2f5f408251" className="min-w-0">
					<p data-ev-id="ev_5f46e51bbe" className="text-xs font-medium uppercase tracking-wider text-white/70">{p.title || 'Stammgast-Karte'}</p>
					<p data-ev-id="ev_929560bca9" className="truncate font-heading text-lg font-bold sm:text-xl">{p.propertyName}</p>
				</div>
				<span data-ev-id="ev_de86eed097" className={`inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold ${active ? 'bg-white text-ink' : 'bg-white/15 text-white'}`}>
					<BadgePercent className="h-3.5 w-3.5" aria-hidden="true" />
					{active ? `−${p.percent.toLocaleString('de-DE')} %` : `noch ${missing}×`}
				</span>
			</div>

			<div data-ev-id="ev_8147514c4d" className="relative flex items-end justify-between gap-3">
				<div data-ev-id="ev_ef7f92bbcd" className="min-w-0">
					{p.guestName && <p data-ev-id="ev_3255aa62d2" className="truncate text-sm font-medium">{p.guestName}</p>}
					<p data-ev-id="ev_86d3c276ed" className="font-heading text-xl font-bold tracking-widest sm:text-2xl">{p.memberNumber}</p>
					<p data-ev-id="ev_2761db0260" className="text-xs text-white/75">
						{p.visits} {p.visits === 1 ? 'Besuch' : 'Besuche'} · {active ? 'Rabatt aktiv' : `Rabatt ab ${p.minVisits} ${p.minVisits === 1 ? 'Besuch' : 'Besuchen'}`}
					</p>
				</div>
				{p.showQr && qr && <img data-ev-id="ev_5107cdc04a" src={qr} alt={`QR-Code der Kundennummer ${p.memberNumber}`} className="h-20 w-20 shrink-0 rounded-md bg-white p-1 sm:h-24 sm:w-24" />}
			</div>
		</div>);

}