import { useState, type FormEvent } from 'react';
import { AlertTriangle, ArrowRight, CheckCircle2, Circle, ExternalLink, Globe, Loader2, RefreshCw, Trash2 } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/helpers';
import { supabase } from '@/integrations/supabase/client';
import { ErrorNote } from '@/components/ui-bits';
import { btnGhost, btnPrimary, btnSecondary, cardCls, inputCls, labelCls } from '@/lib/ui';
import { isValidDomain, normalizeDomain } from '@/lib/domains';
import { usePropertySave } from '@/hooks/use-property-save';
import { DomainOrderPanel } from '@/components/company/DomainOrderPanel';

type Property = Tables<'properties'>;

const STEPS = [
{ id: 'requested', label: 'Eingereicht', text: 'Ihre Wunsch-Domain liegt DineStays vor.' },
{ id: 'connecting', label: 'Wird verbunden', text: 'DineStays registriert und richtet die Domain ein. Sie müssen nichts tun.' },
{ id: 'active', label: 'Aktiv', text: 'Ihre Hotelseite ist unter der Domain erreichbar.' }] as
const;

const dateFmt = new Intl.DateTimeFormat('de-DE', { dateStyle: 'medium', timeStyle: 'short' });
const fmt = (d: string | null) => d ? dateFmt.format(new Date(d)) : '–';

