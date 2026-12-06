import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Ban, Bot, Check, RefreshCw, ShieldAlert, Trash2, X } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/helpers';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { functionError } from '@/lib/notify';
import { ErrorNote, Spinner } from '@/components/ui-bits';
import { btnGhost, btnPrimary, btnSecondary, cardCls, inputCls, labelCls } from '@/lib/ui';
import { Pill, type OperatorPanelProps } from '@/components/operator/types';

type Flag = Tables<'fraud_flags'>;
type Blocked = Tables<'blocked_guest_emails'>;

const KIND: Record<string, string> = {
  failed_payments: 'Viele fehlgeschlagene Zahlungen',
  repeat_email: 'Gleiche E-Mail, viele Anfragen',
  high_amount: 'Hoher Betrag',
  no_show: 'Wiederholt nicht erschienen',
  blocked_attempt: 'Gesperrte E-Mail versucht es erneut'
};
const SEVERITY: Record<string, {label: string;className: string;}> = {
  high: { label: 'Hoch', className: 'bg-red-50 text-red-700 ring-red-300' },
  medium: { label: 'Mittel', className: 'bg-amber-50 text-amber-900 ring-amber-300' },
  low: { label: 'Niedrig', className: 'bg-muted text-ink ring-border' }
};
const dateFmt = new Intl.DateTimeFormat('de-DE', { dateStyle: 'short', timeStyle: 'short' });

