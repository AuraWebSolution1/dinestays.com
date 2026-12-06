import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Download, FileText, Trash2, Upload } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/helpers';
import { supabase } from '@/integrations/supabase/client';
import { notify } from '@/lib/notify';
import { ErrorNote, Spinner } from '@/components/ui-bits';
import { btnGhost, btnPrimary, cardCls, inputCls, labelCls } from '@/lib/ui';
import { formatDate, formatDateTime, formatEuro } from '@/lib/format';
import { openInvoice } from '@/lib/invoices';

type Property = Tables<'properties'>;
type Invoice = Tables<'invoices'>;
type BookingLite = Pick<Tables<'bookings'>, 'id' | 'guest_name' | 'guest_email' | 'check_in' | 'check_out' | 'total_price'>;

const MAX_SIZE = 10 * 1024 * 1024;
const ACCEPT = 'application/pdf,image/png,image/jpeg';

export function InvoicesPanel({ property }: {property: Property;}) {
  const [bookings, setBookings] = useState<BookingLite[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [bookingId, setBookingId] = useState('');
  const [amount, setAmount] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [fileKey, setFileKey] = useState(0);

  const load = useCallback(async () => {
    if (!supabase) return;
    const [b, i] = await Promise.all([
    supabase.
    from('bookings').
    select('id, guest_name, guest_email, check_in, check_out, total_price').
    eq('property_id', property.id).
    order('check_in', { ascending: false }),
    supabase.from('invoices').select('*').eq('property_id', property.id).order('created_at', { ascending: false })]
    );
    if (b.error || i.error) setError((b.error ?? i.error)?.message ?? null);
    setBookings(b.data ?? []);
    setInvoices(i.data ?? []);
    setLoading(false);
  }, [property.id]);

  useEffect(() => {
    load();
  }, [load]);

  const bookingMap = useMemo(() => new Map(bookings.map((b) => [b.id, b])), [bookings]);

  async function upload(e: FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    setError(null);
    if (!bookingId) return setError('Bitte wählen Sie eine Buchung aus.');
    if (!file) return setError('Bitte wählen Sie eine Datei aus.');
    if (file.size > MAX_SIZE) return setError('Die Datei ist größer als 10 MB.');
    if (!ACCEPT.split(',').includes(file.type)) return setError('Erlaubt sind PDF, PNG oder JPG.');

    setBusy(true);
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const path = `${property.id}/${bookingId}/${Date.now()}-${safeName}`;
    const { error: upErr } = await supabase.storage.from('invoices').upload(path, file, { contentType: file.type });
    if (upErr) {
      setBusy(false);
      return setError(upErr.message);
    }
    const { data, error: insErr } = await supabase.
    from('invoices').
    insert({
      booking_id: bookingId,
      property_id: property.id,
      file_path: path,
      file_name: file.name,
      amount: amount ? Number(amount.replace(',', '.')) : null
    }).
    select().
    single();
    setBusy(false);
    if (insErr) {
      await supabase.storage.from('invoices').remove([path]);
      return setError(insErr.message);
    }
    if (data) {
      setInvoices((list) => [data, ...list]);
      notify('invoice_uploaded', data.id);
    }
    setFile(null);
    setAmount('');
    setFileKey((k) => k + 1);
  }

  async function remove(inv: Invoice) {
    if (!supabase) return;
    if (!window.confirm(`Rechnung „${inv.file_name}“ löschen? Der Gast kann sie danach nicht mehr abrufen.`)) return;
    const { error: delErr } = await supabase.from('invoices').delete().eq('id', inv.id).eq('property_id', property.id);
    if (delErr) return setError(delErr.message);
    await supabase.storage.from('invoices').remove([inv.file_path]);
    setInvoices((list) => list.filter((x) => x.id !== inv.id));
  }

  if (loading) {
    return (
      <div data-ev-id="ev_f2a4462a60" className="flex justify-center p-10">
				<Spinner />
			</div>);

  }

  return (
    <div data-ev-id="ev_f64bcc6f43" className="grid gap-6 lg:grid-cols-[22rem_1fr] lg:items-start">
			<form data-ev-id="ev_e23db38b18" onSubmit={upload} className={`${cardCls} flex flex-col gap-4 p-6`}>
				<h2 data-ev-id="ev_62e234a862" className="flex items-center gap-2 font-heading text-lg font-semibold">
					<Upload className="h-5 w-5 text-primary" aria-hidden="true" /> Rechnung hochladen
				</h2>
				{bookings.length === 0 ?
        <p data-ev-id="ev_732d202e23" className="text-sm text-muted-foreground">Legen Sie zuerst eine Buchung an, um eine Rechnung zuzuordnen.</p> :

        <>
						<label data-ev-id="ev_68f4d76530" className={labelCls}>
							Buchung / Gast
							<select data-ev-id="ev_7479c047d1"
            value={bookingId}
            onChange={(e) => {
              setBookingId(e.target.value);
              const b = bookingMap.get(e.target.value);
              if (b?.total_price && !amount) setAmount(String(b.total_price));
            }}
            className={inputCls}>
              
								<option data-ev-id="ev_9d9cd321b4" value="">Bitte wählen …</option>
								{bookings.map((b) =>
              <option data-ev-id="ev_292b085204" key={b.id} value={b.id}>
										{b.guest_name} · {formatDate(b.check_in)}–{formatDate(b.check_out)}
									</option>
              )}
							</select>
						</label>
						<label data-ev-id="ev_3718b05382" className={labelCls}>
							Rechnungsbetrag (€, optional)
							<input data-ev-id="ev_678139d383" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} className={inputCls} />
						</label>
						<label data-ev-id="ev_61a00f60c6" className={labelCls}>
							Datei (PDF, PNG, JPG – max. 10 MB)
							<input data-ev-id="ev_1e91dbcd2a"
            key={fileKey}
            type="file"
            accept={ACCEPT}
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className="mt-1.5 block w-full text-sm text-muted-foreground file:mr-3 file:rounded-md file:border-0 file:bg-secondary file:px-3 file:py-2 file:text-sm file:font-semibold file:text-primary hover:file:bg-secondary/70" />
            
						</label>
						<ErrorNote message={error} />
						<button data-ev-id="ev_9a69f43989" type="submit" disabled={busy} className={btnPrimary}>
							{busy ? 'Wird hochgeladen …' : 'Hochladen & für Gast freigeben'}
						</button>
					</>
        }
			</form>

			<div data-ev-id="ev_abb6ac0ce6" className={`${cardCls} overflow-hidden`}>
				<div data-ev-id="ev_b96373c80f" className="border-b border-border px-6 py-4">
					<h2 data-ev-id="ev_facbe8e271" className="font-heading text-lg font-semibold">Hochgeladene Rechnungen</h2>
				</div>
				{invoices.length === 0 ?
        <p data-ev-id="ev_3f001c51ed" className="p-10 text-center text-muted-foreground">Noch keine Rechnungen hochgeladen.</p> :

        <ul data-ev-id="ev_4f0028fdbc" className="divide-y divide-border">
						{invoices.map((inv) => {
            const b = bookingMap.get(inv.booking_id);
            return (
              <li data-ev-id="ev_23e5b23996" key={inv.id} className="flex flex-wrap items-center gap-4 px-6 py-4">
									<span data-ev-id="ev_5ae8d9e101" className="grid h-10 w-10 shrink-0 place-items-center rounded-md bg-secondary text-primary">
										<FileText className="h-5 w-5" aria-hidden="true" />
									</span>
									<div data-ev-id="ev_736b5b9370" className="min-w-0 flex-1">
										<p data-ev-id="ev_8c05d053f3" className="truncate font-medium">{inv.file_name}</p>
										<p data-ev-id="ev_8615e956aa" className="text-sm text-muted-foreground">
											{b ? `${b.guest_name} · ${formatDate(b.check_in)}–${formatDate(b.check_out)}` : 'Buchung'} · {formatDateTime(inv.created_at)}
										</p>
									</div>
									<span data-ev-id="ev_793fa0e0ba" className="font-heading font-bold">{formatEuro(inv.amount)}</span>
									<div data-ev-id="ev_c52daa0e72" className="flex gap-1">
										<button data-ev-id="ev_4d88451728"
                  type="button"
                  className={btnGhost}
                  onClick={async () => setError(await openInvoice(inv.file_path))}
                  aria-label={`${inv.file_name} öffnen`}>
                    
											<Download className="h-4 w-4" aria-hidden="true" />
										</button>
										<button data-ev-id="ev_bfe4b15252" type="button" className={`${btnGhost} text-red-700`} onClick={() => remove(inv)} aria-label={`${inv.file_name} löschen`}>
											<Trash2 className="h-4 w-4" aria-hidden="true" />
										</button>
									</div>
								</li>);

          })}
					</ul>
        }
			</div>
		</div>);

}