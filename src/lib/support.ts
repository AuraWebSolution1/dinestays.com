export const TICKET_CATEGORIES: Record<string, string> = {
	general: 'Allgemeine Frage',
	payments: 'Zahlungen & Provision',
	domain: 'Domain',
	technical: 'Technisches Problem',
	billing: 'Abrechnung',
};

export const TICKET_STATUS: Record<string, { label: string; cls: string }> = {
	open: { label: 'Offen', cls: 'bg-amber-50 text-amber-900 ring-amber-300' },
	answered: { label: 'Beantwortet', cls: 'bg-emerald-50 text-emerald-800 ring-emerald-300' },
	closed: { label: 'Geschlossen', cls: 'bg-muted text-muted-foreground ring-border' },
};
