import { useRef, useState, type FormEvent } from 'react';
import { ExternalLink, FileText, QrCode, Trash2, Upload, UtensilsCrossed, Wifi } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/helpers';
import { SaveBar } from '@/components/company/SaveBar';
import { Spinner, Toggle } from '@/components/ui-bits';
import { btnGhost, btnSecondary, cardCls, inputCls, labelCls } from '@/lib/ui';
import { MEAL_PLANS } from '@/lib/meals';
import { mediaUrl, uploadDocument } from '@/lib/media';
import { usePropertySave } from '@/hooks/use-property-save';

type Property = Tables<'properties'>;

export function ServicesPanel({ property, onSaved }: {property: Property;onSaved: (p: Property) => void;}) {
  const { save, busy, error, setError, saved, setSaved } = usePropertySave(property, onSaved);
  const [wifi, setWifi] = useState(property.wifi_available);
  const [wifiInfo, setWifiInfo] = useState(property.wifi_info ?? '');
  const [prices, setPrices] = useState<Record<string, string>>(() =>
  Object.fromEntries(MEAL_PLANS.map((m) => [m.field, property[m.field] === null ? '' : String(property[m.field])]))
  );
  const [childPercent, setChildPercent] = useState(String(property.meal_child_percent));
  const [menuPath, setMenuPath] = useState(property.menu_path);
  const [checkin, setCheckin] = useState(property.checkin_enabled);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const dirty = () => setSaved(false);

  async function pickMenu(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    const res = await uploadDocument(property.id, file);
    setUploading(false);
    if (fileRef.current) fileRef.current.value = '';
    if (res.error) return setError(res.error);
    if (res.path) {
      setMenuPath(res.path);
      dirty();
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    const mealPayload: Record<string, number | null> = {};
    for (const m of MEAL_PLANS) {
      const raw = prices[m.field].trim().replace(',', '.');
      if (!raw) {
        mealPayload[m.field] = null;
        continue;
      }
      const n = Number(raw);
      if (!Number.isFinite(n) || n < 0) return setError(`Bitte geben Sie für ${m.label} einen gültigen Preis ein.`);
      mealPayload[m.field] = Math.round(n * 100) / 100;
    }
    const cp = Math.round(Number(childPercent));
    if (!Number.isFinite(cp) || cp < 0 || cp > 100) return setError('Der Kinderanteil muss zwischen 0 und 100 % liegen.');
    await save({
      wifi_available: wifi,
      wifi_info: wifiInfo.trim() || null,
      ...mealPayload,
      meal_child_percent: cp,
      menu_path: menuPath,
      checkin_enabled: checkin
    });
  }

  const menuUrl = mediaUrl(menuPath);
  const terminalUrl = `${window.location.origin}/checkin?h=${property.slug}`;

  return (
    <form data-ev-id="ev_f8c348dfc0" onSubmit={submit} className="flex flex-col gap-6">
			<section data-ev-id="ev_6a6913ef3b" className={`${cardCls} flex flex-col gap-4 p-6`}>
				<h2 data-ev-id="ev_03a5264b7f" className="flex items-center gap-2 font-heading text-lg font-semibold">
					<Wifi className="h-5 w-5 text-primary" aria-hidden="true" /> WLAN
				</h2>
				<Toggle
          checked={wifi}
          onChange={(v) => {
            setWifi(v);
            dirty();
          }}
          label="Unterkunft bietet WLAN an"
          description="Wird auf Ihrer Hotelseite als Hinweis angezeigt." />
        
				{wifi &&
        <label data-ev-id="ev_3e28f44a0f" className={labelCls}>
						Hinweis zum WLAN (optional)
						<input data-ev-id="ev_b65fb170cc"
          value={wifiInfo}
          onChange={(e) => {
            setWifiInfo(e.target.value);
            dirty();
          }}
          placeholder="z. B. Kostenfrei in allen Zimmern"
          className={inputCls} />
          
						<span data-ev-id="ev_246fc0bee4" className="mt-1 block text-xs font-normal text-muted-foreground">Tragen Sie hier kein WLAN-Passwort ein – der Text ist öffentlich sichtbar.</span>
					</label>
        }
			</section>

			<section data-ev-id="ev_540b4be496" className={`${cardCls} flex flex-col gap-4 p-6`}>
				<div data-ev-id="ev_19e54f8811">
					<h2 data-ev-id="ev_43483bc5c8" className="flex items-center gap-2 font-heading text-lg font-semibold">
						<UtensilsCrossed className="h-5 w-5 text-primary" aria-hidden="true" /> Verpflegung
					</h2>
					<p data-ev-id="ev_a5a3f23957" className="mt-1 text-sm text-muted-foreground">
						Preis pro Erwachsenem und Nacht. Leer lassen = nicht angeboten. Gäste wählen die Verpflegung bei der Buchung, der Betrag wird automatisch für den gewählten Zeitraum
						berechnet.
					</p>
				</div>
				<div data-ev-id="ev_11ebf0c399" className="grid gap-4 sm:grid-cols-3">
					{MEAL_PLANS.map((m) =>
          <label data-ev-id="ev_d6db67156a" key={m.id} className={labelCls}>
							{m.label} (€)
							<input data-ev-id="ev_1ca43585d8"
            inputMode="decimal"
            value={prices[m.field]}
            onChange={(e) => {
              setPrices((p) => ({ ...p, [m.field]: e.target.value }));
              dirty();
            }}
            placeholder="nicht angeboten"
            className={inputCls} />
            
							<span data-ev-id="ev_ea3d68f7c3" className="mt-1 block text-xs font-normal text-muted-foreground">{m.description}</span>
						</label>
          )}
				</div>
				<label data-ev-id="ev_1f7d024dd6" className={`${labelCls} max-w-xs`}>
					Kinder zahlen (% vom Erwachsenenpreis)
					<input data-ev-id="ev_904e8b70f9"
          type="number"
          min={0}
          max={100}
          value={childPercent}
          onChange={(e) => {
            setChildPercent(e.target.value);
            dirty();
          }}
          className={inputCls} />
          
				</label>

				<div data-ev-id="ev_5f1d18df53" className="flex flex-col gap-2 border-t border-border pt-4">
					<span data-ev-id="ev_b5382575a2" className="text-sm font-medium text-ink">Speisekarte (PDF oder Bild)</span>
					{menuUrl ?
          <a data-ev-id="ev_7afe6ca16d" href={menuUrl} target="_blank" rel="noopener" className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline">
							<FileText className="h-4 w-4" aria-hidden="true" /> Aktuelle Speisekarte ansehen <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
						</a> :

          <p data-ev-id="ev_87e46c64e8" className="text-sm text-muted-foreground">Noch keine Speisekarte hochgeladen.</p>
          }
					<input data-ev-id="ev_a29d896b2c"
          ref={fileRef}
          type="file"
          accept="application/pdf,image/jpeg,image/png,image/webp"
          className="sr-only"
          aria-label="Speisekarte hochladen"
          onChange={(e) => pickMenu(e.target.files?.[0])} />
          
					<div data-ev-id="ev_4f6c010a2a" className="flex flex-wrap items-center gap-2">
						<button data-ev-id="ev_acfc3ad448" type="button" onClick={() => fileRef.current?.click()} disabled={uploading} className={btnSecondary}>
							{uploading ? <Spinner className="h-4 w-4 border-2" /> : <Upload className="h-4 w-4" aria-hidden="true" />} {menuUrl ? 'Ersetzen' : 'Hochladen'}
						</button>
						{menuUrl &&
            <button data-ev-id="ev_cc2cf8750c"
            type="button"
            onClick={() => {
              setMenuPath(null);
              dirty();
            }}
            className={`${btnGhost} text-red-700`}>
              
								<Trash2 className="h-4 w-4" aria-hidden="true" /> Entfernen
							</button>
            }
					</div>
					<p data-ev-id="ev_f0e00dd16f" className="text-xs text-muted-foreground">Max. 10 MB. Nach dem Hochladen bitte speichern.</p>
				</div>
			</section>

			<section data-ev-id="ev_08a3dd3b8d" className={`${cardCls} flex flex-col gap-4 p-6`}>
				<h2 data-ev-id="ev_e1f96dc556" className="flex items-center gap-2 font-heading text-lg font-semibold">
					<QrCode className="h-5 w-5 text-primary" aria-hidden="true" /> Check-in & Check-out
				</h2>
				<Toggle
          checked={checkin}
          onChange={(v) => {
            setCheckin(v);
            dirty();
          }}
          label="Online-Check-in per QR-Code und PIN"
          description="Mit der Buchungsbestätigung erhalten Gäste einen QR-Code und eine 6-stellige PIN. Damit checken sie ab dem Anreisetag selbst ein und am Ende aus." />
        
				{checkin &&
        <div data-ev-id="ev_49ae2a12d5" className="rounded-md bg-muted px-4 py-3 text-sm">
						<p data-ev-id="ev_aeeba0f654" className="font-medium">Check-in-Terminal für Ihre Rezeption (PIN-Eingabe):</p>
						<a data-ev-id="ev_2ccfa2e594" href={terminalUrl} target="_blank" rel="noopener" className="mt-1 inline-flex items-center gap-1.5 break-all font-semibold text-primary hover:underline">
							{terminalUrl} <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
						</a>
						<p data-ev-id="ev_8f7edfe7b7" className="mt-1 text-muted-foreground">Öffnen Sie diese Seite z. B. auf einem Tablet am Empfang.</p>
					</div>
        }
			</section>
			<SaveBar busy={busy} saved={saved} error={error} />
		</form>);

}