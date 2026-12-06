import { useState, type FormEvent } from 'react';
import { BadgeCheck, Clock, Mail } from 'lucide-react';
import { DnsRecordTable } from '@/components/company/DnsRecordTable';
import { emailDomain, isValidEmail, mailDnsRecords } from '@/lib/domains';
import type { Tables } from '@/integrations/supabase/helpers';
import { Toggle } from '@/components/ui-bits';
import { ColorField, SaveBar } from '@/components/company/SaveBar';
import { cardCls, inputCls, labelCls } from '@/lib/ui';
import { mediaUrl } from '@/lib/media';
import { usePropertySave } from '@/hooks/use-property-save';

type Property = Tables<'properties'>;
const HEX = /^#[0-9a-fA-F]{6}$/;

export function EmailBrandingPanel({ property, onSaved }: {property: Property;onSaved: (p: Property) => void;}) {
  const { save, busy, error, setError, saved, setSaved } = usePropertySave(property, onSaved);
  const [form, setForm] = useState({
    email_notifications_enabled: property.email_notifications_enabled,
    email_sender_name: property.email_sender_name ?? '',
    email_reply_to: property.email_reply_to ?? '',
    sender_email: property.sender_email ?? '',
    email_footer: property.email_footer ?? '',
    brand_color: property.brand_color,
    accent_color: property.accent_color
  });

  function set<K extends keyof typeof form>(k: K, v: (typeof form)[K]) {
    setForm((f) => ({ ...f, [k]: v }));
    setSaved(false);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!HEX.test(form.brand_color) || !HEX.test(form.accent_color)) return setError('Bitte geben Sie gültige Farben im Format #RRGGBB an.');
    const senderEmail = form.sender_email.trim().toLowerCase();
    if (senderEmail && !isValidEmail(senderEmail)) return setError('Bitte geben Sie eine gültige Absenderadresse an.');
    await save({
      sender_email: senderEmail || null,
      email_notifications_enabled: form.email_notifications_enabled,
      email_sender_name: form.email_sender_name.trim() || null,
      email_reply_to: form.email_reply_to.trim() || null,
      email_footer: form.email_footer.trim() || null,
      brand_color: form.brand_color,
      accent_color: form.accent_color
    });
  }

  const primary = HEX.test(form.brand_color) ? form.brand_color : '#0e3b43';
  const accent = HEX.test(form.accent_color) ? form.accent_color : '#e86a4f';
  const logo = mediaUrl(property.logo_path);
  const senderName = form.email_sender_name || property.name;
  const savedDomain = property.sender_email ? emailDomain(property.sender_email) : '';
  const sender = property.sender_email && property.sender_verified ? `${senderName} <${property.sender_email}>` : `${senderName} (über DineStays)`;

  return (
    <form data-ev-id="ev_8cc8248bbb" onSubmit={submit} className="grid gap-6 lg:grid-cols-[1fr_26rem]">
			<div data-ev-id="ev_0129101290" className="flex flex-col gap-6">
				<section data-ev-id="ev_91c1be9757" className={`${cardCls} flex flex-col gap-5 p-6`}>
					<div data-ev-id="ev_9d6ba86920">
						<h2 data-ev-id="ev_5b551bd62b" className="flex items-center gap-2 font-heading text-lg font-semibold">
							<Mail className="h-5 w-5 text-primary" aria-hidden="true" /> Automatische E-Mails
						</h2>
						<p data-ev-id="ev_199a7f499a" className="mt-1 text-sm text-muted-foreground">
							Buchungsbestätigungen, Stornierungen, Rechnungen und Nachrichten werden über den sicheren DineStays-Mailserver in Ihrem Design versendet.
						</p>
					</div>
					<Toggle
            checked={form.email_notifications_enabled}
            onChange={(v) => set('email_notifications_enabled', v)}
            label="E-Mail-Benachrichtigungen aktiv"
            description="Gäste und Sie erhalten bei jeder Buchung und Nachricht eine E-Mail." />
          
					<div data-ev-id="ev_d490d806b3" className="grid gap-4 sm:grid-cols-2">
						<label data-ev-id="ev_c9caa4d02b" className={labelCls}>
							Absendername
							<input data-ev-id="ev_566486406c" value={form.email_sender_name} onChange={(e) => set('email_sender_name', e.target.value)} placeholder={property.name} maxLength={80} className={inputCls} />
						</label>
						<label data-ev-id="ev_5df2e5e7ef" className={labelCls}>
							Antwort-Adresse
							<input data-ev-id="ev_965268689d" type="email" value={form.email_reply_to} onChange={(e) => set('email_reply_to', e.target.value)} placeholder={property.email ?? 'rezeption@ihr-hotel.de'} className={inputCls} />
						</label>
						<ColorField label="Kopfzeilen-Farbe" value={form.brand_color} onChange={(v) => set('brand_color', v)} />
						<ColorField label="Button-Farbe" value={form.accent_color} onChange={(v) => set('accent_color', v)} />
						<label data-ev-id="ev_9dbdf36b63" className={`${labelCls} sm:col-span-2`}>
							Fußzeile (z. B. Anschrift, Steuernummer)
							<textarea data-ev-id="ev_4b73333e59" rows={3} value={form.email_footer} onChange={(e) => set('email_footer', e.target.value)} maxLength={500} className={`${inputCls} resize-y`} />
						</label>
					</div>
					<p data-ev-id="ev_4dd098d8a1" className="text-xs text-muted-foreground">Hinweis: Die Farben sind dieselben wie unter „Design“ und gelten auch für Ihre Hotelseite.</p>
				</section>
				<section data-ev-id="ev_92ede42b0f" className={`${cardCls} flex flex-col gap-4 p-6`}>
					<div data-ev-id="ev_9ff6487654">
						<h2 data-ev-id="ev_ec70711ac2" className="font-heading text-lg font-semibold">Absender mit eigener Domain</h2>
						<p data-ev-id="ev_a042a16dad" className="mt-1 text-sm text-muted-foreground">
							E-Mails können im Namen Ihrer Domain (z. B. buchung@ihr-hotel.de) verschickt werden. Dafür tragen Sie die unten angezeigten DNS-Einträge bei Ihrem Domain-Anbieter ein. Nach Prüfung schaltet DineStays die Adresse frei. Bis dahin werden E-Mails über die DineStays-Adresse versendet – Antworten gehen trotzdem an Ihre Antwort-Adresse.
						</p>
					</div>
					<label data-ev-id="ev_2e5da7e9d4" className={labelCls}>
						Absenderadresse
						<input data-ev-id="ev_b761208e13" type="email" value={form.sender_email} onChange={(e) => set('sender_email', e.target.value)} placeholder="buchung@ihr-hotel.de" className={inputCls} />
					</label>
					{property.sender_email && (
          property.sender_verified ?
          <p data-ev-id="ev_2388877100" className="flex items-center gap-2 rounded-md border border-primary/30 bg-primary/5 px-4 py-3 text-sm font-medium text-primary">
								<BadgeCheck className="h-5 w-5 shrink-0" aria-hidden="true" /> Freigeschaltet – E-Mails werden von {property.sender_email} versendet.
							</p> :

          <>
								<p data-ev-id="ev_d7e6149d2f" className="flex items-center gap-2 rounded-md border border-amber-300 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900">
									<Clock className="h-5 w-5 shrink-0" aria-hidden="true" /> Wartet auf Prüfung durch DineStays
								</p>
								<p data-ev-id="ev_50229b4ab9" className="text-sm font-medium">Diese Einträge bei Ihrem Domain-Anbieter für <strong data-ev-id="ev_d7b1e1b744">{savedDomain}</strong> anlegen:</p>
								<DnsRecordTable records={mailDnsRecords(savedDomain)} />
							</>)

          }
					<p data-ev-id="ev_5f7c001bad" className="text-xs text-muted-foreground">Wenn Sie die Adresse ändern, muss sie erneut freigeschaltet werden.</p>
				</section>
				<SaveBar busy={busy} saved={saved} error={error} />
			</div>

			<aside data-ev-id="ev_a1b81fb3e0" aria-label="E-Mail-Vorschau" className="lg:sticky lg:top-6 lg:self-start">
				<p data-ev-id="ev_6ce23e086f" className="mb-2 text-sm font-medium text-muted-foreground">Vorschau</p>
				<div data-ev-id="ev_518ef3c595" className="overflow-hidden rounded-xl border border-border bg-white shadow-sm">
					<div data-ev-id="ev_0d22db23fa" className="border-b border-border bg-muted px-4 py-3 text-xs text-muted-foreground">
						<p data-ev-id="ev_5be739ad47">
							<strong data-ev-id="ev_ad6a5c299b" className="text-ink">Von:</strong> {sender}
						</p>
						<p data-ev-id="ev_02c8c4b86f">
							<strong data-ev-id="ev_df9677598d" className="text-ink">Betreff:</strong> Buchungsbestätigung – {property.name}
						</p>
					</div>
					<div data-ev-id="ev_14602a46a6" className="px-5 py-4" style={{ background: primary }}>
						{logo ? <img data-ev-id="ev_7241e1bb35" src={logo} alt="" className="max-h-9 max-w-[10rem] object-contain" /> : <span data-ev-id="ev_5a0b590522" className="font-heading text-lg font-bold text-white">{property.name}</span>}
					</div>
					<div data-ev-id="ev_25e640c3a4" className="flex flex-col gap-3 p-5 text-sm">
						<p data-ev-id="ev_6957d75211" className="font-heading text-lg font-bold">Ihre Buchung ist bestätigt</p>
						<p data-ev-id="ev_2c643268ed" className="text-ink/80">Hallo Anna Beispiel, wir freuen uns auf Ihren Besuch.</p>
						<dl data-ev-id="ev_cdff1558ca" className="grid grid-cols-2 gap-y-1.5 border-t border-border pt-3">
							<dt data-ev-id="ev_e30b81c615" className="text-muted-foreground">Zeitraum</dt>
							<dd data-ev-id="ev_384feeb1db" className="font-semibold">12.03. – 15.03.</dd>
							<dt data-ev-id="ev_5365d70781" className="text-muted-foreground">Zimmer</dt>
							<dd data-ev-id="ev_e8ceba34aa" className="font-semibold">Doppelzimmer</dd>
						</dl>
						<span data-ev-id="ev_953f297ddb" className="mt-1 w-fit rounded-md px-4 py-2 font-semibold text-white" style={{ background: accent }}>
							Buchung ansehen
						</span>
					</div>
					<div data-ev-id="ev_449e5b4468" className="bg-muted px-5 py-3 text-xs whitespace-pre-line text-muted-foreground">
						{form.email_footer || property.name}
						{'\n'}Plattform entwickelt von AuraWeb Solution
					</div>
				</div>
			</aside>
		</form>);

}