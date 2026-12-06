import type { Tables } from '@/integrations/supabase/helpers';

export type Property = Tables<'properties'>;

export interface OperatorPanelProps {
  properties: Property[];
  owners: Record<string, {email: string | null;full_name: string | null;}>;
  onUpdated: (p: Property) => void;
  /** Staff with read-only access (e.g. accounting) */
  readOnly?: boolean;
}

// eslint-disable-next-line react-refresh/only-export-components
export const DOMAIN_STATUS: Record<string, {label: string;className: string;}> = {
  none: { label: 'Keine Domain', className: 'bg-muted text-muted-foreground ring-border' },
  requested: { label: 'Eingereicht', className: 'bg-amber-50 text-amber-900 ring-amber-300' },
  connecting: { label: 'Wird verbunden', className: 'bg-sky-50 text-sky-900 ring-sky-300' },
  active: { label: 'Aktiv', className: 'bg-primary/10 text-primary ring-primary/30' },
  error: { label: 'Fehler', className: 'bg-red-50 text-red-800 ring-red-200' }
};

export function Pill({ label, className }: {label: string;className: string;}) {
  return <span data-ev-id="ev_342e79b68e" className={`inline-flex items-center rounded px-2 py-0.5 text-xs font-semibold whitespace-nowrap ring-1 ring-inset ${className}`}>{label}</span>;
}