import { useMemo, useState } from 'react';
import { ExternalLink, Search } from 'lucide-react';
import { cardCls, inputCls } from '@/lib/ui';
import { propertyPath } from '@/lib/property-paths';
import { DOMAIN_STATUS, Pill, type OperatorPanelProps } from '@/components/operator/types';

const dateFmt = new Intl.DateTimeFormat('de-DE', { dateStyle: 'medium' });

export function HotelsOverview({ properties, owners }: OperatorPanelProps) {
  const [q, setQ] = useState('');
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return properties;
    return properties.filter((p) =>
    [p.name, p.slug, p.custom_domain, p.sender_email, owners[p.owner_id]?.email].some((v) => v?.toLowerCase().includes(s))
    );
  }, [properties, owners, q]);

  const stats = [
  { label: 'Unterkünfte', value: properties.length },
  { label: 'Aktive Domains', value: properties.filter((p) => p.domain_status === 'active').length },
  { label: 'Offene Domain-Anfragen', value: properties.filter((p) => p.domain_status === 'requested' || p.domain_status === 'connecting').length },
  { label: 'Offene Absender', value: properties.filter((p) => p.sender_email && !p.sender_verified).length }];


  return (
    <div data-ev-id="ev_55635ee098" className="flex flex-col gap-6">
			<dl data-ev-id="ev_f5c889cb31" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
				{stats.map((s) =>
        <div data-ev-id="ev_064829fe36" key={s.label} className={`${cardCls} p-5`}>
						<dt data-ev-id="ev_6b8f58a736" className="text-sm text-muted-foreground">{s.label}</dt>
						<dd data-ev-id="ev_72324354ee" className="mt-1 font-heading text-3xl font-bold text-ink">{s.value}</dd>
					</div>
        )}
			</dl>

			<section data-ev-id="ev_a1e11fa851" className={`${cardCls} overflow-hidden`}>
				<div data-ev-id="ev_cd63854630" className="flex flex-col gap-3 border-b border-border p-5 sm:flex-row sm:items-center sm:justify-between">
					<h2 data-ev-id="ev_21c42a1621" className="font-heading text-lg font-semibold">Alle Unterkünfte</h2>
					<label data-ev-id="ev_38761b521c" className="relative sm:w-72">
						<span data-ev-id="ev_0a0fd1c207" className="sr-only">Unterkünfte durchsuchen</span>
						<Search className="pointer-events-none absolute top-1/2 left-3 mt-0.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
						<input data-ev-id="ev_af5d0ecd06" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, Domain, E-Mail …" className={`${inputCls} pl-9`} />
					</label>
				</div>
				<div data-ev-id="ev_e0221cc8f8" className="overflow-x-auto">
					<table data-ev-id="ev_3f141943a6" className="w-full min-w-[52rem] text-left text-sm">
						<thead data-ev-id="ev_e69f95709f" className="bg-muted text-xs text-muted-foreground">
							<tr data-ev-id="ev_d1e38a49bc">
								<th data-ev-id="ev_c04a570f29" scope="col" className="px-5 py-3 font-medium">Unterkunft</th>
								<th data-ev-id="ev_3d09e6c963" scope="col" className="px-5 py-3 font-medium">Inhaber</th>
								<th data-ev-id="ev_b85afc0295" scope="col" className="px-5 py-3 font-medium">Domain</th>
								<th data-ev-id="ev_47b20354be" scope="col" className="px-5 py-3 font-medium">Absender</th>
								<th data-ev-id="ev_e576b0b039" scope="col" className="px-5 py-3 font-medium">Angelegt</th>
							</tr>
						</thead>
						<tbody data-ev-id="ev_09d82dc815" className="divide-y divide-border">
							{list.map((p) => {
                const st = DOMAIN_STATUS[p.domain_status] ?? DOMAIN_STATUS.none;
                return (
                  <tr data-ev-id="ev_d9dc877d6d" key={p.id} className="align-top">
										<td data-ev-id="ev_bb0f84f272" className="px-5 py-4">
											<a data-ev-id="ev_9c19edeac7" href={propertyPath(p.slug, p.business_type)} target="_blank" rel="noopener" className="inline-flex items-center gap-1 font-semibold text-ink hover:text-primary">
												{p.name} <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
											</a>
											<p data-ev-id="ev_6d6fd8301f" className="text-xs text-muted-foreground">/hotel/{p.slug}</p>
										</td>
										<td data-ev-id="ev_4163999c52" className="px-5 py-4">
											<p data-ev-id="ev_ed33929943" className="font-medium">{owners[p.owner_id]?.full_name || '–'}</p>
											<p data-ev-id="ev_def26a15ea" className="text-xs break-all text-muted-foreground">{owners[p.owner_id]?.email ?? ''}</p>
										</td>
										<td data-ev-id="ev_8655c8370d" className="px-5 py-4">
											{p.custom_domain && <p data-ev-id="ev_f97b109852" className="mb-1 font-medium break-all">{p.custom_domain}</p>}
											<Pill {...st} />
										</td>
										<td data-ev-id="ev_b66c0437fa" className="px-5 py-4">
											{p.sender_email ?
                      <>
													<p data-ev-id="ev_d641c5964a" className="mb-1 font-medium break-all">{p.sender_email}</p>
													{p.sender_verified ?
                        <Pill label="Freigeschaltet" className="bg-primary/10 text-primary ring-primary/30" /> :

                        <Pill label="Wartet" className="bg-amber-50 text-amber-900 ring-amber-300" />
                        }
												</> :

                      <span data-ev-id="ev_f812c36941" className="text-muted-foreground">DineStays-Standard</span>
                      }
										</td>
										<td data-ev-id="ev_5d9dba35a4" className="px-5 py-4 whitespace-nowrap text-muted-foreground">{dateFmt.format(new Date(p.created_at))}</td>
									</tr>);

              })}
							{list.length === 0 &&
              <tr data-ev-id="ev_eb8ca4402b">
									<td data-ev-id="ev_b4f9e5df33" colSpan={5} className="px-5 py-10 text-center text-muted-foreground">
										Keine Unterkünfte gefunden.
									</td>
								</tr>
              }
						</tbody>
					</table>
				</div>
			</section>
		</div>);

}