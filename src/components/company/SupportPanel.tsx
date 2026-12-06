import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { BookOpen, ChevronDown, LifeBuoy, MessageSquarePlus } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/helpers';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { ErrorNote, Spinner } from '@/components/ui-bits';
import { TicketStatus, TicketThread } from '@/components/support/TicketThread';
import { TICKET_CATEGORIES } from '@/lib/support';
import { btnPrimary, btnSecondary, cardCls, inputCls, labelCls } from '@/lib/ui';

const GUIDES: {title: string;steps: string[];}[] = [
{
  title: 'Hotelseite veröffentlichen',
  steps: [
  'Stammdaten, Zimmer & Preise sowie Bilder im Reiter „Design & Slider“ pflegen.',
  'Unter „Steuerdaten & Freigabe“ Steuernummer und USt-IdNr. eintragen.',
  'Impressum, Datenschutz, AGB, Reiserichtlinien und Widerrufsbelehrung unter „AGB & Impressum“ hinterlegen.',
  'Seite zur Freigabe einreichen – DineStays prüft und schaltet manuell frei.']

},
{
  title: 'Online-Zahlung einrichten',
  steps: [
  'Reiter „Zahlungsarten“ öffnen und bei Stripe, PayPal oder Mollie auf „Verbinden“ klicken.',
  'Beim Anbieter Ihr eigenes Konto anlegen oder anmelden und die Einrichtung abschließen.',
  'Zurück auf der Plattform „Status prüfen“ klicken. Ist der Anbieter aktiv, können Gäste online bezahlen.',
  'Die Plattform-Provision wird automatisch je Buchung einbehalten, der Rest geht direkt auf Ihr Konto.']

},
{
  title: 'Sprachen & Übersetzungen',
  steps: [
  'Unter „Sprachen & Übersetzung“ Englisch, Italienisch und/oder Niederländisch aktivieren.',
  '„Automatisch übersetzen“ starten – alle Texte inkl. Zimmer, Angebote und Ausflugsziele werden übersetzt.',
  'Einzelne Übersetzungen bei Bedarf von Hand verbessern; diese werden nicht mehr überschrieben.']

},
{
  title: 'Top 10 Ausflugsziele',
  steps: ['Reiter „Top 10 Ausflugsziele“ öffnen.', 'Bis zu 10 Ziele mit Bild, Beschreibung, Entfernung und Link anlegen.', 'Reihenfolge mit den Pfeilen festlegen – Platz 1 wird groß dargestellt.']
},
{
  title: 'Eigene Domain',
  steps: ['Unter „Domain“ Ihren Wunsch eintragen.', 'DineStays erwirbt und verbindet die Domain und informiert Sie über den Status.', 'Abrechnung erfolgt per Rechnung zum festen Jahrespreis.']
}];


