import { Building2, User } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/helpers';
import { useAuth } from '@/contexts/AuthContext';
import { GuestGate } from '@/components/hotel/GuestGate';
import { inputCls, labelCls } from '@/lib/ui';
import type { PAYMENT_METHODS } from '@/lib/hotel';
import type { CheckoutDraft } from '@/lib/booking';
import { useHotelI18n } from '@/contexts/HotelI18nContext';

interface Props {
  property: Tables<'properties'>;
  draft: CheckoutDraft;
  onChange: (p: Partial<CheckoutDraft>) => void;
  methods: typeof PAYMENT_METHODS;
}

export function StepGuest({ property, draft, onChange, methods }: Props) {
  const { user } = useAuth();
  const { t } = useHotelI18n();
  return (
    <div data-ev-id="ev_e39115a241" className="flex flex-col gap-5">
			<div data-ev-id="ev_394baddc61">
				<h2 data-ev-id="ev_c10871bcdc" className="font-heading text-xl font-semibold">{t('Ihre Daten')}</h2>
				<p data-ev-id="ev_d72f4585e6" className="mt-1 text-sm text-muted-foreground">{t('Damit der Gastgeber Ihre Buchung zuordnen und bestätigen kann.')}</p>
			</div>
			<GuestGate action={t('die Buchung abzuschließen. Ihre Auswahl bleibt gespeichert')}>
				<div data-ev-id="ev_0e615c40cb" className="flex flex-col gap-4">
					<p data-ev-id="ev_5e5d1f62b3" className="rounded-md bg-muted px-4 py-3 text-sm">
						{t('Angemeldet als')} <strong data-ev-id="ev_4fc4a1850e" className="break-all">{user?.email}</strong>. {t('Bestätigung, QR-Code und PIN gehen an diese Adresse.')}
					</p>
					<fieldset data-ev-id="ev_9f49f90d5d" className="flex flex-col gap-2">
						<legend data-ev-id="ev_d64752f8c2" className="mb-1.5 text-sm font-medium text-ink">{t('Buchung als')}</legend>
						<div data-ev-id="ev_57bafb768a" className="grid grid-cols-2 gap-2">
							{([
              { id: 'private', label: t('Privatkunde'), icon: User },
              { id: 'business', label: t('Firmenkunde'), icon: Building2 }] as
              const).map((o) =>
              <label data-ev-id="ev_61e0fb618f" key={o.id} className={`flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-md border px-3 text-sm font-medium transition ${draft.customerType === o.id ? 'border-accent bg-accent/5 text-ink' : 'border-border text-muted-foreground hover:bg-muted'}`}>
									<input data-ev-id="ev_47392ef75d" type="radio" name="customerType" checked={draft.customerType === o.id} onChange={() => onChange({ customerType: o.id })} className="sr-only" />
									<o.icon className={`h-4 w-4 ${draft.customerType === o.id ? 'text-accent' : ''}`} aria-hidden="true" />
									{o.label}
								</label>
              )}
						</div>
					</fieldset>
					{draft.customerType === 'business' &&
          <div data-ev-id="ev_638beb1537" className="grid gap-4 sm:grid-cols-2">
							<label data-ev-id="ev_61ae134ca5" className={labelCls}>
								{t('Firmenname')}
								<input data-ev-id="ev_9cf7642815" required autoComplete="organization" maxLength={200} value={draft.company} onChange={(e) => onChange({ company: e.target.value })} className={inputCls} />
							</label>
							<label data-ev-id="ev_dee22f7912" className={labelCls}>
								{t('USt-IdNr.')} <span data-ev-id="ev_4c538d6c1a" className="font-normal text-muted-foreground">{t('(optional)')}</span>
								<input data-ev-id="ev_b168cc8e79" maxLength={40} value={draft.vatId} onChange={(e) => onChange({ vatId: e.target.value })} className={inputCls} placeholder="DE123456789" />
							</label>
						</div>
          }
					<div data-ev-id="ev_f08ad246f5" className="grid gap-4 sm:grid-cols-2">
						<label data-ev-id="ev_c7ae6b01eb" className={labelCls}>
							{draft.customerType === 'business' ? t('Ansprechpartner (Vor- und Nachname)') : t('Vor- und Nachname')}
							<input data-ev-id="ev_40518bb5fc" required autoComplete="name" value={draft.name} onChange={(e) => onChange({ name: e.target.value })} className={inputCls} />
						</label>
						<label data-ev-id="ev_58af48f206" className={labelCls}>
							{t('Telefon')} {!property.booking_require_phone && <span data-ev-id="ev_a83346c3f5" className="font-normal text-muted-foreground">{t('(optional)')}</span>}
							<input data-ev-id="ev_a10d88d644"
              type="tel"
              required={property.booking_require_phone}
              autoComplete="tel"
              value={draft.phone}
              onChange={(e) => onChange({ phone: e.target.value })}
              className={inputCls} />
              
						</label>
					</div>
					<fieldset data-ev-id="ev_ae9f340c99" className="flex flex-col gap-3">
						<legend data-ev-id="ev_cf05899264" className="mb-1 text-sm font-medium text-ink">{t('Rechnungsadresse')}</legend>
						<label data-ev-id="ev_5995e9b606" className={labelCls}>
							{t('Straße und Hausnummer')}
							<input data-ev-id="ev_e2fd143692" required autoComplete="street-address" maxLength={200} value={draft.street} onChange={(e) => onChange({ street: e.target.value })} className={inputCls} />
						</label>
						<div data-ev-id="ev_5a02c2b65a" className="grid gap-4 sm:grid-cols-[8rem_1fr_1fr]">
							<label data-ev-id="ev_2fa8f82c8f" className={labelCls}>
								{t('PLZ')}
								<input data-ev-id="ev_1ebfdbc35e" required autoComplete="postal-code" maxLength={20} value={draft.zip} onChange={(e) => onChange({ zip: e.target.value })} className={inputCls} />
							</label>
							<label data-ev-id="ev_718cd674a9" className={labelCls}>
								{t('Ort')}
								<input data-ev-id="ev_025cff2af8" required autoComplete="address-level2" maxLength={120} value={draft.city} onChange={(e) => onChange({ city: e.target.value })} className={inputCls} />
							</label>
							<label data-ev-id="ev_c69e994229" className={labelCls}>
								{t('Land')}
								<input data-ev-id="ev_5c5059d89b" autoComplete="country-name" maxLength={80} value={draft.country} onChange={(e) => onChange({ country: e.target.value })} className={inputCls} />
							</label>
						</div>
					</fieldset>
					{methods.length > 0 &&
          <fieldset data-ev-id="ev_a1fc2288a7" className="flex flex-col gap-2">
							<legend data-ev-id="ev_c7cd6d7b80" className="mb-1.5 text-sm font-medium text-ink">{t('Zahlungsart')}</legend>
							<div data-ev-id="ev_0f63bddf55" className="grid gap-2 sm:grid-cols-2">
								{methods.map((m) =>
              <label data-ev-id="ev_78fd0e87a6"
              key={m.id}
              className={`flex cursor-pointer items-start gap-3 rounded-md border p-3 text-sm transition ${
              draft.payment === m.id ? 'border-accent bg-accent/5' : 'border-border hover:bg-muted'}`
              }>
                
										<input data-ev-id="ev_9ae820899d" type="radio" name="payment" checked={draft.payment === m.id} onChange={() => onChange({ payment: m.id })} className="sr-only" />
										<m.icon className={`mt-0.5 h-4 w-4 shrink-0 ${draft.payment === m.id ? 'text-accent' : 'text-muted-foreground'}`} aria-hidden="true" />
										<span data-ev-id="ev_9d84f56d2a">
											<span data-ev-id="ev_9e5f783954" className="font-medium">{t(m.label)}</span>
											<span data-ev-id="ev_d9a3e49b38" className="block text-xs text-muted-foreground">{t(m.description)}</span>
										</span>
									</label>
              )}
							</div>
						</fieldset>
          }
					<label data-ev-id="ev_4559d9b13c" className={labelCls}>
						{t('Wünsche an den Gastgeber')} <span data-ev-id="ev_e77f32f1eb" className="font-normal text-muted-foreground">{t('(optional)')}</span>
						<textarea data-ev-id="ev_3c0917ad9a"
            rows={3}
            value={draft.notes}
            onChange={(e) => onChange({ notes: e.target.value })}
            placeholder={t('z. B. späte Anreise, Babybett, Allergien')}
            className={`${inputCls} resize-y`} />
            
					</label>
				</div>
			</GuestGate>
		</div>);

}