export function DomainPanel({ property, onSaved }: {property: Property;onSaved: (p: Property) => void;}) {
  const { save, busy, error, setError } = usePropertySave(property, onSaved);
  const [domain, setDomain] = useState(property.custom_domain ?? '');
  const [refreshing, setRefreshing] = useState(false);

  const current = property.custom_domain;
  const status = property.domain_status;
  const stepIndex = STEPS.findIndex((s) => s.id === status);
  const platformUrl = `${window.location.origin}/hotel/${property.slug}`;
  const friendlyError = error?.includes('properties_custom_domain_key') ? 'Diese Domain ist bereits einer anderen Unterkunft zugeordnet.' : error;

  async function submit(e: FormEvent) {
    e.preventDefault();
    const d = normalizeDomain(domain);
    if (!d) return setError('Bitte geben Sie eine Domain ein.');
    if (!isValidDomain(d)) return setError('Bitte geben Sie eine gültige Domain an, z. B. www.hotel-alpenglanz.de.');
    if (d === current) return;
    if (current && !window.confirm(`Die Zuordnung zu ${current} wird beendet und ${d} neu eingereicht. Fortfahren?`)) return;
    if (await save({ custom_domain: d })) setDomain(d);
  }

  async function remove() {
    if (!current || !window.confirm(`Domain ${current} wirklich entfernen? Ihre Hotelseite bleibt unter der DineStays-Adresse erreichbar.`)) return;
    if (await save({ custom_domain: null })) setDomain('');
  }

  async function refresh() {
    if (!supabase) return;
    setRefreshing(true);
    const { data } = await supabase.from('properties').select('*').eq('id', property.id).maybeSingle();
    if (data) onSaved(data);
    setRefreshing(false);
  }

  return (
    <div data-ev-id="ev_6cf3aaf43d" className="grid gap-6 lg:grid-cols-[1fr_24rem]">
			<div data-ev-id="ev_666bcd71ef" className="flex min-w-0 flex-col gap-6">
				<DomainOrderPanel property={property} />
				<form data-ev-id="ev_3f8a001015" onSubmit={submit} className={`${cardCls} flex flex-col gap-4 p-6`}>
					<div data-ev-id="ev_1766f00af4">
						<h2 data-ev-id="ev_d4ba607d69" className="flex items-center gap-2 font-heading text-lg font-semibold">
							<Globe className="h-5 w-5 text-primary" aria-hidden="true" /> Wunsch-Domain
						</h2>
						<p data-ev-id="ev_b7d57527e7" className="mt-1 text-sm text-muted-foreground">
							Unter dieser Adresse soll Ihre Hotelseite erscheinen. DineStays prüft die Verfügbarkeit, registriert die Domain und richtet alles Technische für Sie ein.
						</p>
					</div>
					<label data-ev-id="ev_75ef87f364" className={labelCls}>
						Domain
						<input data-ev-id="ev_033914cece" value={domain} onChange={(e) => setDomain(e.target.value)} placeholder="www.hotel-alpenglanz.de" autoComplete="off" spellCheck={false} className={inputCls} />
					</label>
					<ErrorNote message={friendlyError} />
					<div data-ev-id="ev_2f2a8c4a67" className="flex flex-wrap gap-2">
						<button data-ev-id="ev_061d664012" type="submit" disabled={busy} className={btnPrimary}>
							{busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
							{current ? 'Domain ändern' : 'Domain einreichen'}
						</button>
						{current &&
            <button data-ev-id="ev_665dd58a67" type="button" onClick={remove} disabled={busy} className={btnGhost}>
								<Trash2 className="h-4 w-4" aria-hidden="true" /> Entfernen
							</button>
            }
					</div>
				</form>

				{current &&
        <section data-ev-id="ev_3947ce9b1d" className={`${cardCls} flex flex-col gap-5 p-6`} aria-labelledby="domain-status">
						<div data-ev-id="ev_2bcb38ae72" className="flex flex-wrap items-center justify-between gap-3">
							<h2 data-ev-id="ev_b12dcdd2c5" id="domain-status" className="font-heading text-lg font-semibold">Verbindungsstatus</h2>
							<button data-ev-id="ev_23795a0cbf" type="button" onClick={refresh} disabled={refreshing} className={btnSecondary}>
								<RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} aria-hidden="true" /> Aktualisieren
							</button>
						</div>

						{status === 'error' ?
          <p data-ev-id="ev_0b729282b8" role="alert" className="flex items-start gap-3 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
								<AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
								<span data-ev-id="ev_00092abf48">
									<strong data-ev-id="ev_a81f2923cf" className="block">Verbindung fehlgeschlagen</strong>
									DineStays kümmert sich darum und meldet sich bei Ihnen.
								</span>
							</p> :

          <ol data-ev-id="ev_9c8622e8e9" className="grid gap-3 sm:grid-cols-3">
								{STEPS.map((s, i) => {
              const done = i < stepIndex || status === 'active';
              const now = i === stepIndex && status !== 'active';
              return (
                <li data-ev-id="ev_1e8b61454a"
                key={s.id}
                aria-current={now ? 'step' : undefined}
                className={`rounded-lg border p-4 ${done ? 'border-primary/30 bg-primary/5' : now ? 'border-accent bg-accent/5' : 'border-border'}`}>
                  
											<p data-ev-id="ev_f89dd321e9" className="flex items-center gap-2 font-semibold">
												{done ?
                    <CheckCircle2 className="h-5 w-5 text-primary" aria-hidden="true" /> :
                    now ?
                    <Loader2 className="h-5 w-5 animate-spin text-accent" aria-hidden="true" /> :

                    <Circle className="h-5 w-5 text-ink/30" aria-hidden="true" />
                    }
												{s.label}
											</p>
											<p data-ev-id="ev_fef7f7c29e" className="mt-1 text-sm text-muted-foreground">{s.text}</p>
										</li>);

            })}
							</ol>
          }

						{property.domain_note &&
          <div data-ev-id="ev_2c947c76d4" className="rounded-md border border-border bg-muted px-4 py-3 text-sm">
								<p data-ev-id="ev_6e3f86915a" className="font-semibold text-ink">Hinweis von DineStays</p>
								<p data-ev-id="ev_c325d02740" className="mt-1 whitespace-pre-line text-ink/80">{property.domain_note}</p>
							</div>
          }

						{status !== 'active' && <p data-ev-id="ev_f750899e0d" className="text-sm text-muted-foreground">Registrierung und technische Einrichtung übernimmt DineStays. Ihre Hotelseite bleibt so lange unter der DineStays-Adresse erreichbar.</p>}
					</section>
        }
			</div>

			<aside data-ev-id="ev_841e5eaa05" aria-label="Domain-Zuordnung" className="flex flex-col gap-4 lg:sticky lg:top-6 lg:self-start">
				<section data-ev-id="ev_8ef2de67f3" className={`${cardCls} flex flex-col gap-4 p-5`}>
					<h2 data-ev-id="ev_3209d61251" className="font-heading text-base font-semibold">Zuordnung</h2>
					<div data-ev-id="ev_59116ebeb8" className="flex flex-col gap-2 text-sm">
						<div data-ev-id="ev_54bca8b844" className="rounded-md border border-border p-3">
							<p data-ev-id="ev_eee3c65a4d" className="text-xs text-muted-foreground">Domain</p>
							<p data-ev-id="ev_2ba49de600" className="font-semibold break-all">{current ?? 'Noch keine Domain'}</p>
						</div>
						<ArrowRight className="mx-auto h-4 w-4 rotate-90 text-muted-foreground" aria-hidden="true" />
						<div data-ev-id="ev_91c48305e0" className="rounded-md border border-border p-3">
							<p data-ev-id="ev_5857e1c895" className="text-xs text-muted-foreground">Hotelseite</p>
							<p data-ev-id="ev_80928a9afc" className="font-semibold">{property.name}</p>
							<p data-ev-id="ev_211b390191" className="text-xs break-all text-muted-foreground">/hotel/{property.slug}</p>
						</div>
					</div>
					<dl data-ev-id="ev_a369c175a6" className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 border-t border-border pt-4 text-sm">
						<dt data-ev-id="ev_39afede3b7" className="text-muted-foreground">Eingereicht</dt>
						<dd data-ev-id="ev_c89eb4153e" className="text-right font-medium">{fmt(property.domain_requested_at)}</dd>
						<dt data-ev-id="ev_110461c012" className="text-muted-foreground">Verbunden</dt>
						<dd data-ev-id="ev_30799c4fe7" className="text-right font-medium">{fmt(property.domain_connected_at)}</dd>
					</dl>
					<div data-ev-id="ev_000a5b5a75" className="flex flex-col gap-2 border-t border-border pt-4 text-sm">
						<a data-ev-id="ev_47d56baa3a" href={platformUrl} target="_blank" rel="noopener" className="inline-flex items-center gap-1.5 font-medium text-primary hover:underline">
							DineStays-Adresse öffnen <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
						</a>
						{current && status === 'active' &&
            <a data-ev-id="ev_4326a9ad3f" href={`https://${current}`} target="_blank" rel="noopener" className="inline-flex items-center gap-1.5 font-medium text-primary hover:underline">
								{current} öffnen <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
							</a>
            }
					</div>
				</section>
				<p data-ev-id="ev_63fff4a0b9" className="text-xs text-muted-foreground">
					Suchmaschinen verwenden Ihre eigene Domain als Hauptadresse, sobald sie aktiv ist. Bis dahin bleibt die DineStays-Adresse maßgeblich.
				</p>
			</aside>
		</div>);

}