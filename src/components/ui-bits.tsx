import { BOOKING_STATUS } from '@/lib/format';

export function Spinner({ className = '' }: {className?: string;}) {
  return (
    <span data-ev-id="ev_fe52481943"
    role="status"
    aria-label="Lädt"
    className={`inline-block h-7 w-7 animate-spin rounded-full border-[3px] border-border border-t-primary ${className}`} />);


}

export function FullPageSpinner() {
  return (
    <div data-ev-id="ev_57e4f339e8" className="flex min-h-screen items-center justify-center bg-muted">
			<Spinner />
		</div>);

}

interface ToggleProps {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  description?: string;
}

export function Toggle({ checked, onChange, label, description }: ToggleProps) {
  return (
    <div data-ev-id="ev_ca7f13bea3" className="flex items-start justify-between gap-4 rounded-lg border border-border p-4">
			<div data-ev-id="ev_3c01436307">
				<p data-ev-id="ev_e52af1d9ea" className="font-medium text-ink">{label}</p>
				{description && <p data-ev-id="ev_92286e0674" className="mt-0.5 text-sm text-muted-foreground">{description}</p>}
			</div>
			<button data-ev-id="ev_ea5b708bbb"
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition ${checked ? 'bg-primary' : 'bg-ink/20'}`}>
        
				<span data-ev-id="ev_0d939f3d18" className={`inline-block h-5 w-5 rounded-full bg-white shadow transition ${checked ? 'translate-x-6' : 'translate-x-1'}`} />
			</button>
		</div>);

}

export function StatusBadge({ status }: {status: string;}) {
  const s = BOOKING_STATUS[status] ?? { label: status, className: 'bg-muted text-ink ring-border' };
  return <span data-ev-id="ev_ef08bab63b" className={`inline-flex items-center rounded px-2 py-0.5 text-xs font-semibold ring-1 ring-inset ${s.className}`}>{s.label}</span>;
}

export function ErrorNote({ message }: {message: string | null;}) {
  if (!message) return null;
  return (
    <p data-ev-id="ev_9a5d6fb8c0" role="alert" className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
			{message}
		</p>);

}