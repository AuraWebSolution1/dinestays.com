import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { CheckCircle2 } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/helpers';
import { supabase } from '@/integrations/supabase/client';
import { notify } from '@/lib/notify';
import { useAuth } from '@/contexts/AuthContext';
import { GuestGate } from '@/components/hotel/GuestGate';
import { ErrorNote } from '@/components/ui-bits';
import { btnPrimary, cardCls, inputCls, labelCls } from '@/lib/ui';
import { useHotelI18n } from '@/contexts/HotelI18nContext';

export function HotelContactForm({ property }: {property: Tables<'properties'>;}) {
  const { t } = useHotelI18n();
  return (
    <section data-ev-id="ev_bababc7f71" className={`${cardCls} p-6`} aria-labelledby="contact-title">
			<h2 data-ev-id="ev_5897b8eccc" id="contact-title" className="font-heading text-xl font-semibold">
				{t('Kontakt zum Gastgeber')}
			</h2>
			<p data-ev-id="ev_097ff639ac" className="mt-1 text-sm text-muted-foreground">{t('Die Antwort erhalten Sie in Ihrem Gastbereich unter „Nachrichten“.')}</p>
			<div data-ev-id="ev_3d9266699a" className="mt-5">
				<GuestGate action={t('eine Nachricht zu senden')}>
					<ContactFields property={property} />
				</GuestGate>
			</div>
		</section>);

}

function ContactFields({ property }: {property: Tables<'properties'>;}) {
  const { user } = useAuth();
  const { t } = useHotelI18n();
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!supabase || !user) return;
    setError(null);
    setBusy(true);
    const { data, error: err } = await supabase.from('messages').insert({
      property_id: property.id,
      guest_id: user.id,
      sender_id: user.id,
      sender_role: 'guest',
      guest_name: user.user_metadata?.full_name as string | undefined ?? null,
      guest_email: user.email ?? null,
      subject: subject.trim() || null,
      body: body.trim()
    }).select('id').single();
    setBusy(false);
    if (err) return setError(err.message);
    if (data) notify('message', data.id);
    setSent(true);
  }

  if (sent) {
    return (
      <div data-ev-id="ev_ccc6e1f278" className="flex flex-col gap-2 rounded-lg bg-emerald-50 p-5 text-emerald-900" role="status">
				<CheckCircle2 className="h-6 w-6" aria-hidden="true" />
				<p data-ev-id="ev_13080edb03">{t('Ihre Nachricht wurde an {name} gesendet.', { name: property.name })}</p>
				<Link data-ev-id="ev_e6aa805fa5" to="/gast" className="font-semibold underline">
					{t('Zu meinen Nachrichten')}
				</Link>
			</div>);

  }

  return (
    <form data-ev-id="ev_b88b3f9196" onSubmit={submit} className="flex flex-col gap-4">
			<label data-ev-id="ev_6c1d2d5c7b" className={labelCls}>
				{t('Betreff (optional)')}
				<input data-ev-id="ev_8694b5a888" value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={150} className={inputCls} />
			</label>
			<label data-ev-id="ev_3b2825ddd0" className={labelCls}>
				{t('Nachricht')}
				<textarea data-ev-id="ev_e35cc9e50b" required rows={4} maxLength={5000} value={body} onChange={(e) => setBody(e.target.value)} className={`${inputCls} resize-y`} />
			</label>
			<ErrorNote message={error} />
			<button data-ev-id="ev_b43f6d230f" type="submit" disabled={busy || !body.trim()} className={`${btnPrimary} self-start`}>
				{busy ? t('Wird gesendet …') : t('Nachricht senden')}
			</button>
		</form>);

}