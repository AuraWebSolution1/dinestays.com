import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import QRCode from 'qrcode';
import { formatDateTime } from '@/lib/format';

/** QR code + PIN for self check-in, shown on confirmed bookings in the guest area. */
export function GuestCheckinCard({ token, pin, checkedInAt, checkedOutAt }: {token: string;pin?: string | null;checkedInAt: string | null;checkedOutAt: string | null;}) {
  const url = `${window.location.origin}/checkin/${token}`;
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    QRCode.toDataURL(url, { width: 240, margin: 1 }).
    then((d) => alive && setSrc(d)).
    catch(() => alive && setSrc(null));
    return () => {
      alive = false;
    };
  }, [url]);

  if (checkedOutAt) {
    return <p data-ev-id="ev_5a3d7310eb" className="rounded-md bg-muted px-4 py-3 text-sm text-muted-foreground">Ausgecheckt am {formatDateTime(checkedOutAt)}. Danke für Ihren Besuch!</p>;
  }

  return (
    <div data-ev-id="ev_503d8bffc2" className="flex items-center gap-4 rounded-lg border border-border p-4">
			{src && <img data-ev-id="ev_1eeeb91430" src={src} alt="QR-Code für den Check-in" width={112} height={112} className="h-28 w-28 shrink-0 rounded" />}
			<div data-ev-id="ev_a0c7a3825d" className="min-w-0">
				<p data-ev-id="ev_dc905e80cc" className="text-xs text-muted-foreground">{pin ? 'Check-in-PIN' : 'QR-Code beim Eintreffen scannen oder dem Personal zeigen.'}</p>
				<p data-ev-id="ev_815fdc0945" className="font-heading text-2xl font-bold tracking-[0.3em]">{pin ?? ''}</p>
				{checkedInAt && <p data-ev-id="ev_08ca96dfbb" className="text-sm text-emerald-700">Eingecheckt am {formatDateTime(checkedInAt)}</p>}
				<Link data-ev-id="ev_912493c49e" to={`/checkin/${token}`} className="mt-1 inline-block text-sm font-semibold text-primary hover:underline">
					{checkedInAt ? 'Jetzt auschecken' : 'Online einchecken'}
				</Link>
			</div>
		</div>);

}