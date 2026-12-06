import { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Languages, Loader2, RotateCcw, Save, Wand2 } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/helpers';
import { supabase } from '@/integrations/supabase/client';
import { ErrorNote } from '@/components/ui-bits';
import { btnPrimary, btnSecondary, cardCls, inputCls } from '@/lib/ui';
import { usePropertySave } from '@/hooks/use-property-save';
import { LANGUAGES, TARGET_LANGS, sourceHash, type TargetLang } from '@/lib/i18n';
import { PROPERTY_TEXT_FIELDS, type PropertyTextField } from '@/lib/hotel-i18n';
import type { ContentEntity } from '@/contexts/HotelI18nContext';

type Property = Tables<'properties'>;
type Translation = Pick<Tables<'content_translations'>, 'entity' | 'entity_id' | 'field' | 'lang' | 'text' | 'source_hash' | 'manual'>;

interface Segment {
  key: string;
  group: string;
  label: string;
  entity: ContentEntity;
  id: string;
  field: string;
  text: string;
  hash: string;
}

const FIELD_LABELS: Record<PropertyTextField, string> = {
  tagline: 'Slogan',
  description: 'Begrüßungstext',
  about_text: 'Über uns',
  arrival_text: 'Anreise',
  house_rules: 'Hausregeln',
  booking_headline: 'Überschrift Buchungsformular',
  booking_info_text: 'Hinweis unter dem Buchungsformular',
  booking_cta_label: 'Text des Buchungsbuttons',
  directions_info: 'Anfahrt',
  parking_info: 'Parken',
  transfer_info: 'Transfer',
  public_transport_info: 'ÖPNV',
  wifi_info: 'WLAN',
  seo_title: 'SEO-Titel',
  seo_description: 'SEO-Beschreibung',
  legal_imprint: 'Impressum',
  legal_privacy: 'Datenschutz',
  legal_terms: 'AGB',
  legal_travel_policy: 'Reiserichtlinien',
  legal_withdrawal: 'Widerrufsbelehrung'
};

const keyOf = (entity: string, id: string, field: string) => `${entity}:${id}:${field}`;

