import { useEffect, useState, type FormEvent } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { CalendarDays, CheckCircle2, KeyRound, LogIn, LogOut, Wifi } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { PublicHeader } from '@/components/PublicHeader';
import { ErrorNote, Spinner } from '@/components/ui-bits';
import { btnAccent, btnPrimary, cardCls, inputCls, labelCls } from '@/lib/ui';
import { functionError } from '@/lib/notify';
import { formatDate, formatDateTime } from '@/lib/format';
import { useDocumentTitle } from '@/hooks/use-document-title';

interface StayResult {
  kind?: 'table';
  property: string;
  slug: string;
  guest: string;
  check_in: string;
  check_out: string;
  room_name: string | null;
  party: string;
  check_in_time: string | null;
  check_out_time: string | null;
  checked_in_at: string | null;
  checked_out_at: string | null;
  wifi: string | null;
  can_check_in: boolean;
  can_check_out: boolean;
}
type Ident = {token: string;} | {slug: string;pin: string;email: string;};

export default function CheckIn({ domainSlug }: {domainSlug?: string | null;}) {
  useDocumentTitle('Check-in & Check-out');
  const { token } = useParams();
  const [params] = useSearchParams();
  const slug = params.get('h') ?? domainSlug ?? '';
  const [ident, setIdent] = useState<Ident | null>(token ? { token } : null);
  const [result, setResult] = useState<StayResult | null>(null);
  const [busy, setBusy] = useState(Boolean(token));
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pin, setPin] = useState('');
  const [email, setEmail] = useState('');

  async function call(action: 'lookup' | 'check_in' | 'check_out', id: Ident) {
    if (!supabase) return;
    setBusy(true);
    setError(null);
    const { data, error: err } = await supabase.functions.invoke('checkin', { body: { action, ...id } });
    setBusy(false);
    if (err) return setError(await functionError(err, 'Die Anfrage ist fehlgeschlagen.'));
    setIdent(id);
    setResult(data as StayResult);
    const table = (data as StayResult)?.kind === 'table';
    if (action === 'check_in') setNotice(table ? 'Sie sind eingecheckt. Willkommen und guten Appetit!' : 'Sie sind erfolgreich eingecheckt. Willkommen!');
    if (action === 'check_out') setNotice(table ? 'Sie sind ausgecheckt. Vielen Dank für Ihren Besuch!' : 'Sie sind ausgecheckt. Vielen Dank für Ihren Besuch und gute Heimreise!');
  }

  useEffect(() => {
    if (token) call('lookup', { token });
  }, [token]);

  function submitPin(e: FormEvent) {
    e.preventDefault();
    setNotice(null);
    call('lookup', { slug, pin: pin.trim(), email: email.trim() });
  }

  function reset() {
    setResult(null);
    setIdent(token ? { token } : null);
    setPin('');
    setEmail('');
    setNotice(null);
    setError(null);
  }

  return (
    <div data-ev-id="ev_e6b25057af" className="min-h-screen bg-muted text-ink">
			<PublicHeader />
			<main data-ev-id="ev_9df239a09a" className="mx-auto flex max-w-lg flex-col gap-5 px-5 py-10">
				<div data-ev-id="ev_472828d874">
					<h1 data-ev-id="ev_918624887a" className="font-heading text-3xl font-bold tracking-tight text-balance">Check-in & Check-out</h1>
					<p data-ev-id="ev_243dc3f16c" className="mt-2 text-muted-foreground text-pretty">
						{token ? 'Ihr persönlicher Check-in-Link aus der Buchungsbestätigung.' : 'Geben Sie die 6-stellige PIN aus Ihrer Buchungsbestätigung und Ihre E-Mail-Adresse ein.'}
					</p>
				</div>

				{notice &&
        <p data-ev-id="ev_ddb312637a" role="status" className="flex items-start gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
						<CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /> {notice}
					</p>
        }
				<ErrorNote message={error} />

				{!result && !token &&
        <form data-ev-id="ev_095b10bcce" onSubmit={submitPin} className={`${cardCls} flex flex-col gap-4 p-6`}>
						{!slug && <p data-ev-id="ev_ac7bdcefd8" className="text-sm text-red-700">Dieser Terminal-Link ist unvollständig. Bitte verwenden Sie den Link aus dem Unternehmensbereich.</p>}
						<label data-ev-id="ev_01678b57ba" className={labelCls}>
							Check-in-PIN
							<input data-ev-id="ev_1612b5216b"
            required
            inputMode="numeric"
            pattern="\d{6}"
            maxLength={6}
            autoComplete="one-time-code"
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
            className={`${inputCls} text-center font-heading text-2xl tracking-[0.4em]`} />
            
						</label>
						<label data-ev-id="ev_59330ca05b" className={labelCls}>
							E-Mail-Adresse der Buchung
							<input data-ev-id="ev_d0f1e2d47b" required type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} />
						</label>
						<button data-ev-id="ev_1dfdd614d6" type="submit" disabled={busy || !slug} className={btnPrimary}>
							<KeyRound className="h-4 w-4" aria-hidden="true" /> {busy ? 'Wird geprüft …' : 'Buchung suchen'}
						</button>
					</form>
        }

				{busy && !result && token &&
        <div data-ev-id="ev_c07e980ff1" className="flex justify-center p-10">
						<Spinner />
					</div>
        }

				{result && ident &&
        <section data-ev-id="ev_dc1990f136" className={`${cardCls} flex flex-col gap-5 p-6`}>
						<div data-ev-id="ev_35455daa23">
							<p data-ev-id="ev_5046926d30" className="text-sm text-muted-foreground">{result.property}</p>
							<h2 data-ev-id="ev_4078648dca" className="font-heading text-2xl font-bold">Hallo {result.guest}!</h2>
						</div>
						<dl data-ev-id="ev_2799a73ee0" className="grid gap-3 text-sm sm:grid-cols-2">
							<div data-ev-id="ev_f934711cbf" className="flex gap-2">
								<CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
								<div data-ev-id="ev_68638a460d">
									<dt data-ev-id="ev_0d12ddb7b7" className="text-muted-foreground">{result.kind === 'table' ? 'Tischreservierung' : 'Aufenthalt'}</dt>
									<dd data-ev-id="ev_79293bbab4" className="font-medium">
										{result.kind === 'table' ? `${formatDate(result.check_in)}, ${result.check_in_time} Uhr` : `${formatDate(result.check_in)} – ${formatDate(result.check_out)}`}
									</dd>
								</div>
							</div>
							<div data-ev-id="ev_d4a824dadd">
								<dt data-ev-id="ev_ea873dcca3" className="text-muted-foreground">Gäste{result.room_name ? ' · Zimmer' : ''}</dt>
								<dd data-ev-id="ev_0f4f05c681" className="font-medium">
									{result.party}
									{result.room_name ? ` · ${result.room_name}` : ''}
								</dd>
							</div>
							<div data-ev-id="ev_1aa80288fd">
								<dt data-ev-id="ev_34de670a05" className="text-muted-foreground">Status</dt>
								<dd data-ev-id="ev_db71810065" className="font-medium">
									{result.checked_out_at ?
                `Ausgecheckt am ${formatDateTime(result.checked_out_at)}` :
                result.checked_in_at ?
                `Eingecheckt am ${formatDateTime(result.checked_in_at)}` :
                'Noch nicht eingecheckt'}
								</dd>
							</div>
							<div data-ev-id="ev_0ec49ac970" className={result.kind === 'table' ? 'hidden' : undefined}>
								<dt data-ev-id="ev_067f6bc0de" className="text-muted-foreground">Zeiten</dt>
								<dd data-ev-id="ev_43e6b756ad" className="font-medium">
									Check-in ab {result.check_in_time ?? '15:00'} · Check-out bis {result.check_out_time ?? '11:00'} Uhr
								</dd>
							</div>
						</dl>
						{result.wifi &&
          <p data-ev-id="ev_500014d7f8" className="flex items-start gap-2 rounded-md bg-secondary px-4 py-3 text-sm">
								<Wifi className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" /> {result.wifi}
							</p>
          }
						{result.can_check_in &&
          <button data-ev-id="ev_dcd92cf1bb" type="button" disabled={busy} onClick={() => call('check_in', ident)} className={`${btnAccent} w-full`}>
								<LogIn className="h-4 w-4" aria-hidden="true" /> {busy ? 'Bitte warten …' : 'Jetzt einchecken'}
							</button>
          }
						{result.can_check_out &&
          <button data-ev-id="ev_47dd3cf591" type="button" disabled={busy} onClick={() => call('check_out', ident)} className={`${btnPrimary} w-full`}>
								<LogOut className="h-4 w-4" aria-hidden="true" /> {busy ? 'Bitte warten …' : 'Jetzt auschecken'}
							</button>
          }
						{!result.can_check_in && !result.checked_in_at &&
          <p data-ev-id="ev_97289088fc" className="text-sm text-muted-foreground">{result.kind === 'table' ? `Der Check-in ist am Tag der Reservierung (${formatDate(result.check_in)}) vor Ort möglich.` : `Der Check-in ist ab dem Anreisetag (${formatDate(result.check_in)}) möglich.`}</p>
          }
						<div data-ev-id="ev_f287e3fee2" className="flex flex-wrap gap-4 border-t border-border pt-4 text-sm">
							<Link data-ev-id="ev_882cbf5abf" to={`${result.kind === 'table' ? '/gasthaus' : '/hotel'}/${result.slug}`} className="font-semibold text-primary hover:underline">
								{result.kind === 'table' ? 'Zum Gasthaus' : 'Zur Unterkunftsseite'}
							</Link>
							{!token &&
            <button data-ev-id="ev_428f3cf06a" type="button" onClick={reset} className="font-semibold text-primary hover:underline">
									Nächster Gast
								</button>
            }
						</div>
					</section>
        }
			</main>
		</div>);

}