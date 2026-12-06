import type { Lang } from '@/lib/i18n';

/** One declarable item (allergen or additive) with its menu code and labels in all page languages. */
export interface FoodCode {
  id: string;
  code: string;
  label: Record<Lang, string>;
}

/** The 14 main allergens of the EU food information regulation (LMIV), with the usual German menu letters. */
export const ALLERGENS: FoodCode[] = [
{ id: 'gluten', code: 'A', label: { de: 'Glutenhaltiges Getreide', en: 'Cereals containing gluten', it: 'Cereali contenenti glutine', nl: 'Glutenbevattende granen' } },
{ id: 'crustaceans', code: 'B', label: { de: 'Krebstiere', en: 'Crustaceans', it: 'Crostacei', nl: 'Schaaldieren' } },
{ id: 'eggs', code: 'C', label: { de: 'Eier', en: 'Eggs', it: 'Uova', nl: 'Eieren' } },
{ id: 'fish', code: 'D', label: { de: 'Fisch', en: 'Fish', it: 'Pesce', nl: 'Vis' } },
{ id: 'peanuts', code: 'E', label: { de: 'Erdnüsse', en: 'Peanuts', it: 'Arachidi', nl: 'Pinda’s' } },
{ id: 'soy', code: 'F', label: { de: 'Soja', en: 'Soybeans', it: 'Soia', nl: 'Soja' } },
{ id: 'milk', code: 'G', label: { de: 'Milch (inkl. Laktose)', en: 'Milk (incl. lactose)', it: 'Latte (incl. lattosio)', nl: 'Melk (incl. lactose)' } },
{ id: 'nuts', code: 'H', label: { de: 'Schalenfrüchte (Nüsse)', en: 'Tree nuts', it: 'Frutta a guscio', nl: 'Noten' } },
{ id: 'celery', code: 'L', label: { de: 'Sellerie', en: 'Celery', it: 'Sedano', nl: 'Selderij' } },
{ id: 'mustard', code: 'M', label: { de: 'Senf', en: 'Mustard', it: 'Senape', nl: 'Mosterd' } },
{ id: 'sesame', code: 'N', label: { de: 'Sesam', en: 'Sesame', it: 'Sesamo', nl: 'Sesam' } },
{ id: 'sulphites', code: 'O', label: { de: 'Schwefeldioxid & Sulfite', en: 'Sulphur dioxide & sulphites', it: 'Anidride solforosa e solfiti', nl: 'Zwaveldioxide en sulfieten' } },
{ id: 'lupin', code: 'P', label: { de: 'Lupinen', en: 'Lupin', it: 'Lupini', nl: 'Lupine' } },
{ id: 'molluscs', code: 'R', label: { de: 'Weichtiere', en: 'Molluscs', it: 'Molluschi', nl: 'Weekdieren' } }];


/** Labelling-relevant additives (German additive regulation), numbered like on printed menus. */
export const ADDITIVES: FoodCode[] = [
{ id: '1', code: '1', label: { de: 'mit Farbstoff', en: 'with colouring', it: 'con coloranti', nl: 'met kleurstof' } },
{ id: '2', code: '2', label: { de: 'mit Konservierungsstoff', en: 'with preservative', it: 'con conservanti', nl: 'met conserveermiddel' } },
{ id: '3', code: '3', label: { de: 'mit Antioxidationsmittel', en: 'with antioxidant', it: 'con antiossidanti', nl: 'met antioxidant' } },
{ id: '4', code: '4', label: { de: 'mit Geschmacksverstärker', en: 'with flavour enhancer', it: 'con esaltatore di sapidità', nl: 'met smaakversterker' } },
{ id: '5', code: '5', label: { de: 'geschwefelt', en: 'sulphurised', it: 'solforato', nl: 'gezwaveld' } },
{ id: '6', code: '6', label: { de: 'geschwärzt', en: 'blackened', it: 'annerito', nl: 'gezwart' } },
{ id: '7', code: '7', label: { de: 'gewachst', en: 'waxed', it: 'cerato', nl: 'gewaxt' } },
{ id: '8', code: '8', label: { de: 'mit Phosphat', en: 'with phosphate', it: 'con fosfati', nl: 'met fosfaat' } },
{ id: '9', code: '9', label: { de: 'mit Süßungsmittel', en: 'with sweetener', it: 'con edulcoranti', nl: 'met zoetstof' } },
{ id: '10', code: '10', label: { de: 'enthält eine Phenylalaninquelle', en: 'contains a source of phenylalanine', it: 'contiene una fonte di fenilalanina', nl: 'bevat een bron van fenylalanine' } },
{ id: '11', code: '11', label: { de: 'koffeinhaltig', en: 'contains caffeine', it: 'contiene caffeina', nl: 'bevat cafeïne' } },
{ id: '12', code: '12', label: { de: 'chininhaltig', en: 'contains quinine', it: 'contiene chinino', nl: 'bevat kinine' } }];


export const DEFAULT_CATEGORIES = ['Vorspeisen', 'Suppen', 'Hauptgerichte', 'Beilagen', 'Desserts', 'Getränke'];

/** Menu codes of a dish in a fixed order, e.g. "A, C, G, 3". */
export function codesOf(allergens: string[], additives: string[]): string[] {
  return [
  ...ALLERGENS.filter((a) => allergens.includes(a.id)).map((a) => a.code),
  ...ADDITIVES.filter((a) => additives.includes(a.id)).map((a) => a.code)];

}