/** Fraud protection: automatic flags, thresholds and the e-mail blocklist. */
export function FraudPanel({ properties }: OperatorPanelProps) {
  const { user } = useAuth();
  const [flags, setFlags] = useState<Flag[]>([]);
  const [blocked, setBlocked] = useState<Blocked[]>([]);
  const [settings, setSettings] = useState<Tables<'fraud_settings'> | null>(null);
  const [filter, setFilter] = useState<'open' | 'all'>('open');
  const [loading, setLoading] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [scanNote, setScanNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!supabase) return;
    const [f, b, s] = await Promise.all([
    supabase.from('fraud_flags').select('*').order('last_seen_at', { ascending: false }).limit(500),
    supabase.from('blocked_guest_emails').select('*').order('created_at', { ascending: false }),
    supabase.from('fraud_settings').select('*').maybeSingle()]
    );
    setError(f.error?.message ?? b.error?.message ?? null);
    setFlags(f.data ?? []);
    setBlocked(b.data ?? []);
    setSettings(s.data ?? null);
    setLoading(false);
  }, []);

  const scan = useCallback(async () => {
    if (!supabase) return;
    setScanning(true);
    const { data, error: err } = await supabase.functions.invoke('fraud-monitor', { body: {} });
    setScanning(false);
    if (err) setError(await functionError(err, 'Die Prüfung konnte nicht ausgeführt werden.'));else
    setScanNote(data?.created ? `${data.created} neue Auffälligkeit(en) gefunden.` : 'Geprüft – keine neuen Auffälligkeiten.');
    load();
  }, [load]);

  useEffect(() => {
    scan();
  }, [scan]);

  async function review(id: string, status: 'reviewed' | 'dismissed' | 'open') {
    if (!supabase || !user) return;
    const { error: err } = await supabase.from('fraud_flags').update({ status, reviewed_by: status === 'open' ? null : user.id, reviewed_at: status === 'open' ? null : new Date().toISOString() }).eq('id', id);
    if (err) return setError(err.message);
    load();
  }

  async function block(email: string, reason: string) {
    if (!supabase || !user) return;
    const clean = email.trim().toLowerCase();
    if (!clean.includes('@')) return setError('Bitte geben Sie eine gültige E-Mail-Adresse an.');
    const { error: err } = await supabase.from('blocked_guest_emails').insert({ email: clean, reason: reason.trim().slice(0, 500) || null, blocked_by: user.id });
    if (err) return setError(err.code === '23505' ? 'Diese E-Mail ist bereits gesperrt.' : err.message);
    setError(null);
    load();
  }

  async function unblock(email: string) {
    if (!supabase || !window.confirm(`Sperre für ${email} aufheben?`)) return;
    const { error: err } = await supabase.from('blocked_guest_emails').delete().eq('email', email);
    if (err) return setError(err.message);
    load();
  }

  if (loading) return <Spinner />;

  const blockedSet = new Set(blocked.map((b) => b.email));
  const visible = filter === 'open' ? flags.filter((f) => f.status === 'open') : flags;
  const name = (id: string | null) => id ? properties.find((p) => p.id === id)?.name ?? '–' : '–';

  return (
    <div data-ev-id="ev_02b2692d52" className="flex flex-col gap-6">
			<ErrorNote message={error} />
			<dl data-ev-id="ev_832cc410b7" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
				{[
        { label: 'Offene Auffälligkeiten', value: flags.filter((f) => f.status === 'open').length },
        { label: 'Davon hoch', value: flags.filter((f) => f.status === 'open' && f.severity === 'high').length },
        { label: 'Gesperrte E-Mails', value: blocked.length },
        { label: 'No-Show-Markierungen', value: flags.filter((f) => f.kind === 'no_show' && f.status !== 'dismissed').length }].
        map((s) =>
        <div data-ev-id="ev_ba6a35ceff" key={s.label} className={`${cardCls} p-5`}>
						<dt data-ev-id="ev_f1206966cf" className="text-sm text-muted-foreground">{s.label}</dt>
						<dd data-ev-id="ev_dcad1ba907" className="mt-1 font-heading text-3xl font-bold tabular-nums">{s.value}</dd>
					</div>
        )}
			</dl>

			<section data-ev-id="ev_bd007e4b85" className={`${cardCls} overflow-hidden`}>
				<div data-ev-id="ev_7af76afc93" className="flex flex-col gap-3 border-b border-border p-5 sm:flex-row sm:items-center sm:justify-between">
					<div data-ev-id="ev_107962308f">
						<h2 data-ev-id="ev_f1735eb946" className="flex items-center gap-2 font-heading text-lg font-semibold"><ShieldAlert className="h-5 w-5 text-primary" aria-hidden="true" /> Auffällige Buchungen & Gäste</h2>
						{scanNote && <p data-ev-id="ev_7c338ce4c8" className="mt-1 text-sm text-muted-foreground" role="status">{scanNote}</p>}
					</div>
					<div data-ev-id="ev_2f85f7d129" className="flex gap-2">
						<select data-ev-id="ev_338f984c4d" value={filter} onChange={(e) => setFilter(e.target.value as 'open' | 'all')} aria-label="Filter" className={`${inputCls} mt-0 w-36`}>
							<option data-ev-id="ev_463da3e3f2" value="open">Nur offene</option>
							<option data-ev-id="ev_d8cdc43f6d" value="all">Alle</option>
						</select>
						<button data-ev-id="ev_946acb6453" type="button" onClick={scan} disabled={scanning} className={btnSecondary}>
							<RefreshCw className={`h-4 w-4 ${scanning ? 'animate-spin' : ''}`} aria-hidden="true" /> Jetzt prüfen
						</button>
					</div>
				</div>
				{visible.length === 0 ?
        <p data-ev-id="ev_c6db3cfada" className="px-5 py-10 text-center text-muted-foreground">Keine {filter === 'open' ? 'offenen ' : ''}Auffälligkeiten.</p> :

        <ul data-ev-id="ev_c1598b1879" className="divide-y divide-border">
						{visible.map((f) => {
            const sev = SEVERITY[f.severity] ?? SEVERITY.medium;
            const isBlocked = !!f.guest_email && blockedSet.has(f.guest_email);
            return (
              <li data-ev-id="ev_93aa0087cc" key={f.id} className={`flex flex-col gap-3 px-5 py-4 lg:flex-row lg:items-start ${f.status !== 'open' ? 'opacity-60' : ''}`}>
									<div data-ev-id="ev_8a425022b7" className="min-w-0 flex-1">
										<p data-ev-id="ev_6e9fa9c28b" className="flex flex-wrap items-center gap-2 font-semibold">
											{KIND[f.kind] ?? f.kind}
											<Pill {...sev} />
											{f.status === 'reviewed' && <Pill label="Geprüft" className="bg-emerald-50 text-emerald-800 ring-emerald-300" />}
											{f.status === 'dismissed' && <Pill label="Verworfen" className="bg-muted text-muted-foreground ring-border" />}
											{isBlocked && <Pill label="E-Mail gesperrt" className="bg-red-50 text-red-700 ring-red-300" />}
										</p>
										<p data-ev-id="ev_1f8c742aeb" className="mt-1 text-sm text-ink/85">{f.details}</p>
										<p data-ev-id="ev_69d2ba4f39" className="mt-1 flex flex-wrap gap-x-4 text-xs text-muted-foreground">
											{f.guest_email && <span data-ev-id="ev_206d1ed9a7" className="break-all">{f.guest_email}</span>}
											<span data-ev-id="ev_f6a2bfe944">{name(f.property_id)}</span>
											<span data-ev-id="ev_38f700b0ea">zuletzt {dateFmt.format(new Date(f.last_seen_at))}</span>
										</p>
									</div>
									<div data-ev-id="ev_753b36a5fa" className="flex flex-wrap gap-2">
										{f.status === 'open' ?
                  <>
												<button data-ev-id="ev_ffb5430081" type="button" onClick={() => review(f.id, 'reviewed')} className={btnGhost}><Check className="h-4 w-4" aria-hidden="true" /> Geprüft</button>
												<button data-ev-id="ev_452e3a8275" type="button" onClick={() => review(f.id, 'dismissed')} className={btnGhost}><X className="h-4 w-4" aria-hidden="true" /> Verwerfen</button>
											</> :

                  <button data-ev-id="ev_74fcaf99a3" type="button" onClick={() => review(f.id, 'open')} className={btnGhost}>Wieder öffnen</button>
                  }
										{f.guest_email && !isBlocked &&
                  <button data-ev-id="ev_fa9129493a" type="button" onClick={() => window.confirm(`${f.guest_email} sperren? Buchungen, Reservierungen und Nachrichten sind dann nicht mehr möglich.`) && block(f.guest_email!, `${KIND[f.kind] ?? f.kind}: ${f.details ?? ''}`)} className={btnSecondary}>
												<Ban className="h-4 w-4" aria-hidden="true" /> E-Mail sperren
											</button>
                  }
									</div>
								</li>);

          })}
					</ul>
        }
			</section>

			<div data-ev-id="ev_46c4e0df13" className="grid gap-6 lg:grid-cols-2">
				<BlocklistCard blocked={blocked} onBlock={block} onUnblock={unblock} />
				<div data-ev-id="ev_73a670d3be" className="flex flex-col gap-6">
					{settings && <ThresholdsCard settings={settings} onSaved={(s) => setSettings(s)} />}
					<section data-ev-id="ev_e070117da6" className={`${cardCls} flex flex-col gap-3 p-6`}>
						<h2 data-ev-id="ev_778dea6b01" className="flex items-center gap-2 font-heading text-lg font-semibold"><Bot className="h-5 w-5 text-primary" aria-hidden="true" /> Aktiver Schutz vor Bots & Massen-Anfragen</h2>
						<ul data-ev-id="ev_580b22967a" className="flex list-disc flex-col gap-1.5 pl-5 text-sm text-ink/85">
							<li data-ev-id="ev_1c248a3c76">Buchen, Reservieren und Nachrichten nur mit bestätigtem Gastkonto</li>
							<li data-ev-id="ev_f3d66e5cb7">Buchungen: max. 5 pro Stunde und 15 pro Tag je Gast</li>
							<li data-ev-id="ev_ecb0f5b809">Tischreservierungen: max. 4 pro Stunde und 10 pro Tag je Gast</li>
							<li data-ev-id="ev_2e115d1f38">Nachrichten: max. 20 pro Stunde und 60 pro Tag je Gast</li>
							<li data-ev-id="ev_64826f9b05">Unsichtbares Bot-Fangfeld und Mindest-Ausfüllzeit im Reservierungsformular</li>
							<li data-ev-id="ev_e464ad48ab">Gesperrte E-Mails werden direkt in der Datenbank abgewiesen</li>
						</ul>
					</section>
				</div>
			</div>
		</div>);

}