/** Help guides plus support tickets to the DineStays team. */
export function SupportPanel({ property }: {property: Tables<'properties'>;}) {
  const { user } = useAuth();
  const [tickets, setTickets] = useState<Tables<'support_tickets'>[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState('general');
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!supabase || !user) return;
    const { data } = await supabase.from('support_tickets').select('*').eq('owner_id', user.id).order('updated_at', { ascending: false });
    setTickets(data ?? []);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  async function create(e: FormEvent) {
    e.preventDefault();
    if (!supabase || !user) return;
    setBusy(true);
    setError(null);
    const { data: t, error: err } = await supabase.
    from('support_tickets').
    insert({ owner_id: user.id, property_id: property.id, subject: subject.trim(), category }).
    select('*').
    single();
    if (err || !t) {
      setBusy(false);
      return setError(err?.message ?? 'Ticket konnte nicht erstellt werden.');
    }
    const { error: msgErr } = await supabase.from('support_messages').insert({ ticket_id: t.id, sender_id: user.id, sender_role: 'company', body: body.trim() });
    setBusy(false);
    if (msgErr) return setError(msgErr.message);
    setSubject('');
    setBody('');
    setCategory('general');
    setCreating(false);
    setSelected(t.id);
    load();
  }

  const current = tickets.find((t) => t.id === selected) ?? null;

  return (
    <div data-ev-id="ev_b12a5ec110" className="flex flex-col gap-6">
			<section data-ev-id="ev_bf4c94b480" className={`${cardCls} flex flex-col gap-4 p-6`}>
				<h2 data-ev-id="ev_28874ddab5" className="flex items-center gap-2 font-heading text-lg font-semibold">
					<BookOpen className="h-5 w-5 text-primary" aria-hidden="true" /> Anleitungen
				</h2>
				<div data-ev-id="ev_cb3260b920" className="flex flex-col divide-y divide-border rounded-lg border border-border">
					{GUIDES.map((g) =>
          <details data-ev-id="ev_992487beb5" key={g.title} className="group">
							<summary data-ev-id="ev_9e3f9f780e" className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 font-medium hover:bg-muted">
								{g.title}
								<ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground transition group-open:rotate-180" aria-hidden="true" />
							</summary>
							<ol data-ev-id="ev_5c0d99861c" className="flex list-decimal flex-col gap-1.5 px-4 pb-4 pl-9 text-sm text-ink/85">
								{g.steps.map((s) =>
              <li data-ev-id="ev_172d9c8e20" key={s} className="text-pretty">
										{s}
									</li>
              )}
							</ol>
						</details>
          )}
				</div>
			</section>

			<section data-ev-id="ev_f9dba7e9e1" className={`${cardCls} flex flex-col gap-5 p-6`}>
				<div data-ev-id="ev_01b2281ce1" className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
					<div data-ev-id="ev_faf22631f3">
						<h2 data-ev-id="ev_e1c7871588" className="flex items-center gap-2 font-heading text-lg font-semibold">
							<LifeBuoy className="h-5 w-5 text-primary" aria-hidden="true" /> Support-Tickets
						</h2>
						<p data-ev-id="ev_3de010a963" className="mt-1 text-sm text-muted-foreground">Ihre Anfragen gehen direkt an das DineStays-Team. Antworten erscheinen hier.</p>
					</div>
					{!creating &&
          <button data-ev-id="ev_d659aafe19" type="button" onClick={() => setCreating(true)} className={`${btnPrimary} shrink-0`}>
							<MessageSquarePlus className="h-4 w-4" aria-hidden="true" /> Neues Ticket
						</button>
          }
				</div>

				{creating &&
        <form data-ev-id="ev_cf1a928e3f" onSubmit={create} className="flex flex-col gap-4 rounded-lg border border-border bg-muted/40 p-5">
						<div data-ev-id="ev_c4e63aa728" className="grid gap-4 sm:grid-cols-[1fr_14rem]">
							<label data-ev-id="ev_cd2e0966fa" className={labelCls}>
								Betreff
								<input data-ev-id="ev_0b2e877bed" required minLength={3} maxLength={200} value={subject} onChange={(e) => setSubject(e.target.value)} className={inputCls} />
							</label>
							<label data-ev-id="ev_7edba02f23" className={labelCls}>
								Thema
								<select data-ev-id="ev_8cff5184cd" value={category} onChange={(e) => setCategory(e.target.value)} className={inputCls}>
									{Object.entries(TICKET_CATEGORIES).map(([k, v]) =>
                <option data-ev-id="ev_c744bb6f00" key={k} value={k}>
											{v}
										</option>
                )}
								</select>
							</label>
						</div>
						<label data-ev-id="ev_223cc4c280" className={labelCls}>
							Nachricht
							<textarea data-ev-id="ev_de5f69dd1d" required rows={5} maxLength={5000} value={body} onChange={(e) => setBody(e.target.value)} className={`${inputCls} resize-y`} />
						</label>
						<ErrorNote message={error} />
						<div data-ev-id="ev_7bf7c41c81" className="flex flex-wrap gap-3">
							<button data-ev-id="ev_f3492d8b82" type="submit" disabled={busy} className={btnPrimary}>
								{busy ? 'Wird gesendet …' : 'Ticket senden'}
							</button>
							<button data-ev-id="ev_3d3b6bcfc2" type="button" onClick={() => setCreating(false)} className={btnSecondary}>
								Abbrechen
							</button>
						</div>
					</form>
        }

				{loading ?
        <Spinner /> :
        tickets.length === 0 ?
        !creating && <p data-ev-id="ev_47f52673ed" className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">Noch keine Tickets.</p> :

        <div data-ev-id="ev_523b75d3f8" className="grid gap-5 lg:grid-cols-[18rem_1fr]">
						<ul data-ev-id="ev_a7fa6fa84b" className="flex flex-col gap-2">
							{tickets.map((t) =>
            <li data-ev-id="ev_7b73e59b96" key={t.id}>
									<button data-ev-id="ev_75dabe07b6"
              type="button"
              onClick={() => setSelected(t.id)}
              className={`flex w-full flex-col gap-1 rounded-lg border p-3 text-left transition ${selected === t.id ? 'border-primary bg-secondary/60' : 'border-border hover:bg-muted'}`}>
                
										<span data-ev-id="ev_ea054bdcbd" className="line-clamp-1 font-medium">{t.subject}</span>
										<span data-ev-id="ev_f69ec91372" className="flex items-center gap-2 text-xs text-muted-foreground">
											<TicketStatus status={t.status} /> {new Date(t.updated_at).toLocaleDateString('de-DE')}
										</span>
									</button>
								</li>
            )}
						</ul>
						<div data-ev-id="ev_343659ff37" className="rounded-lg border border-border p-4">
							{current ? <TicketThread key={current.id} ticket={current} role="company" onChanged={load} /> : <p data-ev-id="ev_df1874c15a" className="text-sm text-muted-foreground">Wählen Sie ein Ticket aus.</p>}
						</div>
					</div>
        }
			</section>
		</div>);

}