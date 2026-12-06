import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { BadgePercent, Search } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { LoyaltyCard } from '@/components/loyalty/LoyaltyCard';
import { ErrorNote, Spinner } from '@/components/ui-bits';
import { btnPrimary, cardCls } from '@/lib/ui';
import { formatDate } from '@/lib/format';
import { visitsMissing } from '@/lib/loyalty';
import { propertyPath } from '@/lib/property-paths';

type Prop = {
  id: string;
  name: string;
  slug: string;
  business_type: string;
  brand_color: string;
  loyalty_enabled: boolean;
  loyalty_discount_percent: number;
  loyalty_min_visits: number;
  loyalty_card_design: string;
  loyalty_card_title: string | null;
  loyalty_benefits: string | null;
};
type Member = {
  id: string;
  member_number: string;
  guest_name: string | null;
  visits: number;
  last_visit_at: string | null;
  created_at: string;
  properties: Prop | null;
};

/** Guest area: all digital member cards of the guest. */
export function GuestLoyaltyCards() {
  const { user } = useAuth();
  const [cards, setCards] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase || !user) return;
    supabase.
    from('loyalty_members').
    select(
      'id, member_number, guest_name, visits, last_visit_at, created_at, properties(id, name, slug, business_type, brand_color, loyalty_enabled, loyalty_discount_percent, loyalty_min_visits, loyalty_card_design, loyalty_card_title, loyalty_benefits)'
    ).
    eq('user_id', user.id).
    order('visits', { ascending: false }).
    then(({ data, error: err }) => {
      if (err) setError(err.message);
      setCards(((data ?? []) as unknown as Member[]).filter((c) => c.properties));
      setLoading(false);
    });
  }, [user]);

  if (loading)
  return (
    <div data-ev-id="ev_6d3502a109" className="flex justify-center p-10">
				<Spinner />
			</div>);


  if (!cards.length)
  return (
    <div data-ev-id="ev_264b3e54c9" className={`${cardCls} flex flex-col items-center gap-4 p-10 text-center`}>
				<span data-ev-id="ev_7f9bd549d3" className="grid h-12 w-12 place-items-center rounded-full bg-secondary text-primary">
					<BadgePercent className="h-6 w-6" aria-hidden="true" />
				</span>
				<ErrorNote message={error} />
				<p data-ev-id="ev_20e2c74345" className="max-w-md text-pretty text-muted-foreground">
					Noch keine Kundenkarte. Sobald Sie bei einem teilnehmenden Hotel, einer Ferienwohnung oder einem Gasthaus ausgecheckt haben bzw. Ihre Reservierung abgeschlossen ist, erhalten Sie hier automatisch Ihre digitale Mitgliedskarte.
				</p>
				<Link data-ev-id="ev_aa049607bd" to="/hotels" className={btnPrimary}>
					<Search className="h-4 w-4" aria-hidden="true" /> Unterkünfte entdecken
				</Link>
			</div>);


  return (
    <div data-ev-id="ev_e66495a04b" className="flex flex-col gap-4">
			<ErrorNote message={error} />
			<ul data-ev-id="ev_4a9f8cac72" className="grid gap-6 lg:grid-cols-2">
				{cards.map((c) => {
          const p = c.properties!;
          const percent = Number(p.loyalty_discount_percent);
          const missing = visitsMissing(c.visits, p.loyalty_min_visits);
          const path = propertyPath(p.slug, p.business_type);
          return (
            <li data-ev-id="ev_f670267b72" key={c.id} className={`${cardCls} flex flex-col gap-4 p-5`}>
							<LoyaltyCard
                propertyName={p.name}
                title={p.loyalty_card_title}
                design={p.loyalty_card_design}
                brandColor={p.brand_color}
                memberNumber={c.member_number}
                guestName={c.guest_name}
                visits={c.visits}
                minVisits={p.loyalty_min_visits}
                percent={percent}
                showQr />
              
							<div data-ev-id="ev_33f6383b6d" className="flex flex-col gap-2 text-sm">
								{!p.loyalty_enabled ?
                <p data-ev-id="ev_be0accdd66" className="rounded-md bg-muted px-3 py-2 text-muted-foreground">Das Kundenkartenprogramm ist bei diesem Gastgeber derzeit pausiert.</p> :
                missing === 0 ?
                <p data-ev-id="ev_8ae2ec48e3" className="rounded-md bg-emerald-50 px-3 py-2 font-medium text-emerald-900">
										Ihr Stammgast-Rabatt von {percent.toLocaleString('de-DE')} % ist aktiv.{' '}
										{p.business_type === 'restaurant' || p.business_type === 'cafe' ? 'Zeigen Sie die Karte beim Bezahlen vor.' : 'Er wird bei Ihrer nächsten Online-Buchung automatisch abgezogen.'}
									</p> :

                <p data-ev-id="ev_dba7dbba6b" className="rounded-md bg-secondary px-3 py-2 text-primary">
										Noch {missing} {missing === 1 ? 'Besuch' : 'Besuche'} bis zu Ihrem Stammgast-Rabatt von {percent.toLocaleString('de-DE')} %.
									</p>
                }
								{p.loyalty_benefits && <p data-ev-id="ev_d35b842c2f" className="whitespace-pre-line text-pretty text-ink/80">{p.loyalty_benefits}</p>}
								<p data-ev-id="ev_c7fb406c06" className="text-muted-foreground">
									Mitglied seit {formatDate(c.created_at.slice(0, 10))}
									{c.last_visit_at ? ` · letzter Besuch ${formatDate(c.last_visit_at.slice(0, 10))}` : ''} ·{' '}
									<Link data-ev-id="ev_0727da0e7e" to={path} className="font-medium text-primary hover:underline">
										Zur Seite
									</Link>
								</p>
							</div>
						</li>);

        })}
			</ul>
		</div>);

}