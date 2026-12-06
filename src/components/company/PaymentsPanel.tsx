import { useState, type FormEvent } from 'react';
import { CreditCard } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/helpers';
import { SaveBar } from '@/components/company/SaveBar';
import { cardCls, inputCls, labelCls } from '@/lib/ui';
import { PAYMENT_METHODS } from '@/lib/hotel';
import { usePropertySave } from '@/hooks/use-property-save';
import { OnlinePayments } from '@/components/company/OnlinePayments';

type Property = Tables<'properties'>;

export function PaymentsPanel({ property, onSaved }: {property: Property;onSaved: (p: Property) => void;}) {
  const { save, busy, error, setError, saved, setSaved } = usePropertySave(property, onSaved);
  const [methods, setMethods] = useState<string[]>(property.payment_methods ?? []);
  const [deposit, setDeposit] = useState(String(property.deposit_percent ?? 0));

  function toggle(id: string) {
    setMethods((m) => m.includes(id) ? m.filter((x) => x !== id) : [...m, id]);
    setSaved(false);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (methods.length === 0) return setError('Bitte aktivieren Sie mindestens eine Zahlungsart.');
    const d = Math.round(Number(deposit));
    if (!Number.isFinite(d) || d < 0 || d > 100) return setError('Die Anzahlung muss zwischen 0 und 100 % liegen.');
    await save({ payment_methods: PAYMENT_METHODS.map((m) => m.id).filter((id) => methods.includes(id)), deposit_percent: d });
  }

  return (
    <form data-ev-id="ev_859c6849ec" onSubmit={submit} className="flex flex-col gap-6">
      <OnlinePayments
        property={property}
        onChanged={(providers) => {
          if (providers.join(',') !== (property.online_providers ?? []).join(',')) onSaved({ ...property, online_providers: providers });
        }} />
      
			<section data-ev-id="ev_c93c45f4d9" className={`${cardCls} flex flex-col gap-5 p-6`}>
				<div data-ev-id="ev_8eeff96469">
					<h2 data-ev-id="ev_199d1cb072" className="flex items-center gap-2 font-heading text-lg font-semibold">
						<CreditCard className="h-5 w-5 text-primary" aria-hidden="true" /> Weitere Zahlungsarten
					</h2>
					<p data-ev-id="ev_d9f66633b2" className="mt-1 text-sm text-muted-foreground">Nur aktivierte Zahlungsarten werden Gästen in der Buchungsmaske angeboten.</p>
				</div>
				<fieldset data-ev-id="ev_6663427b0f" className="grid gap-3 sm:grid-cols-2">
					<legend data-ev-id="ev_9b3d79de2b" className="sr-only">Zahlungsarten aktivieren</legend>
					{PAYMENT_METHODS.map((m) => {
            const on = methods.includes(m.id);
            return (
              <label data-ev-id="ev_0b15fccee0"
              key={m.id}
              className={`flex cursor-pointer items-center gap-4 rounded-lg border p-4 transition ${on ? 'border-primary bg-secondary/60' : 'border-border hover:bg-muted'}`}>
                
								<span data-ev-id="ev_9360cf3cc1" className={`grid h-10 w-10 shrink-0 place-items-center rounded-md ${on ? 'bg-primary text-white' : 'bg-muted text-muted-foreground'}`}>
									<m.icon className="h-5 w-5" aria-hidden="true" />
								</span>
								<span data-ev-id="ev_2077c2fe19" className="flex-1">
									<span data-ev-id="ev_329dc36a8a" className="block font-medium">{m.label}</span>
									<span data-ev-id="ev_8a84625abe" className="block text-sm text-muted-foreground">{m.description}</span>
								</span>
								<input data-ev-id="ev_7bdb0c3d34" type="checkbox" checked={on} onChange={() => toggle(m.id)} className="h-5 w-5 accent-[var(--color-primary)]" />
							</label>);

          })}
				</fieldset>
				<label data-ev-id="ev_33e34b33a0" className={`${labelCls} max-w-xs`}>
					Anzahlung bei Buchung (%)
					<input data-ev-id="ev_1807589249"
          type="number"
          min={0}
          max={100}
          value={deposit}
          onChange={(e) => {
            setDeposit(e.target.value);
            setSaved(false);
          }}
          className={inputCls} />
          
					<span data-ev-id="ev_422b7ec173" className="mt-1 block text-xs font-normal text-muted-foreground">0 = keine Anzahlung. Wird Gästen in der Preisübersicht angezeigt.</span>
				</label>
				<p data-ev-id="ev_c8ab39d948" className="rounded-md bg-muted px-4 py-3 text-sm text-muted-foreground">
					Diese Zahlungsarten werden ohne Online-Zahlung angeboten (Abrechnung direkt zwischen Ihnen und dem Gast). Sie erscheinen zusammen mit den aktiven Online-Anbietern unter „Wir akzeptieren“ auf Ihrer Hotelseite.
				</p>
			</section>
			<SaveBar busy={busy} saved={saved} error={error} />
		</form>);

}