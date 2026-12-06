import { CheckCircle2 } from 'lucide-react';
import { ErrorNote } from '@/components/ui-bits';
import { btnPrimary } from '@/lib/ui';

export function SaveBar({ busy, saved, error, label = 'Änderungen speichern' }: {busy: boolean;saved: boolean;error: string | null;label?: string;}) {
  return (
    <div data-ev-id="ev_e472160a54" className="flex flex-col gap-3">
			<ErrorNote message={error} />
			<div data-ev-id="ev_1215fa2133" className="flex items-center justify-end gap-4">
				{saved &&
        <span data-ev-id="ev_572a92c053" className="flex items-center gap-1.5 text-sm font-medium text-emerald-700" role="status">
						<CheckCircle2 className="h-4 w-4" aria-hidden="true" /> Gespeichert
					</span>
        }
				<button data-ev-id="ev_32775ced64" type="submit" disabled={busy} className={btnPrimary}>
					{busy ? 'Wird gespeichert …' : label}
				</button>
			</div>
		</div>);

}

export function ColorField({ label, value, onChange }: {label: string;value: string;onChange: (v: string) => void;}) {
  const valid = /^#[0-9a-fA-F]{6}$/.test(value);
  return (
    <label data-ev-id="ev_56d94246bf" className="block text-sm font-medium text-ink">
			{label}
			<span data-ev-id="ev_d26df9cd89" className="mt-1.5 flex items-center gap-2 rounded-md border border-input bg-white p-1.5 pr-3 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20">
				<input data-ev-id="ev_07df189852"
        type="color"
        value={valid ? value : '#000000'}
        onChange={(e) => onChange(e.target.value)}
        aria-label={`${label} wählen`}
        className="h-9 w-12 cursor-pointer rounded border-0 bg-transparent" />
        
				<input data-ev-id="ev_768c374356"
        value={value}
        onChange={(e) => onChange(e.target.value.trim())}
        maxLength={7}
        aria-invalid={!valid}
        className="w-full bg-transparent font-medium uppercase text-ink focus:outline-none" />
        
			</span>
			{!valid && <span data-ev-id="ev_8e9b291f28" className="mt-1 block text-xs text-red-700">Format: #RRGGBB</span>}
		</label>);

}