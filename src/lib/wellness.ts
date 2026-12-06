import { Dumbbell, Flame, Flower2, Gift, Hand, Leaf, Sparkles, type LucideIcon } from 'lucide-react';

export const WELLNESS_CATEGORIES: { id: string; label: string; icon: LucideIcon }[] = [
	{ id: 'massage', label: 'Massagen', icon: Hand },
	{ id: 'spa', label: 'Spa & Bäder', icon: Sparkles },
	{ id: 'sauna', label: 'Sauna', icon: Flame },
	{ id: 'beauty', label: 'Beauty & Kosmetik', icon: Flower2 },
	{ id: 'fitness', label: 'Fitness & Yoga', icon: Dumbbell },
	{ id: 'package', label: 'Wellness-Pakete', icon: Gift },
	{ id: 'other', label: 'Weitere Anwendungen', icon: Leaf },
];

export const wellnessCategory = (id: string) => WELLNESS_CATEGORIES.find((c) => c.id === id) ?? WELLNESS_CATEGORIES[WELLNESS_CATEGORIES.length - 1];
