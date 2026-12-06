import { useState } from 'react';
import { CalendarX, CheckCircle2, Clock, Plus, Trash2, Users } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/helpers';
import { supabase } from '@/integrations/supabase/client';
import { ErrorNote, Toggle } from '@/components/ui-bits';
import { btnGhost, btnPrimary, btnSecondary, cardCls, inputCls, labelCls } from '@/lib/ui';
import { WEEKDAYS, isValidTime, isoDate, parseHours, type OpeningHours } from '@/lib/restaurant';

type Property = Tables<'properties'>;

/** Opening hours, seats and reservation rules of a Gasthaus/Wirtschaft. */
export function RestaurantSettingsPanel({ property, onSaved }: {property: Property;onSaved: (p: Property) => void;}) {
  const [hours, setHours] = useState<OpeningHours>(() => parseHours(property.opening_hours));
  const [form, setForm] = useState({
    reservation_enabled: property.reservation_enabled,
    reservation_seats: String(property.reservation_seats),
    reservation_slot_minutes: String(property.reservation_slot_minutes),
    reservation_duration_minutes: String(property.reservation_duration_minutes),
    reservation_max_party: String(property.reservation_max_party),
    reservation_lead_minutes: String(property.reservation_lead_minutes),
    reservation_days_ahead: String(property.reservation_days_ahead),
    reservation_note: property.reservation_note ?? ''
  });
  const [closed, setClosed] = useState<string[]>(() => [...(property.reservation_closed_dates ?? [])].sort());
  const [newClosed, setNewClosed] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const set = <K extends keyof typeof form,>(k: K, v: (typeof form)[K]) => {
    setForm((f) => ({ ...f, [k]: v }));
    setSaved(false);
  };
  const setDay = (dow: number, list: [string, string][]) => {
    setHours((h) => ({ ...h, [String(dow)]: list }));
    setSaved(false);
  };

  async function save() {
    if (!supabase) return;
    setError(null);
    for (const d of WEEKDAYS) {
      for (const [o, c] of hours[String(d.dow)] ?? []) {
        if (!isValidTime(o) || !isValidTime(c) || c <= o) return setError(`${d.label}: Bitte prüfen Sie die Zeiten – „bis“ muss nach „von“ liegen.`);
        if (c < '01:00') return setError(`${d.label}: Schließzeiten nach Mitternacht bitte als 23:59 eintragen.`);
      }
    }
    const num = (v: string) => Math.floor(Number(v));
    const payload = {
      opening_hours: hours,
      reservation_enabled: form.reservation_enabled,
      reservation_seats: num(form.reservation_seats),
      reservation_slot_minutes: num(form.reservation_slot_minutes),
      reservation_duration_minutes: num(form.reservation_duration_minutes),
      reservation_max_party: num(form.reservation_max_party),
      reservation_lead_minutes: num(form.reservation_lead_minutes),
      reservation_days_ahead: num(form.reservation_days_ahead),
      reservation_closed_dates: closed,
      reservation_note: form.reservation_note.trim().slice(0, 500) || null
    };
    if (!(payload.reservation_seats >= 1 && payload.reservation_seats <= 2000)) return setError('Bitte geben Sie zwischen 1 und 2000 Sitzplätze an.');
    if (!(payload.reservation_max_party >= 1 && payload.reservation_max_party <= Math.min(100, payload.reservation_seats))) return setError('Die maximale Gruppengröße muss zwischen 1 und der Anzahl der Plätze liegen.');
    if (!(payload.reservation_days_ahead >= 1 && payload.reservation_days_ahead <= 365)) return setError('Reservierungen im Voraus: 1 bis 365 Tage.');
    setBusy(true);
    const { data, error: err } = await supabase.from('properties').update(payload).eq('id', property.id).select().single();
    setBusy(false);
    if (err) return setError(err.message);
    if (data) onSaved(data);
    setSaved(true);
  }

  const today = isoDate();

  return (
    <div data-ev-id="ev_6b0ea75579" className="flex flex-col gap-6">
			<section data-ev-id="ev_1b4e7690e6" className={`${cardCls} flex flex-col gap-4 p-6`}>
				<h2 data-ev-id="ev_cf3bf853bc" className="flex items-center gap-2 font-heading text-lg font-semibold">
					<Clock className="h-5 w-5 text-primary" aria-hidden="true" /> Öffnungszeiten
				</h2>
				<p data-ev-id="ev_cd227e2fec" className="text-sm text-muted-foreground">Reservierbar ist bis 1 Stunde vor Schließung. Tage ohne Zeiten gelten als Ruhetag. Für Mittag und Abend können Sie mehrere Zeiträume anlegen.</p>
				<div data-ev-id="ev_166ca60d6f" className="divide-y divide-border">
					{WEEKDAYS.map((d) => {
            const list = hours[String(d.dow)] ?? [];
            return (
              <div data-ev-id="ev_1e1801acf6" key={d.dow} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-start">
								<p data-ev-id="ev_dda0f02786" className="w-32 shrink-0 pt-2.5 font-medium">{d.label}</p>
								<div data-ev-id="ev_1088d2aae6" className="flex flex-1 flex-col gap-2">
									{list.length === 0 && <p data-ev-id="ev_7badd8b4f0" className="pt-2.5 text-sm text-muted-foreground">Ruhetag</p>}
									{list.map(([o, c], i) =>
                  <div data-ev-id="ev_6919294278" key={i} className="flex items-center gap-2">
											<input data-ev-id="ev_9e7fe5971f" type="time" aria-label={`${d.label} von`} value={o} onChange={(e) => setDay(d.dow, list.map((w, j) => j === i ? [e.target.value, w[1]] : w))} className={`${inputCls} mt-0 w-32`} />
											<span data-ev-id="ev_1462f66330" className="text-muted-foreground">bis</span>
											<input data-ev-id="ev_be8258aed6" type="time" aria-label={`${d.label} bis`} value={c} onChange={(e) => setDay(d.dow, list.map((w, j) => j === i ? [w[0], e.target.value] : w))} className={`${inputCls} mt-0 w-32`} />
											<button data-ev-id="ev_834910ff27" type="button" onClick={() => setDay(d.dow, list.filter((_, j) => j !== i))} className={btnGhost} aria-label="Zeitraum entfernen">
												<Trash2 className="h-4 w-4" aria-hidden="true" />
											</button>
										</div>
                  )}
								</div>
								{list.length < 3 &&
                <button data-ev-id="ev_781fb7eff6" type="button" onClick={() => setDay(d.dow, [...list, list.length ? ['17:30', '22:00'] : ['11:30', '14:30']])} className={`${btnGhost} self-start`}>
										<Plus className="h-4 w-4" aria-hidden="true" /> Zeitraum
									</button>
                }
							</div>);

          })}
				</div>
			</section>

			<section data-ev-id="ev_ecd1df0940" className={`${cardCls} flex flex-col gap-4 p-6`}>
				<h2 data-ev-id="ev_448ecb681e" className="flex items-center gap-2 font-heading text-lg font-semibold">
					<Users className="h-5 w-5 text-primary" aria-hidden="true" /> Plätze & Online-Reservierung
				</h2>
				<Toggle checked={form.reservation_enabled} onChange={(v) => set('reservation_enabled', v)} label="Online-Tischreservierung aktiv" description="Reservierungen werden automatisch bestätigt, solange im Zeitfenster Plätze frei sind." />
				<div data-ev-id="ev_7696789b1f" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
					<label data-ev-id="ev_27efff6132" className={labelCls}>
						Sitzplätze für Online-Reservierungen
						<input data-ev-id="ev_acdc333588" inputMode="numeric" value={form.reservation_seats} onChange={(e) => set('reservation_seats', e.target.value.replace(/\D/g, ''))} className={inputCls} />
					</label>
					<label data-ev-id="ev_c01a6b7fbc" className={labelCls}>
						Aufenthaltsdauer pro Tisch
						<select data-ev-id="ev_97f97a7bda" value={form.reservation_duration_minutes} onChange={(e) => set('reservation_duration_minutes', e.target.value)} className={inputCls}>
							{[60, 90, 120, 150, 180, 240].map((m) => <option data-ev-id="ev_3d35c6daf2" key={m} value={m}>{m / 60 >= 1 ? `${String(m / 60).replace('.', ',')} Std.` : `${m} Min.`}</option>)}
						</select>
					</label>
					<label data-ev-id="ev_22f6101297" className={labelCls}>
						Zeitraster
						<select data-ev-id="ev_5c9235a2d7" value={form.reservation_slot_minutes} onChange={(e) => set('reservation_slot_minutes', e.target.value)} className={inputCls}>
							<option data-ev-id="ev_d71d761d9b" value="15">alle 15 Minuten</option>
							<option data-ev-id="ev_f467dbbba1" value="30">alle 30 Minuten</option>
							<option data-ev-id="ev_641df2c868" value="60">stündlich</option>
						</select>
					</label>
					<label data-ev-id="ev_39d0821155" className={labelCls}>
						Max. Personen pro Reservierung
						<input data-ev-id="ev_d8b8c356bc" inputMode="numeric" value={form.reservation_max_party} onChange={(e) => set('reservation_max_party', e.target.value.replace(/\D/g, ''))} className={inputCls} />
					</label>
					<label data-ev-id="ev_361c740f9b" className={labelCls}>
						Frühestens reservierbar
						<select data-ev-id="ev_30ecf77ed2" value={form.reservation_lead_minutes} onChange={(e) => set('reservation_lead_minutes', e.target.value)} className={inputCls}>
							<option data-ev-id="ev_774b4725e5" value="0">sofort</option>
							<option data-ev-id="ev_c765c79a46" value="30">30 Min. vorher</option>
							<option data-ev-id="ev_7fc4fded87" value="60">1 Std. vorher</option>
							<option data-ev-id="ev_602bbd7f66" value="120">2 Std. vorher</option>
							<option data-ev-id="ev_834a7210a7" value="240">4 Std. vorher</option>
							<option data-ev-id="ev_1688b65749" value="1440">1 Tag vorher</option>
						</select>
					</label>
					<label data-ev-id="ev_e56328183f" className={labelCls}>
						Bis zu … Tage im Voraus
						<input data-ev-id="ev_515ec2fbe7" inputMode="numeric" value={form.reservation_days_ahead} onChange={(e) => set('reservation_days_ahead', e.target.value.replace(/\D/g, ''))} className={inputCls} />
					</label>
				</div>
				<label data-ev-id="ev_ec265b1d98" className={labelCls}>
					Hinweis für Gäste (optional)
					<textarea data-ev-id="ev_1b9e0ed0c8" rows={2} maxLength={500} value={form.reservation_note} onChange={(e) => set('reservation_note', e.target.value)} placeholder="z. B. Tische werden 15 Minuten nach der reservierten Zeit freigegeben." className={`${inputCls} resize-y`} />
				</label>
			</section>

			<section data-ev-id="ev_dcb1c105c2" className={`${cardCls} flex flex-col gap-4 p-6`}>
				<h2 data-ev-id="ev_b16317381c" className="flex items-center gap-2 font-heading text-lg font-semibold">
					<CalendarX className="h-5 w-5 text-primary" aria-hidden="true" /> Geschlossene Tage
				</h2>
				<p data-ev-id="ev_f81d9010aa" className="text-sm text-muted-foreground">Betriebsurlaub, Feiertage oder geschlossene Gesellschaften – an diesen Tagen ist keine Online-Reservierung möglich.</p>
				<div data-ev-id="ev_eb028fa30f" className="flex flex-wrap items-end gap-2">
					<label data-ev-id="ev_53a81b0fe1" className={labelCls}>
						Datum
						<input data-ev-id="ev_652b939bc5" type="date" min={today} value={newClosed} onChange={(e) => setNewClosed(e.target.value)} className={`${inputCls} w-48`} />
					</label>
					<button data-ev-id="ev_6fe0c0c5d5"
          type="button"
          disabled={!newClosed || closed.includes(newClosed)}
          onClick={() => {
            setClosed((c) => [...c, newClosed].sort());
            setNewClosed('');
            setSaved(false);
          }}
          className={btnSecondary}>
            
						<Plus className="h-4 w-4" aria-hidden="true" /> Hinzufügen
					</button>
				</div>
				{closed.filter((d) => d >= today).length > 0 &&
        <ul data-ev-id="ev_4c86ed3420" className="flex flex-wrap gap-2">
						{closed.filter((d) => d >= today).map((d) =>
          <li data-ev-id="ev_1507b7b6db" key={d} className="flex items-center gap-1 rounded-md border border-border bg-muted py-1 pr-1 pl-3 text-sm">
								{new Date(`${d}T12:00:00`).toLocaleDateString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' })}
								<button data-ev-id="ev_2a28393ad4" type="button" onClick={() => {setClosed((c) => c.filter((x) => x !== d));setSaved(false);}} className="rounded p-1 hover:bg-white" aria-label="Tag entfernen">
									<Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
								</button>
							</li>
          )}
					</ul>
        }
			</section>

			<ErrorNote message={error} />
			<div data-ev-id="ev_5a52b987d6" className="flex items-center justify-end gap-4">
				{saved &&
        <span data-ev-id="ev_b42d822d66" className="flex items-center gap-1.5 text-sm font-medium text-emerald-700" role="status">
						<CheckCircle2 className="h-4 w-4" aria-hidden="true" /> Gespeichert
					</span>
        }
				<button data-ev-id="ev_9195361cbf" type="button" onClick={save} disabled={busy} className={btnPrimary}>
					{busy ? 'Wird gespeichert …' : 'Speichern'}
				</button>
			</div>
		</div>);

}