import { useState, type FormEvent } from 'react';
import { Send } from 'lucide-react';

const CONTACT_EMAIL = 'kontakt@auraweb-solution.de';

const inputCls =
'mt-1.5 w-full rounded-md border border-white/15 bg-white/5 px-4 py-3 text-white placeholder:text-white/40 focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/40';

export function ContactSection() {
  const [form, setForm] = useState({ name: '', property: '', email: '', type: 'Hotel', message: '' });

  function update(key: keyof typeof form, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    const subject = `Demo-Anfrage: ${form.property || form.name}`;
    const body = `Name: ${form.name}\nUnterkunft: ${form.property}\nArt: ${form.type}\nE-Mail: ${form.email}\n\n${form.message}`;
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }

  return (
    <section data-ev-id="ev_cca2ba3588" id="kontakt" className="scroll-mt-16 border-t border-border bg-muted py-24 text-white lg:py-32">
			<div data-ev-id="ev_0b6360a358" className="mx-auto grid max-w-7xl gap-14 px-5 lg:grid-cols-12 lg:px-8">
				<div data-ev-id="ev_1e9a79d313" className="flex flex-col gap-5 lg:col-span-5">
					<p data-ev-id="ev_4e470b06eb" className="flex items-center gap-2 text-sm font-semibold text-accent">
						<span data-ev-id="ev_c1b7f438f3" className="h-px w-6 bg-current" aria-hidden="true" />
						Demo anfragen
					</p>
					<h2 data-ev-id="ev_b40a1da5f8" className="font-heading text-3xl font-bold leading-tight tracking-tight text-balance sm:text-4xl lg:text-5xl">
						Bereit für mehr Direktbuchungen?
					</h2>
					<p data-ev-id="ev_bc46cefb4b" className="text-lg leading-relaxed text-white/70 text-pretty">
						Erzählen Sie uns von Ihrer Unterkunft. Wir zeigen Ihnen in einer persönlichen Demo, wie Ihre eigene Buchungsplattform
						aussehen kann – unverbindlich und kostenlos.
					</p>
					<p data-ev-id="ev_ee2777dfd1" className="text-white/70">
						Oder direkt per E-Mail:{' '}
						<a data-ev-id="ev_e2e40f957b" href={`mailto:${CONTACT_EMAIL}`} className="font-semibold text-white underline decoration-accent underline-offset-4">
							{CONTACT_EMAIL}
						</a>
					</p>
				</div>

				<form data-ev-id="ev_ddb5eee880" onSubmit={submit} className="grid gap-5 rounded-xl border border-white/10 bg-white/[0.04] p-6 sm:grid-cols-2 sm:p-8 lg:col-span-7">
					<label data-ev-id="ev_a84b410f94" className="text-sm font-medium text-white/85">
						Ihr Name
						<input data-ev-id="ev_2a4b31762a" required autoComplete="name" value={form.name} onChange={(e) => update('name', e.target.value)} className={inputCls} />
					</label>
					<label data-ev-id="ev_4b8fdf1d2f" className="text-sm font-medium text-white/85">
						Name der Unterkunft
						<input data-ev-id="ev_e1a83e4f5b"
            required
            autoComplete="organization"
            value={form.property}
            onChange={(e) => update('property', e.target.value)}
            className={inputCls} />
            
					</label>
					<label data-ev-id="ev_e856857507" className="text-sm font-medium text-white/85">
						E-Mail-Adresse
						<input data-ev-id="ev_cc33860d56"
            required
            type="email"
            autoComplete="email"
            value={form.email}
            onChange={(e) => update('email', e.target.value)}
            className={inputCls} />
            
					</label>
					<label data-ev-id="ev_5ab1905189" className="text-sm font-medium text-white/85">
						Art der Unterkunft
						<select data-ev-id="ev_cc45428006" value={form.type} onChange={(e) => update('type', e.target.value)} className={`${inputCls} [&>option]:text-ink`}>
							<option data-ev-id="ev_4b7d983a49">Hotel</option>
							<option data-ev-id="ev_fafa071d84">Pension / Gasthof</option>
							<option data-ev-id="ev_c096852a35">Ferienwohnung(en)</option>
							<option data-ev-id="ev_ece56f78f1">Privater Gastgeber</option>
						</select>
					</label>
					<label data-ev-id="ev_f877a8f3a0" className="text-sm font-medium text-white/85 sm:col-span-2">
						Ihre Nachricht
						<textarea data-ev-id="ev_ca44284922"
            rows={4}
            value={form.message}
            onChange={(e) => update('message', e.target.value)}
            placeholder="z. B. Anzahl Zimmer, gewünschte Zahlungsarten, bestehende Systeme …"
            className={`${inputCls} resize-y`} />
            
					</label>
					<div data-ev-id="ev_c70263ea43" className="flex flex-col gap-3 sm:col-span-2 sm:flex-row sm:items-center sm:justify-between">
						<p data-ev-id="ev_ba26d499f4" className="text-xs text-white/50">Mit dem Absenden öffnet sich Ihr E-Mail-Programm mit der vorbereiteten Anfrage.</p>
						<button data-ev-id="ev_9221cb3f9b"
            type="submit"
            className="inline-flex min-h-11 items-center justify-center gap-2 btn-aura rounded-2xl px-6 py-3 font-semibold">
              
							Demo anfragen <Send className="h-4 w-4" aria-hidden="true" />
						</button>
					</div>
				</form>
			</div>
		</section>);

}