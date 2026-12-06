export const inputCls =
	'mt-1.5 w-full rounded-md border border-input bg-white px-3.5 py-2.5 text-ink placeholder:text-muted-foreground/70 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:bg-muted';

export const labelCls = 'block text-sm font-medium text-ink';

const btnBase =
	'inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-5 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-60';

export const btnPrimary = `${btnBase} bg-primary text-primary-foreground hover:bg-primary/90`;
export const btnAccent = `${btnBase} bg-accent text-accent-foreground hover:brightness-105`;
export const btnSecondary = `${btnBase} border border-border bg-white text-ink hover:bg-muted`;
export const btnGhost =
	'inline-flex min-h-9 items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium text-ink transition hover:bg-muted disabled:opacity-50';

export const cardCls = 'rounded-xl border border-border bg-white';
