import { useRef, useState } from 'react';
import { ImagePlus, Trash2, Upload } from 'lucide-react';
import { mediaUrl, uploadMedia } from '@/lib/media';
import { Spinner } from '@/components/ui-bits';
import { btnGhost, btnSecondary } from '@/lib/ui';

interface Props {
  propertyId: string;
  path: string | null;
  onChange: (path: string | null) => void;
  label: string;
  hint?: string;
  aspect?: string;
  fit?: 'cover' | 'contain';
}

/** Uploads an image from the local disk into the property's media folder. */
export function ImageUpload({ propertyId, path, onChange, label, hint, aspect = 'aspect-[16/9]', fit = 'cover' }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const url = mediaUrl(path);

  async function pick(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    setError(null);
    const res = await uploadMedia(propertyId, file);
    setBusy(false);
    if (inputRef.current) inputRef.current.value = '';
    if (res.error) return setError(res.error);
    if (res.path) onChange(res.path);
  }

  return (
    <div data-ev-id="ev_c23a0f65ec" className="flex flex-col gap-2">
			<span data-ev-id="ev_d1eb20783e" className="text-sm font-medium text-ink">{label}</span>
			<div data-ev-id="ev_83760cbede" className={`relative overflow-hidden rounded-lg border border-dashed border-border bg-muted ${aspect}`}>
				{url ?
        <img data-ev-id="ev_673b9bb8d7" src={url} alt={`Vorschau: ${label}`} className={`h-full w-full ${fit === 'contain' ? 'object-contain p-4' : 'object-cover'}`} /> :

        <button data-ev-id="ev_ef32a2bb3a"
        type="button"
        onClick={() => inputRef.current?.click()}
        className="flex h-full w-full flex-col items-center justify-center gap-2 text-sm text-muted-foreground hover:text-ink">
          
						<ImagePlus className="h-7 w-7" aria-hidden="true" />
						Bild auswählen
					</button>
        }
				{busy &&
        <div data-ev-id="ev_d08efc001f" className="absolute inset-0 grid place-items-center bg-white/70">
						<Spinner />
					</div>
        }
			</div>
			<input data-ev-id="ev_b6d84a0989"
      ref={inputRef}
      type="file"
      accept="image/jpeg,image/png,image/webp"
      className="sr-only"
      aria-label={`${label} hochladen`}
      onChange={(e) => pick(e.target.files?.[0])} />
      
			<div data-ev-id="ev_b8c2ada538" className="flex flex-wrap items-center gap-2">
				<button data-ev-id="ev_505561efbd" type="button" onClick={() => inputRef.current?.click()} disabled={busy} className={btnSecondary}>
					<Upload className="h-4 w-4" aria-hidden="true" /> {url ? 'Ersetzen' : 'Hochladen'}
				</button>
				{url &&
        <button data-ev-id="ev_c5f1b556b7" type="button" onClick={() => onChange(null)} className={`${btnGhost} text-red-700`}>
						<Trash2 className="h-4 w-4" aria-hidden="true" /> Entfernen
					</button>
        }
			</div>
			{hint && <p data-ev-id="ev_d16ef8e2d7" className="text-xs text-muted-foreground">{hint}</p>}
			{error &&
      <p data-ev-id="ev_c4ac69e5a9" role="alert" className="text-sm text-red-700">
					{error}
				</p>
      }
		</div>);

}