function BlocklistCard({ blocked, onBlock, onUnblock }: {blocked: Blocked[];onBlock: (email: string, reason: string) => Promise<void>;onUnblock: (email: string) => void;}) {
  const [email, setEmail] = useState('');
  const [reason, setReason] = useState('');
  async function submit(e: FormEvent) {
    e.preventDefault();
    await onBlock(email, reason);
    setEmail('');
    setReason('');
  }
  return (
    <section data-ev-id="ev_2e65be631f" className={`${cardCls} flex flex-col gap-4 p-6`}>
			<h2 data-ev-id="ev_c293054219" className="flex items-center gap-2 font-heading text-lg font-semibold"><Ban className="h-5 w-5 text-primary" aria-hidden="true" /> Gesperrte Gast-E-Mails</h2>
			<p data-ev-id="ev_ac9ea3fd21" className="text-sm text-muted-foreground">Gesperrte Adressen können bei keinem Betrieb der Plattform mehr buchen, reservieren oder Nachrichten senden.</p>
			<form data-ev-id="ev_9b9d88a404" onSubmit={submit} className="flex flex-col gap-3">
				<label data-ev-id="ev_a76a0da668" className={labelCls}>E-Mail<input data-ev-id="ev_966a8d65a4" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} /></label>
				<label data-ev-id="ev_ece52737f4" className={labelCls}>Grund (intern)<input data-ev-id="ev_ddb56c0da8" maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} className={inputCls} /></label>
				<button data-ev-id="ev_73351e3ba1" type="submit" className={`${btnPrimary} self-start`}><Ban className="h-4 w-4" aria-hidden="true" /> Sperren</button>
			</form>
			{blocked.length > 0 &&
      <ul data-ev-id="ev_4136770166" className="divide-y divide-border border-t border-border">
					{blocked.map((b) =>
        <li data-ev-id="ev_550c97bb0e" key={b.email} className="flex items-start justify-between gap-3 py-3">
							<div data-ev-id="ev_153895ffe7" className="min-w-0">
								<p data-ev-id="ev_b17616c776" className="font-medium break-all">{b.email}</p>
								{b.reason && <p data-ev-id="ev_f7169ef5ba" className="text-xs text-muted-foreground">{b.reason}</p>}
								<p data-ev-id="ev_baf0121593" className="text-xs text-muted-foreground">seit {new Date(b.created_at).toLocaleDateString('de-DE')}</p>
							</div>
							<button data-ev-id="ev_d161f120fd" type="button" onClick={() => onUnblock(b.email)} className={btnGhost} aria-label={`Sperre für ${b.email} aufheben`}>
								<Trash2 className="h-4 w-4" aria-hidden="true" />
							</button>
						</li>
        )}
				</ul>
      }
		</section>);

}

