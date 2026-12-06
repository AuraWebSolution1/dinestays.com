import type { Tables } from '@/integrations/supabase/helpers';

type MealFields = Pick<Tables<'properties'>, 'meal_breakfast_price' | 'meal_half_board_price' | 'meal_full_board_price'>;
export type MealPlanId = 'breakfast' | 'half_board' | 'full_board';

export const MEAL_PLANS: { id: MealPlanId; label: string; description: string; field: keyof MealFields }[] = [
	{ id: 'breakfast', label: 'Frühstück', description: 'Frühstück an jedem Morgen', field: 'meal_breakfast_price' },
	{ id: 'half_board', label: 'Halbpension', description: 'Frühstück und Abendessen', field: 'meal_half_board_price' },
	{ id: 'full_board', label: 'Vollpension', description: 'Frühstück, Mittag- und Abendessen', field: 'meal_full_board_price' },
];

export const mealLabel = (id: string | null | undefined) => MEAL_PLANS.find((m) => m.id === id)?.label ?? '';

/** Meal plans the property offers (price set = offered), price per adult and night. */
export function mealOptions(p: MealFields) {
	return MEAL_PLANS.filter((m) => p[m.field] !== null && p[m.field] !== undefined).map((m) => ({ ...m, price: Number(p[m.field]) }));
}

/** Total for the stay: adults pay the full price, children the configured percentage. */
export function mealTotal(price: number, nights: number, adults: number, children: number, childPercent: number) {
	if (nights < 1) return 0;
	return Math.round(nights * (adults * price + (children * price * childPercent) / 100) * 100) / 100;
}
