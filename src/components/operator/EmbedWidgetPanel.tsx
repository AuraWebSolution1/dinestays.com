import { useMemo, useRef, useState, type ReactNode } from 'react';
import { Check, Code2, Copy, ImageUp, Loader2, Monitor, RotateCcw, Smartphone } from 'lucide-react';
import { platformMediaUrl, uploadWidgetBackground } from '@/lib/hero-images';
import { DEFAULT_WIDGET, LIVE_ORIGIN, WIDGET_KINDS, WIDGET_MESSAGE, widgetQuery, type WidgetConfig, type WidgetKind } from '@/lib/embed-widget';

const KIND_LABEL: Record<WidgetKind, string> = { hotel: 'Hotels', apartment: 'Ferienwohnungen', restaurant: 'Gasthäuser', cafe: 'Cafés' };
const card = 'rounded-lg border border-border bg-white p-5';
const label = 'block text-sm font-medium text-ink';
const field = 'mt-1.5 block min-h-11 w-full rounded-md border border-border bg-white px-3 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-accent';

function copy(text: string) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  document.execCommand('copy');
  document.body.removeChild(ta);
}

function ColorField({ id, text, value, onChange }: {id: string;text: string;value: string;onChange: (v: string) => void;}) {
  return (
    <div data-ev-id="ev_45677eaf24">
			<label data-ev-id="ev_614a56dd6f" htmlFor={id} className={label}>{text}</label>
			<div data-ev-id="ev_82519dea8d" className="mt-1.5 flex items-center gap-2">
				<input data-ev-id="ev_57c1a791bb" id={id} type="color" value={value} onChange={(e) => onChange(e.target.value)} className="h-11 w-14 shrink-0 cursor-pointer rounded-md border border-border bg-white p-1" />
				<input data-ev-id="ev_def1c69d8b"
        aria-label={`${text} als HEX-Wert`}
        value={value}
        onChange={(e) => /^#[0-9a-f]{0,6}$/i.test(e.target.value) && onChange(e.target.value)}
        maxLength={7}
        className={`${field} mt-0 font-mono uppercase`} />
        
			</div>
		</div>);

}

function BackgroundUpload({ path, onChange }: {path: string;onChange: (p: string) => void;}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const url = platformMediaUrl(path);

  async function onFile(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    setError(null);
    const res = await uploadWidgetBackground(file);
    setBusy(false);
    if (res.error || !res.path) return setError(res.error ?? 'Hochladen fehlgeschlagen.');
    onChange(res.path);
  }

  return (
    <div data-ev-id="ev_wbg_upload" className="flex flex-col gap-2">
      <span data-ev-id="ev_wbg_label" className={label}>Eigenes Hintergrundbild</span>
      {url ?
      <img data-ev-id="ev_wbg_preview" src={url} alt="Hochgeladenes Hintergrundbild" className="aspect-[16/7] w-full rounded-md border border-border object-cover" /> :

      <p data-ev-id="ev_wbg_empty" className="rounded-md border border-dashed border-border p-4 text-center text-sm text-muted-foreground">
          Noch kein Bild – bis dahin zeigt die Maske das Standardfoto.
        </p>
      }
      <input data-ev-id="ev_wbg_input"
      ref={inputRef}
      type="file"
      accept="image/jpeg,image/png,image/webp"
      className="sr-only"
      tabIndex={-1}
      aria-hidden="true"
      onChange={(e) => {
        onFile(e.target.files?.[0]);
        e.target.value = '';
      }} />
      <button data-ev-id="ev_wbg_btn"
      type="button"
      disabled={busy}
      onClick={() => inputRef.current?.click()}
      className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-border bg-white px-4 text-sm font-semibold text-ink hover:bg-muted disabled:opacity-60">
        {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <ImageUp className="h-4 w-4" aria-hidden="true" />}
        {url ? 'Anderes Bild wählen' : 'Bild hochladen'}
      </button>
      <p data-ev-id="ev_wbg_hint" className="text-xs text-muted-foreground">JPG, PNG oder WebP bis 5 MB, Querformat ab 1600 px Breite. Das Bild wird automatisch abgedunkelt, damit der Text lesbar bleibt. Nach dem Hochladen den Code neu kopieren.</p>
      {error && <p data-ev-id="ev_wbg_error" role="alert" className="text-sm text-red-700">{error}</p>}
    </div>);
}

function Group({ title, children }: {title: string;children: ReactNode;}) {
  return (
    <fieldset data-ev-id="ev_8b9a894d12" className={card}>
			<legend data-ev-id="ev_1e2974d180" className="px-1 font-heading text-base font-bold">{title}</legend>
			<div data-ev-id="ev_4d5d9a2e3f" className="mt-2 flex flex-col gap-4">{children}</div>
		</fieldset>);

}

function CodeBox({ id, title, hint, code }: {id: string;title: string;hint: string;code: string;}) {
  const [done, setDone] = useState(false);
  return (
    <div data-ev-id="ev_e113e868a4" className={card}>
			<div data-ev-id="ev_62752d320e" className="flex flex-wrap items-start justify-between gap-3">
				<div data-ev-id="ev_dbbaf90fc4" className="min-w-0">
					<h3 data-ev-id="ev_656e440891" id={id} className="font-heading text-base font-bold">{title}</h3>
					<p data-ev-id="ev_2420341339" className="mt-1 text-sm text-muted-foreground text-pretty">{hint}</p>
				</div>
				<button data-ev-id="ev_265ce76b96"
        type="button"
        onClick={() => {
          copy(code);
          setDone(true);
          window.setTimeout(() => setDone(false), 2000);
        }}
        className="inline-flex min-h-10 items-center gap-2 rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground hover:opacity-90">
					{done ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
					{done ? 'Kopiert' : 'Code kopieren'}
				</button>
			</div>
			<textarea data-ev-id="ev_1bae345114"
      readOnly
      aria-labelledby={id}
      value={code}
      rows={code.split('\n').length + 1}
      onFocus={(e) => e.currentTarget.select()}
      className="mt-4 block w-full resize-y rounded-md border border-border bg-muted p-3 font-mono text-xs leading-relaxed text-ink" />
      
			<span data-ev-id="ev_5a51c70ddc" aria-live="polite" className="sr-only">{done ? 'Code in die Zwischenablage kopiert' : ''}</span>
		</div>);

}

/** Operator: configure the booking mask and copy iframe / HTML code for external websites. */
export function EmbedWidgetPanel() {
  const [cfg, setCfg] = useState<WidgetConfig>(DEFAULT_WIDGET);
  const [width, setWidth] = useState<'full' | 'fixed'>('full');
  const [maxWidth, setMaxWidth] = useState(1200);
  const [height, setHeight] = useState(560);
  const [device, setDevice] = useState<'desktop' | 'mobile'>('desktop');
  const set = <K extends keyof WidgetConfig,>(k: K, v: WidgetConfig[K]) => setCfg((c) => ({ ...c, [k]: v }));
  const valid = (v: string) => /^#[0-9a-f]{6}$/i.test(v);
  const safe: WidgetConfig = {
    ...cfg,
    accent: valid(cfg.accent) ? cfg.accent : DEFAULT_WIDGET.accent,
    textColor: valid(cfg.textColor) ? cfg.textColor : DEFAULT_WIDGET.textColor,
    tabBg: valid(cfg.tabBg) ? cfg.tabBg : DEFAULT_WIDGET.tabBg,
    bgColor: valid(cfg.bgColor) ? cfg.bgColor : DEFAULT_WIDGET.bgColor
  };

  const origin = LIVE_ORIGIN;
  const query = widgetQuery(safe);
  const src = `${origin}/einbetten?${query}`;
  const title = 'Buchungsmaske – Hotels, Ferienwohnungen und Gasthäuser direkt buchen';
  const widthCss = width === 'full' ? 'width:100%' : `width:100%;max-width:${maxWidth}px`;

  const iframeCode = useMemo(
    () => `<iframe\n  src="${src}"\n  title="${title}"\n  width="100%"\n  height="${height}"\n  style="border:0;${widthCss};display:block"\n  loading="lazy"\n></iframe>`,
    [src, height, widthCss]
  );

  const scriptCode = useMemo(
    () =>
    `<div id="dinestays-buchung"></div>\n<script>\n(function () {\n  var f = document.createElement('iframe');\n  f.src = '${src}';\n  f.title = '${title}';\n  f.loading = 'lazy';\n  f.style.cssText = 'border:0;${widthCss};height:${height}px;display:block';\n  document.getElementById('dinestays-buchung').appendChild(f);\n  window.addEventListener('message', function (e) {\n    if (e.source !== f.contentWindow || !/^https:\\/\\/(www\\.)?dinestays\\.com$/.test(e.origin)) return;\n    if (e.data && e.data.type === '${WIDGET_MESSAGE}') f.style.height = e.data.height + 'px';\n  });\n})();\n</script>`,
    [src, height, widthCss]
  );

  const toggleKind = (k: WidgetKind) => {
    const tabs = cfg.tabs.includes(k) ? cfg.tabs.filter((t) => t !== k) : WIDGET_KINDS.filter((t) => t === k || cfg.tabs.includes(t));
    if (!tabs.length) return;
    setCfg((c) => ({ ...c, tabs, start: tabs.includes(c.start) ? c.start : tabs[0] }));
  };

  return (
    <div data-ev-id="ev_0f888beca9" className="flex flex-col gap-6">
			<div data-ev-id="ev_9d008eb214" className={`${card} flex items-start gap-3`}>
				<Code2 className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
				<div data-ev-id="ev_44c4027717">
					<h2 data-ev-id="ev_0084b63c97" className="font-heading text-lg font-bold">Buchungsmaske einbinden</h2>
					<p data-ev-id="ev_9711a18459" className="mt-1 text-sm text-muted-foreground text-pretty">
						Stellen Sie Umschalter, Farben und Größe ein und kopieren Sie den Code auf eine beliebige Website (z. B. Tourismusverband, Gemeinde, Partnerseiten). Die Suche öffnet
						das Portal mit den eingegebenen Daten. Die Maske setzt keine Cookies und lädt keine externen Dienste.
					</p>
				</div>
			</div>

			<div data-ev-id="ev_2d15621412" className="grid gap-6 xl:grid-cols-[22rem_1fr]">
				<div data-ev-id="ev_00a0a3077e" className="flex flex-col gap-4">
					<Group title="Umschalter">
						<div data-ev-id="ev_5292d484f6" className="flex flex-col gap-2">
							{WIDGET_KINDS.map((k) =>
              <label data-ev-id="ev_a5ec69a730" key={k} className="flex min-h-10 items-center gap-3 text-sm font-medium">
									<input data-ev-id="ev_ad3b9dfdde" type="checkbox" checked={cfg.tabs.includes(k)} disabled={cfg.tabs.length === 1 && cfg.tabs.includes(k)} onChange={() => toggleKind(k)} className="h-5 w-5 accent-[#e86a4f]" />
									{KIND_LABEL[k]}
								</label>
              )}
							<label data-ev-id="ev_665b3a1c5f" className="flex min-h-10 items-center gap-3 text-sm font-medium">
								<input data-ev-id="ev_95ec5a9815" type="checkbox" checked={cfg.map} onChange={(e) => set('map', e.target.checked)} className="h-5 w-5 accent-[#e86a4f]" />
								Karte (Link zur Kartensuche)
							</label>
						</div>
						<label data-ev-id="ev_50faae2962" className={label}>
							Startet mit
							<select data-ev-id="ev_cf089425d1" value={cfg.start} onChange={(e) => set('start', e.target.value as WidgetKind)} className={field}>
								{cfg.tabs.map((k) => <option data-ev-id="ev_be6f9f6cf2" key={k} value={k}>{KIND_LABEL[k]}</option>)}
							</select>
						</label>
					</Group>

					<Group title="Farben">
						<ColorField id="w-accent" text="Akzentfarbe (Button & Hervorhebung)" value={cfg.accent} onChange={(v) => set('accent', v)} />
						<ColorField id="w-text" text="Textfarbe (Überschrift & Umschalter)" value={cfg.textColor} onChange={(v) => set('textColor', v)} />
						<ColorField id="w-tabbg" text="Hintergrund der Umschalter-Leiste" value={cfg.tabBg} onChange={(v) => set('tabBg', v)} />
						<label data-ev-id="ev_12b9aa0d7b" className={label}>
							Deckkraft der Umschalter-Leiste: {cfg.tabOpacity} %
							<input data-ev-id="ev_9507fe6db1" type="range" min={0} max={100} step={5} value={cfg.tabOpacity} onChange={(e) => set('tabOpacity', Number(e.target.value))} className="mt-2 w-full accent-[#e86a4f]" />
						</label>
						<label data-ev-id="ev_1690175926" className={label}>
							Hintergrund
							<select data-ev-id="ev_6a5c4b9bee" value={cfg.background} onChange={(e) => set('background', e.target.value as WidgetConfig['background'])} className={field}>
								<option data-ev-id="ev_a11f9a9ae3" value="image">Foto (wie im Portal)</option>
							<option data-ev-id="ev_wbg_opt_custom" value="custom">Eigenes Bild hochladen</option>
								<option data-ev-id="ev_b678d59b6a" value="color">Eigene Farbe</option>
								<option data-ev-id="ev_0e20b7dda6" value="none">Transparent (Website-Hintergrund)</option>
							</select>
						</label>
						{cfg.background === 'custom' && <BackgroundUpload path={cfg.bgImage} onChange={(p) => set('bgImage', p)} />}
						{cfg.background === 'color' && <ColorField id="w-bg" text="Hintergrundfarbe" value={cfg.bgColor} onChange={(v) => set('bgColor', v)} />}
						{cfg.background === 'none' &&
            <p data-ev-id="ev_17b928ce8c" className="text-xs text-muted-foreground">Tipp: Bei hellem Website-Hintergrund eine dunkle Textfarbe und eine dunkle Umschalter-Leiste wählen.</p>
            }
					</Group>

					<Group title="Größe & Form">
						<div data-ev-id="ev_669c6f8863">
							<span data-ev-id="ev_da59520366" className={label} id="w-size">Schriftgröße</span>
							<div data-ev-id="ev_65235889b3" role="radiogroup" aria-labelledby="w-size" className="mt-1.5 grid grid-cols-3 gap-2">
								{(['s', 'm', 'l'] as const).map((s) =>
                <button data-ev-id="ev_4ed4531572"
                key={s}
                type="button"
                role="radio"
                aria-checked={cfg.size === s}
                onClick={() => set('size', s)}
                className={`min-h-10 rounded-md border text-sm font-semibold ${cfg.size === s ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-white hover:bg-muted'}`}>
										{{ s: 'Klein', m: 'Normal', l: 'Groß' }[s]}
									</button>
                )}
							</div>
						</div>
						<label data-ev-id="ev_8fc7ac02e8" className={label}>
							Eckenradius: {cfg.radius} px
							<input data-ev-id="ev_acc900c38c" type="range" min={0} max={28} value={cfg.radius} onChange={(e) => set('radius', Number(e.target.value))} className="mt-2 w-full accent-[#e86a4f]" />
						</label>
						<label data-ev-id="ev_e635f168aa" className={label}>
							Breite
							<select data-ev-id="ev_70043ec5b4" value={width} onChange={(e) => setWidth(e.target.value as 'full' | 'fixed')} className={field}>
								<option data-ev-id="ev_f7b41898d6" value="full">Volle Breite (100 %)</option>
								<option data-ev-id="ev_d6c53e2372" value="fixed">Maximale Breite in Pixel</option>
							</select>
						</label>
						{width === 'fixed' &&
            <label data-ev-id="ev_992cc266ba" className={label}>
								Maximale Breite (px)
								<input data-ev-id="ev_9c886da5f8" type="number" min={320} max={2400} step={10} value={maxWidth} onChange={(e) => setMaxWidth(Math.max(320, Number(e.target.value) || 320))} className={field} />
							</label>
            }
						<label data-ev-id="ev_b44d200cb5" className={label}>
							Höhe (px) – für den einfachen iFrame-Code
							<input data-ev-id="ev_81a0d986f9" type="number" min={200} max={1600} step={10} value={height} onChange={(e) => setHeight(Math.max(200, Number(e.target.value) || 200))} className={field} />
						</label>
					</Group>

					<Group title="Inhalt & Verhalten">
						<label data-ev-id="ev_1479879625" className="flex min-h-10 items-center gap-3 text-sm font-medium">
							<input data-ev-id="ev_318be7b636" type="checkbox" checked={cfg.heading} onChange={(e) => set('heading', e.target.checked)} className="h-5 w-5 accent-[#e86a4f]" />
							Überschrift und Einleitung anzeigen
						</label>
						<label data-ev-id="ev_71e82b8543" className={label}>
							Sprache
							<select data-ev-id="ev_87e8eac0e1" value={cfg.lang} onChange={(e) => set('lang', e.target.value as WidgetConfig['lang'])} className={field}>
								<option data-ev-id="ev_e25978bf13" value="de">Deutsch</option>
								<option data-ev-id="ev_9acc74c3c2" value="en">Englisch</option>
							</select>
						</label>
						<label data-ev-id="ev_4d34104059" className={label}>
							Suchergebnis öffnen
							<select data-ev-id="ev_6a3c152d54" value={cfg.newTab ? 'new' : 'same'} onChange={(e) => set('newTab', e.target.value === 'new')} className={field}>
								<option data-ev-id="ev_3483b8cf47" value="new">In neuem Tab</option>
								<option data-ev-id="ev_816d4b3ec1" value="same">Im selben Fenster</option>
							</select>
						</label>
						<button data-ev-id="ev_c4672a0e46"
            type="button"
            onClick={() => {
              setCfg(DEFAULT_WIDGET);
              setWidth('full');
              setHeight(560);
            }}
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-md border border-border px-4 text-sm font-medium hover:bg-muted">
							<RotateCcw className="h-4 w-4" aria-hidden="true" /> Auf Standard zurücksetzen
						</button>
					</Group>
				</div>

				<div data-ev-id="ev_b6980ef796" className="flex min-w-0 flex-col gap-4">
					<div data-ev-id="ev_90322859eb" className={card}>
						<div data-ev-id="ev_6c12e35c94" className="flex flex-wrap items-center justify-between gap-3">
							<h3 data-ev-id="ev_f3d7b8be6d" className="font-heading text-base font-bold">Live-Vorschau</h3>
							<div data-ev-id="ev_3e68b9cab5" role="radiogroup" aria-label="Vorschau-Gerät" className="inline-flex gap-1 rounded-md bg-muted p-1">
								{([['desktop', Monitor, 'Desktop'], ['mobile', Smartphone, 'Mobil']] as const).map(([id, Icon, text]) =>
                <button data-ev-id="ev_3de8590a1d"
                key={id}
                type="button"
                role="radio"
                aria-checked={device === id}
                onClick={() => setDevice(id)}
                className={`inline-flex min-h-9 items-center gap-1.5 rounded px-3 text-sm font-medium ${device === id ? 'bg-white shadow-sm' : 'text-muted-foreground hover:text-ink'}`}>
										<Icon className="h-4 w-4" aria-hidden="true" /> {text}
									</button>
                )}
							</div>
						</div>
						<div data-ev-id="ev_3788078639"
            className="mt-4 overflow-auto rounded-md border border-dashed border-border p-3"
            style={{ background: 'repeating-conic-gradient(#f1f5f5 0% 25%, #ffffff 0% 50%) 50% / 20px 20px' }}>
							<iframe data-ev-id="ev_e38d590571"
              key={device}
              src={`/einbetten?${query}`}
              title="Vorschau der Buchungsmaske"
              className="mx-auto block border-0"
              style={{ width: device === 'mobile' ? 380 : '100%', maxWidth: width === 'fixed' ? maxWidth : undefined, height: device === 'mobile' ? 900 : height }} />
              
						</div>
						<p data-ev-id="ev_2b429719c9" className="mt-2 text-xs text-muted-foreground">Die Vorschau zeigt die Maske genau so, wie sie auf der fremden Website erscheint. Das karierte Muster steht für den Website-Hintergrund.</p>
					</div>

					<CodeBox
            id="code-script"
            title="HTML-Code mit automatischer Höhe (empfohlen)"
            hint="Passt die Höhe automatisch an den Inhalt an – ideal für Handy und Desktop. In einen HTML-Block der Website einfügen (z. B. WordPress „Individuelles HTML“)."
            code={scriptCode} />
          
					<CodeBox
            id="code-iframe"
            title="Einfacher iFrame-Code"
            hint="Für Baukästen, die keine Skripte erlauben. Die Höhe ist fest – auf dem Handy ggf. höher einstellen (ca. 900 px)."
            code={iframeCode} />
          
				</div>
			</div>
		</div>);

}