function ThresholdsCard({ settings, onSaved }: {settings: Tables<'fraud_settings'>;onSaved: (s: Tables<'fraud_settings'>) => void;}) {
  const [f, setF] = useState({ high_amount: String(settings.high_amount), failed_payments: String(settings.failed_payments), repeat_bookings: String(settings.repeat_bookings), no_shows: String(settings.no_shows) });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const set = (k: keyof typeof f, v: string) => {setF((x) => ({ ...x, [k]: v }));setSaved(false);};

  async function save() {
    if (!supabase) return;
    const payload = { high_amount: Number(f.high_amount.replace(',', '.')), failed_payments: Math.floor(Number(f.failed_payments)), repeat_bookings: Math.floor(Number(f.repeat_bookings)), no_shows: Math.floor(Number(f.no_shows)) };
    if (!(payload.high_amount > 0) || !(payload.failed_payments >= 1) || !(payload.repeat_bookings >= 2) || !(payload.no_shows >= 1)) return setError('Bitte prüfen Sie die Werte.');
    setBusy(true);
    const { data, error: err } = await supabase.from('fraud_settings').update(payload).eq('id', true).select().single();
    setBusy(false);
    if (err) return setError(err.message);
    setError(null);
    if (data) onSaved(data);
    setSaved(true);
  }

  return (
    <section data-ev-id="ev_c9b9bf205b" className={`${cardCls} flex flex-col gap-4 p-6`}>
			<h2 data-ev-id="ev_e7e7ae5091" className="font-heading text-lg font-semibold">Schwellenwerte für Markierungen</h2>
			<div data-ev-id="ev_736f640cda" className="grid gap-4 sm:grid-cols-2">
				<label data-ev-id="ev_7eef702d33" className={labelCls}>Hoher Betrag ab (€)<input data-ev-id="ev_29f44daf33" inputMode="decimal" value={f.high_amount} onChange={(e) => set('high_amount', e.target.value)} className={inputCls} /></label>
				<label data-ev-id="ev_1fbc9d45fa" className={labelCls}>Fehlgeschlagene Zahlungen (7 Tage)<input data-ev-id="ev_22dd233993" inputMode="numeric" value={f.failed_payments} onChange={(e) => set('failed_payments', e.target.value)} className={inputCls} /></label>
				<label data-ev-id="ev_2c4154f19a" className={labelCls}>Anfragen gleicher E-Mail (24 Std.)<input data-ev-id="ev_6b4b9f1342" inputMode="numeric" value={f.repeat_bookings} onChange={(e) => set('repeat_bookings', e.target.value)} className={inputCls} /></label>
				<label data-ev-id="ev_d524940231" className={labelCls}>No-Shows bis zur Markierung<input data-ev-id="ev_de32a7ad2e" inputMode="numeric" value={f.no_shows} onChange={(e) => set('no_shows', e.target.value)} className={inputCls} /></label>
			</div>
			<ErrorNote message={error} />
			<div data-ev-id="ev_bf6d556c72" className="flex items-center gap-3">
				<button data-ev-id="ev_516d32615b" type="button" onClick={save} disabled={busy} className={btnSecondary}>{busy ? 'Wird gespeichert …' : 'Speichern'}</button>
				{saved && <span data-ev-id="ev_8ece6e3599" className="text-sm font-medium text-emerald-700" role="status">Gespeichert</span>}
			</div>
		</section>);

}