/** Lets the hotel choose visitor languages, run the automatic translation and correct every text. */
export function LanguagesPanel({ property, onSaved }: {property: Property;onSaved: (p: Property) => void;}) {
  const { save, busy: savingLangs, error: langError } = usePropertySave(property, onSaved);
  const [segments, setSegments] = useState<Segment[]>([]);
  const [translations, setTranslations] = useState<Map<string, Translation>>(() => new Map());
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [runError, setRunError] = useState<string | null>(null);
  const [runInfo, setRunInfo] = useState<string | null>(null);
  const enabled = TARGET_LANGS.filter((l) => (property.languages ?? []).includes(l));
  const [lang, setLang] = useState<TargetLang>(enabled[0] ?? 'en');
  const activeLang = enabled.includes(lang) ? lang : enabled[0];

  const load = useCallback(async () => {
    if (!supabase) return;
    const db = supabase;
    setLoading(true);
    const [rooms, plans, offers, places, images, tr, excursions] = await Promise.all([
    db.from('rooms').select('id,name,description').eq('property_id', property.id).order('sort_order'),
    db.from('rate_plans').select('id,name,description').eq('property_id', property.id),
    db.from('offers').select('id,name,description').eq('property_id', property.id).order('sort_order'),
    db.from('property_places').select('id,name,description').eq('property_id', property.id).order('sort_order'),
    db.from('property_images').select('id,title,subtitle').eq('property_id', property.id).eq('kind', 'hero').order('sort_order'),
    db.from('content_translations').select('entity,entity_id,field,lang,text,source_hash,manual').eq('property_id', property.id),
    db.from('property_excursions').select('id,title,description').eq('property_id', property.id).order('sort_order')]
    );
    const raw: Omit<Segment, 'hash' | 'key'>[] = [];
    const push = (group: string, label: string, entity: ContentEntity, id: string, field: string, value: string | null | undefined) => {
      const text = (value ?? '').trim();
      if (text) raw.push({ group, label, entity, id, field, text });
    };
    for (const f of PROPERTY_TEXT_FIELDS) push('Hotelseite & Rechtstexte', FIELD_LABELS[f], 'property', property.id, f, property[f]);
    for (const r of rooms.data ?? []) {
      push('Zimmer', `${r.name} – Name`, 'room', r.id, 'name', r.name);
      push('Zimmer', `${r.name} – Beschreibung`, 'room', r.id, 'description', r.description);
    }
    for (const p of plans.data ?? []) {
      push('Preispläne', `${p.name} – Name`, 'rate_plan', p.id, 'name', p.name);
      push('Preispläne', `${p.name} – Beschreibung`, 'rate_plan', p.id, 'description', p.description);
    }
    for (const o of offers.data ?? []) {
      push('Angebote', `${o.name} – Name`, 'offer', o.id, 'name', o.name);
      push('Angebote', `${o.name} – Beschreibung`, 'offer', o.id, 'description', o.description);
    }
    for (const p of places.data ?? []) push('Orte in der Umgebung', p.name, 'place', p.id, 'description', p.description);
    for (const x of excursions.data ?? []) {
      push('Ausflugsziele', `${x.title} – Name`, 'excursion', x.id, 'title', x.title);
      push('Ausflugsziele', `${x.title} – Beschreibung`, 'excursion', x.id, 'description', x.description);
    }
    (images.data ?? []).forEach((i, n) => {
      push('Slider', `Bild ${n + 1} – Titel`, 'image', i.id, 'title', i.title);
      push('Slider', `Bild ${n + 1} – Untertitel`, 'image', i.id, 'subtitle', i.subtitle);
    });
    const withHash = await Promise.all(raw.map(async (s) => ({ ...s, key: keyOf(s.entity, s.id, s.field), hash: await sourceHash(s.text) })));
    setSegments(withHash);
    setTranslations(new Map((tr.data ?? []).map((t) => [`${keyOf(t.entity, t.entity_id, t.field)}:${t.lang}`, t])));
    setLoading(false);
  }, [property]);

  useEffect(() => {
    load();
  }, [load]);

  async function toggleLang(l: TargetLang) {
    const next = enabled.includes(l) ? enabled.filter((x) => x !== l) : [...enabled, l];
    await save({ languages: TARGET_LANGS.filter((x) => next.includes(x)) });
    if (!enabled.includes(l)) setLang(l);
  }

  async function runAuto() {
    if (!supabase) return;
    setRunning(true);
    setRunError(null);
    setRunInfo(null);
    const { data, error } = await supabase.functions.invoke('translate-content', { body: { property_id: property.id } });
    setRunning(false);
    if (error) {
      let msg = 'Die automatische Übersetzung ist fehlgeschlagen. Bitte später erneut versuchen.';
      try {
        const body = await (error as {context?: Response;}).context?.json();
        if (body?.error) msg = body.error;
      } catch {

        /* keep default message */}
      return setRunError(msg);
    }
    const result = (data?.result ?? {}) as Record<string, {translated: number;skipped: number;}>;
    const total = Object.values(result).reduce((s, r) => s + r.translated, 0);
    setRunInfo(total ? `${total} Texte wurden neu übersetzt. Von Ihnen bearbeitete Texte bleiben unverändert.` : 'Alle Texte sind bereits aktuell übersetzt.');
    load();
  }

  const groups = useMemo(() => {
    const map = new Map<string, Segment[]>();
    for (const s of segments) map.set(s.group, [...(map.get(s.group) ?? []), s]);
    return [...map.entries()];
  }, [segments]);

  const stats = useMemo(() => {
    if (!activeLang) return null;
    let done = 0;
    let outdated = 0;
    for (const s of segments) {
      const t = translations.get(`${s.key}:${activeLang}`);
      if (!t) continue;
      if (t.source_hash === s.hash) done++;else
      outdated++;
    }
    return { done, outdated, missing: segments.length - done - outdated };
  }, [segments, translations, activeLang]);

  return (
    <div data-ev-id="ev_1a07b86daa" className="flex flex-col gap-6">
			<section data-ev-id="ev_6cd4320d3c" className={`${cardCls} flex flex-col gap-5 p-6`}>
				<div data-ev-id="ev_70dabc62bb">
					<h2 data-ev-id="ev_8a0cdc168c" className="flex items-center gap-2 font-heading text-lg font-semibold">
						<Languages className="h-5 w-5 text-primary" aria-hidden="true" /> Sprachen Ihrer Hotelseite
					</h2>
					<p data-ev-id="ev_6ff8d461d3" className="mt-1 text-sm text-muted-foreground text-pretty">
						Deutsch ist immer die Ausgangssprache. Aktivierte Sprachen können Besucher über den Sprachumschalter oben rechts auf Ihrer Hotelseite wählen. Buttons, Buchungsmaske und Checkout sind
						bereits fest übersetzt – Ihre eigenen Texte werden automatisch übersetzt und können von Ihnen nachgebessert werden.
					</p>
				</div>
				<div data-ev-id="ev_c9334fb954" className="grid gap-3 sm:grid-cols-4">
					<div data-ev-id="ev_d7e1a38a0e" className="flex min-h-12 items-center gap-3 rounded-lg border border-border bg-muted px-4 text-sm">
						<CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
						<span data-ev-id="ev_f1fdaa36b9">
							<strong data-ev-id="ev_6cbd2af3b0" className="block">Deutsch</strong>
							<span data-ev-id="ev_cce6c45c39" className="text-xs text-muted-foreground">Ausgangssprache</span>
						</span>
					</div>
					{TARGET_LANGS.map((l) =>
          <label data-ev-id="ev_cc9c90ef7f" key={l} className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border px-4 text-sm transition ${enabled.includes(l) ? 'border-primary bg-primary/5' : 'border-border hover:bg-muted'}`}>
							<input data-ev-id="ev_f1a498f539" type="checkbox" checked={enabled.includes(l)} disabled={savingLangs} onChange={() => toggleLang(l)} className="h-4 w-4 accent-[var(--color-primary)]" />
							<span data-ev-id="ev_f54dadfb1d">
								<strong data-ev-id="ev_becd6c4211" className="block">{LANGUAGES[l].german}</strong>
								<span data-ev-id="ev_4dcd4b2cae" className="text-xs text-muted-foreground">{LANGUAGES[l].label}</span>
							</span>
						</label>
          )}
				</div>
				<ErrorNote message={langError} />
				<div data-ev-id="ev_6881f60b39" className="flex flex-col gap-3 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
					<p data-ev-id="ev_37b02d9284" className="text-sm text-muted-foreground text-pretty">
						Nach Änderungen an Ihren deutschen Texten einfach erneut ausführen – nur geänderte Texte werden neu übersetzt.
					</p>
					<button data-ev-id="ev_39c48ff3fe" type="button" onClick={runAuto} disabled={running || enabled.length === 0} className={`${btnPrimary} shrink-0`}>
						{running ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Wand2 className="h-4 w-4" aria-hidden="true" />}
						{running ? 'Wird übersetzt …' : 'Automatisch übersetzen'}
					</button>
				</div>
				<ErrorNote message={runError} />
				{runInfo &&
        <p data-ev-id="ev_69d6816e7f" role="status" className="rounded-md bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
						{runInfo}
					</p>
        }
			</section>

			{activeLang &&
      <section data-ev-id="ev_8d6627004f" className={`${cardCls} flex flex-col gap-5 p-6`}>
					<div data-ev-id="ev_272294a4bc" className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
						<div data-ev-id="ev_6f49dc2ef0">
							<h2 data-ev-id="ev_757b3f748a" className="font-heading text-lg font-semibold">Übersetzungen bearbeiten</h2>
							{stats &&
            <p data-ev-id="ev_69a43cf57f" className="mt-1 text-sm text-muted-foreground">
									{stats.done} aktuell · {stats.outdated} veraltet · {stats.missing} fehlen
								</p>
            }
						</div>
						<div data-ev-id="ev_e1152ca757" className="flex gap-1 rounded-lg bg-muted p-1" role="tablist" aria-label="Sprache bearbeiten">
							{enabled.map((l) =>
            <button data-ev-id="ev_623085042c"
            key={l}
            type="button"
            role="tab"
            aria-selected={l === activeLang}
            onClick={() => setLang(l)}
            className={`min-h-9 rounded-md px-3 text-sm font-semibold transition ${l === activeLang ? 'bg-white text-ink shadow-sm' : 'text-muted-foreground hover:text-ink'}`}>
              
									{LANGUAGES[l].german}
								</button>
            )}
						</div>
					</div>
					{loading ?
        <p data-ev-id="ev_026f7f03f3" className="flex items-center gap-2 text-sm text-muted-foreground">
							<Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Texte werden geladen …
						</p> :
        segments.length === 0 ?
        <p data-ev-id="ev_6d2da66d22" className="text-sm text-muted-foreground">Sie haben noch keine eigenen Texte hinterlegt.</p> :

        groups.map(([group, list]) =>
        <div data-ev-id="ev_7f1a6be529" key={group} className="flex flex-col gap-3">
								<h3 data-ev-id="ev_426171a4c9" className="border-b border-border pb-2 font-semibold">{group}</h3>
								{list.map((s) =>
          <TranslationRow
            key={`${s.key}:${activeLang}`}
            propertyId={property.id}
            segment={s}
            lang={activeLang}
            translation={translations.get(`${s.key}:${activeLang}`) ?? null}
            onSaved={(t) => setTranslations((m) => new Map(m).set(`${s.key}:${activeLang}`, t))} />

          )}
							</div>
        )
        }
				</section>
      }
		</div>);

}

function TranslationRow({
  propertyId,
  segment,
  lang,
  translation,
  onSaved






}: {propertyId: string;segment: Segment;lang: TargetLang;translation: Translation | null;onSaved: (t: Translation) => void;}) {
  const [value, setValue] = useState(translation?.text ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dirty = value.trim() !== (translation?.text ?? '').trim();
  const outdated = !!translation && translation.source_hash !== segment.hash;
  const long = segment.text.length > 120 || segment.text.includes('\n');

  async function store(manual: boolean) {
    if (!supabase) return;
    setBusy(true);
    setError(null);
    const row = {
      property_id: propertyId,
      entity: segment.entity,
      entity_id: segment.id,
      field: segment.field,
      lang,
      text: manual ? value.trim() : translation?.text ?? '',
      // manual edits count as up to date; "reset" clears the hash so the next automatic run replaces it
      source_hash: manual ? segment.hash : '',
      manual
    };
    const { data, error: err } = await supabase.
    from('content_translations').
    upsert(row, { onConflict: 'entity,entity_id,field,lang' }).
    select('entity,entity_id,field,lang,text,source_hash,manual').
    single();
    setBusy(false);
    if (err) return setError('Speichern fehlgeschlagen. Bitte erneut versuchen.');
    if (data) onSaved(data);
  }

  const badge = !translation ?
  { text: 'Fehlt', cls: 'bg-red-50 text-red-700 ring-red-200' } :
  outdated ?
  { text: 'Veraltet – deutscher Text geändert', cls: 'bg-amber-50 text-amber-800 ring-amber-200' } :
  translation.manual ?
  { text: 'Von Ihnen bearbeitet', cls: 'bg-sky-50 text-sky-800 ring-sky-200' } :
  { text: 'Automatisch übersetzt', cls: 'bg-emerald-50 text-emerald-700 ring-emerald-200' };

  return (
    <div data-ev-id="ev_8fa1552d82" className="grid gap-3 rounded-lg border border-border p-4 lg:grid-cols-2">
			<div data-ev-id="ev_7c87ad53e7" className="flex min-w-0 flex-col gap-1.5">
				<div data-ev-id="ev_a2b3de73f5" className="flex flex-wrap items-center justify-between gap-2">
					<span data-ev-id="ev_5a7cf92106" className="text-sm font-medium">{segment.label}</span>
					<span data-ev-id="ev_1ea83ee0d8" className={`rounded-md px-2 py-0.5 text-xs font-semibold ring-1 ${badge.cls}`}>{badge.text}</span>
				</div>
				<p data-ev-id="ev_df30be2c42" className="max-h-40 overflow-y-auto rounded-md bg-muted px-3 py-2 text-sm whitespace-pre-line text-ink/80">{segment.text}</p>
			</div>
			<div data-ev-id="ev_72514f0094" className="flex min-w-0 flex-col gap-2">
				<label data-ev-id="ev_edb1f054cd" className="sr-only" htmlFor={`tr-${segment.key}-${lang}`}>
					{segment.label} – {LANGUAGES[lang].german}
				</label>
				<textarea data-ev-id="ev_bbae3ca4a6"
        id={`tr-${segment.key}-${lang}`}
        rows={long ? 5 : 2}
        maxLength={20000}
        value={value}
        lang={lang}
        placeholder={`Übersetzung auf ${LANGUAGES[lang].german}`}
        onChange={(e) => setValue(e.target.value)}
        className={`${inputCls} resize-y`} />
        
				<div data-ev-id="ev_9aea88d2a0" className="flex flex-wrap items-center justify-end gap-2">
					{error && <span data-ev-id="ev_9751e0afb8" className="mr-auto text-xs text-red-700">{error}</span>}
					{translation?.manual && !dirty &&
          <button data-ev-id="ev_26d8373e41" type="button" onClick={() => store(false)} disabled={busy} className={`${btnSecondary} !min-h-9 text-xs`} title="Beim nächsten automatischen Durchlauf neu übersetzen">
							<RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> Wieder automatisch
						</button>
          }
					{(dirty || outdated) &&
          <button data-ev-id="ev_94d6638296" type="button" onClick={() => store(true)} disabled={busy || !value.trim()} className={`${btnPrimary} !min-h-9 text-xs`}>
							{busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : <Save className="h-3.5 w-3.5" aria-hidden="true" />}
							{dirty ? 'Speichern' : 'Als aktuell bestätigen'}
						</button>
          }
				</div>
			</div>
		</div>);

}