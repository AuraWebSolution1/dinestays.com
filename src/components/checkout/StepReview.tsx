import { Fragment, useState } from 'react';
import { Pencil } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/helpers';
import { legalDocsFor, legalText, type LegalDoc } from '@/lib/legal';
import { LegalDialog } from '@/components/hotel/LegalDialog';
import { formatDate, formatEuro } from '@/lib/format';
import { partyLabel } from '@/lib/party';
import { PAYMENT_METHODS } from '@/lib/hotel';
import type { CheckoutDraft, Quote } from '@/lib/booking';
import { useHotelI18n } from '@/contexts/HotelI18nContext';
import { nightsLabel } from '@/lib/hotel-i18n';

interface Section {
  title: string;
  step: number;
  rows: [string, string][];
}

interface Props {
  property: Tables<'properties'>;
  draft: CheckoutDraft;
  quote: Quote;
  accepted: boolean;
  onAccept: (v: boolean) => void;
  onEdit: (stepId: string) => void;
  email: string;
}


export function StepReview({ property, draft, quote, accepted, onAccept, onEdit, email }: Props) {
  const { t, lang } = useHotelI18n();
  const [openDoc, setOpenDoc] = useState<LegalDoc | null>(null);
  const docs = legalDocsFor(property);
  const paymentLabel = PAYMENT_METHODS.find((m) => m.id === draft.payment)?.label;
  const payment = paymentLabel ? t(paymentLabel) : undefined;

  const sections: (Section & {id: string;})[] = [
  {
    id: 'zeitraum',
    title: t('Zeitraum & Gäste'),
    step: 0,
    rows: [
    [t('Zeitraum'), `${formatDate(draft.stay.checkIn)} – ${formatDate(draft.stay.checkOut)} (${nightsLabel(quote.nights, t)})`],
    [t('Gäste'), partyLabel(quote.adults, quote.children, t)]]

  },
  ...(quote.room ?
  [{ id: 'zimmer', title: t('Zimmer'), step: 1, rows: [[t('Zimmer'), quote.room.name], ...(quote.plan ? [[t('Preisplan'), quote.plan.name]] : [])] as [string, string][] }] :
  []),
  {
    id: 'extras',
    title: t('Verpflegung & Extras'),
    step: 2,
    rows: [
    [t('Verpflegung'), quote.meal ? `${t(quote.meal.label)} (${formatEuro(quote.mealSum)})` : t('Ohne Verpflegung')],
    ...(quote.extras.length ? [[t('Extras'), quote.extras.map((x) => x.name).join(', ')] as [string, string]] : [])]

  },
  {
    id: 'gast',
    title: t('Ihre Daten'),
    step: 3,
    rows: [
    [t('Name'), draft.name],
    [t('E-Mail'), email],
    ...(draft.phone ? [[t('Telefon'), draft.phone] as [string, string]] : []),
    ...(payment ? [[t('Zahlungsart'), payment] as [string, string]] : []),
    ...(draft.notes ? [[t('Wünsche'), draft.notes] as [string, string]] : [])]

  }];


  return (
    <div data-ev-id="ev_f987dee55b" className="flex flex-col gap-6">
			<div data-ev-id="ev_93fa88d36e">
				<h2 data-ev-id="ev_5938fae24c" className="font-heading text-xl font-semibold">{t('Übersicht prüfen')}</h2>
				<p data-ev-id="ev_0a7e742fa3" className="mt-1 text-sm text-muted-foreground">{t('Bitte kontrollieren Sie Ihre Angaben, bevor Sie die Buchung absenden.')}</p>
			</div>
			<div data-ev-id="ev_4c9b9c97ca" className="flex flex-col divide-y divide-border rounded-lg border border-border">
				{sections.map((s) =>
        <section data-ev-id="ev_cdb168eb7a" key={s.id} className="flex flex-col gap-2 p-4">
						<div data-ev-id="ev_e4751bb81a" className="flex items-center justify-between gap-3">
							<h3 data-ev-id="ev_de311946df" className="font-semibold">{s.title}</h3>
							<button data-ev-id="ev_9e7bbda7af" type="button" onClick={() => onEdit(s.id)} className="inline-flex min-h-9 items-center gap-1.5 rounded-md px-2 text-sm font-medium text-primary hover:bg-muted">
								<Pencil className="h-3.5 w-3.5" aria-hidden="true" /> {t('Ändern')}
							</button>
						</div>
						<dl data-ev-id="ev_57c543ab50" className="grid gap-x-6 gap-y-1.5 text-sm sm:grid-cols-[9rem_1fr]">
							{s.rows.map(([k, v]) =>
            <Fragment key={k}>
									<dt data-ev-id="ev_574f1c7ad2" className="text-muted-foreground">{k}</dt>
									<dd data-ev-id="ev_8121e09fb7" className="font-medium break-words whitespace-pre-line">{v}</dd>
								</Fragment>
            )}
						</dl>
					</section>
        )}
			</div>

			{quote.loyaltyDiscount > 0 &&
      <p data-ev-id="ev_668af9ba0a" className="rounded-lg bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-900">
					{t('Stammgast-Rabatt ({n} %)', { n: quote.loyaltyPercent })}: −{formatEuro(quote.loyaltyDiscount)}
				</p>
      }
			<div data-ev-id="ev_d4dca90232" className="flex items-baseline justify-between rounded-lg bg-muted px-4 py-3">
				<span data-ev-id="ev_6d1868e9cb" className="font-semibold">{t('Gesamtpreis')}</span>
				<span data-ev-id="ev_68d7c40499" className="font-heading text-2xl font-bold">{formatEuro(quote.total)}</span>
			</div>

			{docs.length > 0 &&
      <label data-ev-id="ev_2714624dfe" className="flex items-start gap-3 text-sm">
					<input data-ev-id="ev_b2dab77213" type="checkbox" checked={accepted} onChange={(e) => onAccept(e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--color-accent)]" />
					<span data-ev-id="ev_da2b8a6a61">
						{t('Ich akzeptiere die')}{' '}
						{docs.map((d, i) =>
          <Fragment key={d.key}>
								{i > 0 && ` ${t('und')} `}
								<button data-ev-id="ev_4fdd8ab9b0" type="button" onClick={() => setOpenDoc(d)} className="font-semibold text-primary underline">
									{t(d.label)}
								</button>
							</Fragment>
          )}{' '}
						{t('von {name}.', { name: property.name })}
					</span>
				</label>
      }
			<p data-ev-id="ev_b789f651c1" className="text-xs text-muted-foreground text-pretty">
				{t('Ihre Buchung wird als Anfrage an {name} gesendet. Sobald der Gastgeber bestätigt, erhalten Sie eine E-Mail mit QR-Code und PIN für den Check-in.', { name: property.name })}
			</p>
			{openDoc && <LegalDialog title={`${t(openDoc.label)} – ${property.name}`} text={legalText(property, openDoc.key)} translated={lang !== 'de'} onClose={() => setOpenDoc(null)} />}
		</div>);

}