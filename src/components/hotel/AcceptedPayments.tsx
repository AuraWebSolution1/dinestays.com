import { Building2, CreditCard, Landmark, ShieldCheck, Wallet, Banknote, FileText, type LucideIcon } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/helpers';
import { useHotelI18n } from '@/contexts/HotelI18nContext';

interface Chip {
  label: string;
  icon: LucideIcon;
}

const ONLINE: Record<string, Chip[]> = {
  stripe: [{ label: 'Kreditkarte', icon: CreditCard }],
  paypal: [{ label: 'PayPal', icon: Wallet }],
  mollie: [{ label: 'Mollie', icon: ShieldCheck }]
};
const OFFLINE: Record<string, Chip> = {
  card: { label: 'Kreditkarte', icon: CreditCard },
  paypal: { label: 'PayPal', icon: Wallet },
  klarna: { label: 'Klarna', icon: Banknote },
  sepa: { label: 'SEPA-Lastschrift', icon: Landmark },
  invoice: { label: 'Rechnung', icon: FileText },
  onsite: { label: 'Zahlung vor Ort', icon: Building2 }
};

/** „Wir akzeptieren“ – online payment providers first, then the hotel's other payment methods. */
export function AcceptedPayments({ property, tone = 'light', className = '' }: {property: Tables<'properties'>;tone?: 'light' | 'card';className?: string;}) {
  const { t } = useHotelI18n();
  const chips: Chip[] = [];
  const seen = new Set<string>();
  const add = (c: Chip) => {
    if (seen.has(c.label)) return;
    seen.add(c.label);
    chips.push(c);
  };
  for (const p of property.online_providers ?? []) ONLINE[p]?.forEach(add);
  for (const m of property.payment_methods ?? []) if (OFFLINE[m]) add(OFFLINE[m]);
  if (!chips.length) return null;
  const online = (property.online_providers ?? []).length > 0;

  return (
    <div data-ev-id="ev_dd556e4b22" className={`flex flex-col gap-3 ${tone === 'card' ? 'rounded-xl border border-border bg-white p-5' : ''} ${className}`}>
			<div data-ev-id="ev_99a2a61933" className="flex flex-wrap items-baseline justify-between gap-2">
				<p data-ev-id="ev_be694e01d9" className="text-sm font-semibold text-ink">{t('Wir akzeptieren')}</p>
				{online &&
        <p data-ev-id="ev_463336b12e" className="flex items-center gap-1 text-xs text-muted-foreground">
						<ShieldCheck className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" /> {t('Sicher online bezahlen')}
					</p>
        }
			</div>
			<ul data-ev-id="ev_3758891ca3" className="flex flex-wrap gap-2" aria-label={t('Zahlungsarten')}>
				{chips.map((c) =>
        <li data-ev-id="ev_f356d3d672" key={c.label} className="inline-flex min-h-9 items-center gap-2 rounded-md border border-border bg-white px-3 text-sm font-medium text-ink">
						<c.icon className="h-4 w-4 text-primary" aria-hidden="true" />
						{t(c.label)}
					</li>
        )}
			</ul>
		</div>);

}