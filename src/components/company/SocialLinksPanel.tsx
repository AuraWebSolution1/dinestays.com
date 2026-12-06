import { useState, type FormEvent } from 'react';
import { Share2 } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/helpers';
import { SaveBar } from '@/components/company/SaveBar';
import { cardCls, inputCls, labelCls } from '@/lib/ui';
import { SOCIAL_PLATFORMS, isSafeUrl, parseSocial, type SocialLinks } from '@/lib/social';
import { usePropertySave } from '@/hooks/use-property-save';

type Property = Tables<'properties'>;

export function SocialLinksPanel({ property, onSaved }: {property: Property;onSaved: (p: Property) => void;}) {
  const { save, busy, error, setError, saved, setSaved } = usePropertySave(property, onSaved);
  const [links, setLinks] = useState<SocialLinks>(() => parseSocial(property.social_links));

  function set(key: keyof SocialLinks, v: string) {
    setLinks((l) => ({ ...l, [key]: v }));
    setSaved(false);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    const clean: Record<string, string> = {};
    for (const { key, label } of SOCIAL_PLATFORMS) {
      const v = links[key]?.trim();
      if (!v) continue;
      if (!isSafeUrl(v)) return setError(`${label}: Bitte eine vollständige Adresse mit https:// eingeben.`);
      clean[key] = v;
    }
    await save({ social_links: clean });
  }

  return (
    <form data-ev-id="ev_9202a4360a" onSubmit={submit} className="flex max-w-3xl flex-col gap-6">
			<section data-ev-id="ev_932ae816ac" className={`${cardCls} flex flex-col gap-5 p-6`}>
				<div data-ev-id="ev_8e0b3d1a95">
					<h2 data-ev-id="ev_323c2999b8" className="flex items-center gap-2 font-heading text-lg font-semibold">
						<Share2 className="h-5 w-5 text-primary" aria-hidden="true" /> Social Media
					</h2>
					<p data-ev-id="ev_33cc22b83b" className="mt-1 text-sm text-muted-foreground">Ausgefüllte Profile erscheinen als Symbole im Footer Ihrer Hotelseite. Leere Felder werden ausgeblendet.</p>
				</div>
				<div data-ev-id="ev_e59158df76" className="grid gap-4 sm:grid-cols-2">
					{SOCIAL_PLATFORMS.map((s) =>
          <label data-ev-id="ev_4fd38da814" key={s.key} className={labelCls}>
							<span data-ev-id="ev_8b77b62ad6" className="flex items-center gap-2">
								<s.icon className="h-4 w-4 text-primary" aria-hidden="true" /> {s.label}
							</span>
							<input data-ev-id="ev_b633155d49" type="url" inputMode="url" value={links[s.key] ?? ''} onChange={(e) => set(s.key, e.target.value)} placeholder={s.placeholder} className={inputCls} />
						</label>
          )}
				</div>
			</section>
			<SaveBar busy={busy} saved={saved} error={error} />
		</form>);

}