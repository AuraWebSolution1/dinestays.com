import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import type { DnsRecord } from '@/lib/domains';
import { copyText } from '@/lib/clipboard';

export function DnsRecordTable({ records }: {records: DnsRecord[];}) {
  const [copied, setCopied] = useState<string | null>(null);

  function copy(value: string) {
    if (copyText(value)) {
      setCopied(value);
      window.setTimeout(() => setCopied(null), 1800);
    }
  }

  return (
    <ul data-ev-id="ev_69a0eaa23e" className="flex flex-col gap-3">
			{records.map((r) =>
      <li data-ev-id="ev_eb4519a94e" key={r.name} className="rounded-lg border border-border bg-muted/50 p-4">
					<div data-ev-id="ev_f66b714884" className="flex flex-wrap items-center gap-2 text-sm">
						<span data-ev-id="ev_45f74c7bad" className="rounded bg-primary px-2 py-0.5 text-xs font-bold text-white">{r.type}</span>
						<span data-ev-id="ev_480b248304" className="text-muted-foreground">Name/Host:</span>
						<code data-ev-id="ev_feabcc15e1" className="font-semibold break-all text-ink">{r.name}</code>
					</div>
					<div data-ev-id="ev_df32201ec0" className="mt-2 flex items-start gap-2">
						<code data-ev-id="ev_805fa35d39" className="flex-1 rounded border border-border bg-white px-3 py-2 text-sm break-all text-ink">{r.value}</code>
						<button data-ev-id="ev_dd5c78fc3a"
          type="button"
          onClick={() => copy(r.value)}
          aria-label={`Wert für ${r.name} kopieren`}
          className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-md border border-border bg-white hover:bg-muted">
            
							{copied === r.value ? <Check className="h-4 w-4 text-primary" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
						</button>
					</div>
					<p data-ev-id="ev_b9e2635831" className="mt-2 text-xs text-muted-foreground">{r.purpose}</p>
				</li>
      )}
		</ul>);

}