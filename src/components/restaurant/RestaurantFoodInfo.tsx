import { useEffect, useMemo, useState } from 'react';
import { Info, Leaf, Sprout, Wheat } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/helpers';
import { supabase } from '@/integrations/supabase/client';
import { useHotelI18n } from '@/contexts/HotelI18nContext';
import { ADDITIVES, ALLERGENS, codesOf } from '@/lib/food-info';
import { cardCls } from '@/lib/ui';

type Item = Tables<'menu_items'>;

/** Public dish list with allergens & additives (EU food information) on the inn page. */
export function RestaurantFoodInfo({ property }: {property: Tables<'properties'>;}) {
  const { t, lang, locale } = useHotelI18n();
  const [items, setItems] = useState<Item[]>([]);

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    supabase.
    from('menu_items').
    select('*').
    eq('property_id', property.id).
    eq('active', true).
    order('sort_order').
    order('name').
    then(({ data }) => {
      if (active) setItems(data ?? []);
    });
    return () => {
      active = false;
    };
  }, [property.id]);

  const groups = useMemo(() => {
    const map = new Map<string, Item[]>();
    items.forEach((i) => map.set(i.category, [...(map.get(i.category) ?? []), i]));
    return [...map.entries()];
  }, [items]);

  const usedAllergens = ALLERGENS.filter((a) => items.some((i) => i.allergens.includes(a.id)));
  const usedAdditives = ADDITIVES.filter((a) => items.some((i) => i.additives.includes(a.id)));
  const money = new Intl.NumberFormat(locale, { style: 'currency', currency: 'EUR' });

  if (!items.length && !property.food_info_note) return null;

  return (
    <section data-ev-id="ev_food_section" id="allergene" className={`${cardCls} scroll-mt-6 p-6`} aria-labelledby="food-title">
      <h2 data-ev-id="ev_food_title" id="food-title" className="flex items-center gap-2 font-heading text-xl font-semibold">
        <Wheat className="h-5 w-5 text-primary" aria-hidden="true" /> {t('Speisen & Allergene')}
      </h2>
      <p data-ev-id="ev_food_intro" className="mt-1 text-sm text-muted-foreground text-pretty">
        {t('Lebensmittelinformationen nach EU-Verordnung (LMIV). Die Buchstaben und Zahlen hinter jedem Gericht finden Sie in der Legende.')}
      </p>

      {groups.map(([category, list]) =>
      <div data-ev-id="ev_food_group" key={category} className="mt-6">
          <h3 data-ev-id="ev_food_cat" className="border-b border-border pb-2 font-heading text-base font-semibold">{category}</h3>
          <ul data-ev-id="ev_food_list" className="divide-y divide-border">
            {list.map((i) => {
            const codes = codesOf(i.allergens, i.additives);
            const allergenNames = ALLERGENS.filter((a) => i.allergens.includes(a.id)).map((a) => a.label[lang]);
            return (
              <li data-ev-id="ev_food_item" key={i.id} className="flex flex-col gap-1 py-3 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
                  <div data-ev-id="ev_food_item_main" className="min-w-0">
                    <p data-ev-id="ev_food_item_name" className="flex flex-wrap items-center gap-x-2 gap-y-1 font-medium">
                      {i.name}
                      {codes.length > 0 && <sup data-ev-id="ev_food_codes" className="text-xs font-semibold text-primary" aria-hidden="true">{codes.join(', ')}</sup>}
                      {i.vegan ?
                    <span data-ev-id="ev_food_vegan" className="inline-flex items-center gap-1 rounded bg-emerald-50 px-1.5 py-0.5 text-xs font-semibold text-emerald-800"><Sprout className="h-3 w-3" aria-hidden="true" /> {t('Vegan')}</span> :
                    i.vegetarian ?
                    <span data-ev-id="ev_food_veggie" className="inline-flex items-center gap-1 rounded bg-lime-50 px-1.5 py-0.5 text-xs font-semibold text-lime-800"><Leaf className="h-3 w-3" aria-hidden="true" /> {t('Vegetarisch')}</span> :
                    null}
                    </p>
                    {i.description && <p data-ev-id="ev_food_item_desc" className="text-sm text-ink/75 text-pretty">{i.description}</p>}
                    <p data-ev-id="ev_food_item_allergens" className="text-xs text-muted-foreground">
                      {allergenNames.length ? t('Enthält: {list}', { list: allergenNames.join(', ') }) : t('Keine deklarationspflichtigen Allergene')}
                      {i.additives.length > 0 && <span data-ev-id="ev_food_item_add" className="sr-only">. {t('Zusatzstoffe')}: {ADDITIVES.filter((a) => i.additives.includes(a.id)).map((a) => a.label[lang]).join(', ')}</span>}
                    </p>
                  </div>
                  {i.price != null && <p data-ev-id="ev_food_item_price" className="shrink-0 font-semibold tabular-nums">{money.format(Number(i.price))}</p>}
                </li>);

          })}
          </ul>
        </div>
      )}

      {(usedAllergens.length > 0 || usedAdditives.length > 0) &&
      <div data-ev-id="ev_food_legend" className="mt-6 grid gap-4 rounded-lg bg-muted p-4 text-sm sm:grid-cols-2">
          {usedAllergens.length > 0 &&
        <div data-ev-id="ev_food_legend_a">
              <h3 data-ev-id="ev_food_legend_at" className="font-semibold">{t('Legende')} · {t('Allergene')}</h3>
              <dl data-ev-id="ev_food_legend_al" className="mt-2 grid grid-cols-[2rem_1fr] gap-y-1">
                {usedAllergens.map((a) => [
            <dt data-ev-id="ev_food_lg_c" key={`${a.id}-c`} className="font-semibold text-primary">{a.code}</dt>,
            <dd data-ev-id="ev_food_lg_l" key={`${a.id}-l`}>{a.label[lang]}</dd>]
            )}
              </dl>
            </div>
        }
          {usedAdditives.length > 0 &&
        <div data-ev-id="ev_food_legend_z">
              <h3 data-ev-id="ev_food_legend_zt" className="font-semibold">{t('Legende')} · {t('Zusatzstoffe')}</h3>
              <dl data-ev-id="ev_food_legend_zl" className="mt-2 grid grid-cols-[2rem_1fr] gap-y-1">
                {usedAdditives.map((a) => [
            <dt data-ev-id="ev_food_lg_zc" key={`${a.id}-c`} className="font-semibold text-primary">{a.code}</dt>,
            <dd data-ev-id="ev_food_lg_zl" key={`${a.id}-l`}>{a.label[lang]}</dd>]
            )}
              </dl>
            </div>
        }
        </div>
      }

      <p data-ev-id="ev_food_note" className="mt-4 flex items-start gap-2 text-sm text-ink/80">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
        <span data-ev-id="ev_food_note_t">
          {property.food_info_note ? <><strong data-ev-id="ev_food_note_h">{t('Hinweis')}:</strong> {property.food_info_note} </> : null}
          {t('Fragen zu Allergenen? Unser Team hilft Ihnen gern persönlich weiter.')}
        </span>
      </p>
    </section>);

}
