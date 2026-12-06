import { useEffect, useState } from 'react';
import { ExternalLink, Route } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/helpers';
import { supabase } from '@/integrations/supabase/client';
import { useHotelI18n } from '@/contexts/HotelI18nContext';
import { transitKind, transitRouteUrl } from '@/lib/transit';
import { btnSecondary } from '@/lib/ui';

type Link = Tables<'property_transit_links'>;

/** Public transport block: connection search plus stops/timetables entered by the host. */
export function TransitLinks({ property }: {property: Tables<'properties'>;}) {
  const { t } = useHotelI18n();
  const [links, setLinks] = useState<Link[]>([]);

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    supabase.from('property_transit_links').select('*').eq('property_id', property.id).order('sort_order').order('created_at').then(({ data }) => {
      if (active) setLinks(data ?? []);
    });
    return () => {
      active = false;
    };
  }, [property.id]);

  const hasGeo = property.latitude != null && property.longitude != null;
  if (!links.length && !property.public_transport_available) return null;

  return (
    <div data-ev-id="ev_tl_root" className="flex flex-col gap-4 rounded-lg border border-border p-4">
      <div data-ev-id="ev_tl_head" className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div data-ev-id="ev_tl_head_t">
          <h3 data-ev-id="ev_tl_title" className="font-semibold">{t('Anreise mit Bus & Bahn')}</h3>
          {property.public_transport_info && <p data-ev-id="ev_tl_info" className="mt-1 text-sm text-ink/80 text-pretty">{property.public_transport_info}</p>}
        </div>
        {hasGeo &&
        <a data-ev-id="ev_tl_route" href={transitRouteUrl(property.latitude!, property.longitude!)} target="_blank" rel="noopener noreferrer" className={`${btnSecondary} shrink-0`} title={t('Die Verbindungssuche öffnet Google Maps in einem neuen Fenster.')}>
            <Route className="h-4 w-4" aria-hidden="true" /> {t('Verbindung mit Bus & Bahn suchen')}
            <span data-ev-id="ev_tl_route_sr" className="sr-only"> {t('(öffnet in neuem Fenster)')}</span>
          </a>
        }
      </div>
      {links.length > 0 &&
      <ul data-ev-id="ev_tl_list" className="grid gap-2 sm:grid-cols-2">
          {links.map((l) => {
          const k = transitKind(l.kind);
          const body =
          <>
                <span data-ev-id="ev_tl_icon" className="grid h-10 w-10 shrink-0 place-items-center rounded-md bg-primary/10 text-primary"><k.icon className="h-5 w-5" aria-hidden="true" /></span>
                <span data-ev-id="ev_tl_text" className="min-w-0 flex-1">
                  <span data-ev-id="ev_tl_kind" className="block text-xs text-muted-foreground">{t(k.label)}</span>
                  <span data-ev-id="ev_tl_label" className="block font-medium text-ink">{l.label}</span>
                  {l.note && <span data-ev-id="ev_tl_note" className="block text-xs text-ink/70">{l.note}</span>}
                </span>
                {l.url && <ExternalLink className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />}
              </>;

          return (
            <li data-ev-id="ev_tl_item" key={l.id}>
                {l.url ?
              <a data-ev-id="ev_tl_link" href={l.url} target="_blank" rel="noopener noreferrer" className="flex min-h-14 items-center gap-3 rounded-md bg-muted px-3 py-2 transition hover:bg-primary/10">
                    {body}<span data-ev-id="ev_tl_sr" className="sr-only">{t('(öffnet in neuem Fenster)')}</span>
                  </a> :

              <div data-ev-id="ev_tl_static" className="flex min-h-14 items-center gap-3 rounded-md bg-muted px-3 py-2">{body}</div>
              }
              </li>);

        })}
        </ul>
      }
    </div>);

}
