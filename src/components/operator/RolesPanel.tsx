import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Database, Loader2, Search, ShieldCheck } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { functionError } from '@/lib/notify';
import { useAuth } from '@/contexts/AuthContext';
import { ErrorNote } from '@/components/ui-bits';
import { btnSecondary, cardCls, inputCls } from '@/lib/ui';

interface RoleUser {
  id: string;
  email: string | null;
  full_name: string | null;
  created_at: string;
  role: 'guest' | 'company' | null;
  staff_role: 'support' | 'accounting' | null;
  operator: boolean;
}

const STAFF_INFO = [
{ id: 'support', label: 'Support', text: 'Support-Tickets lesen und beantworten.' },
{ id: 'accounting', label: 'Buchhaltung', text: 'Zahlungen, Provisionen und Zahlungsanbindungen ansehen (nur lesen).' }];


const dateFmt = new Intl.DateTimeFormat('de-DE', { dateStyle: 'medium' });
const selectCls = `${inputCls} mt-0 min-w-36`;

/** Operator: assign account type, staff role and operator rights per user. */
export function RolesPanel() {
  const { user } = useAuth();
  const [query, setQuery] = useState('');
  const [users, setUsers] = useState<RoleUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const load = useCallback(async (q: string) => {
    if (!supabase) return;
    setLoading(true);
    setError(null);
    const { data, error: err } = await supabase.functions.invoke<{users: RoleUser[];}>('role-admin', { body: { action: 'list', query: q } });
    if (err) setError(await functionError(err, 'Nutzer konnten nicht geladen werden.'));else
    setUsers(data?.users ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load('');
  }, [load]);

  function search(e: FormEvent) {
    e.preventDefault();
    void load(query);
  }

  async function setField(u: RoleUser, field: 'role' | 'staff' | 'operator', value: string | boolean) {
    if (!supabase) return;
    if (field === 'operator' && value === true && !window.confirm(`${u.email} volle Betreiber-Rechte geben? Diese Person kann dann alles verwalten, auch Rollen.`)) return;
    if (field === 'role' && !window.confirm(`Kontotyp von ${u.email} auf „${value === 'company' ? 'Unternehmen' : 'Gast'}“ ändern? Die Person sieht danach einen anderen Kundenbereich.`)) return;
    setSavingId(u.id);
    setError(null);
    setInfo(null);
    const { error: err } = await supabase.functions.invoke('role-admin', { body: { action: 'set', user_id: u.id, field, value } });
    setSavingId(null);
    if (err) return setError(await functionError(err, 'Die Änderung konnte nicht gespeichert werden.'));
    setUsers((list) =>
    list.map((x) =>
    x.id !== u.id ?
    x :
    field === 'role' ?
    { ...x, role: value as RoleUser['role'] } :
    field === 'staff' ?
    { ...x, staff_role: value === 'none' ? null : value as RoleUser['staff_role'] } :
    { ...x, operator: value as boolean }
    )
    );
    setInfo(`Gespeichert für ${u.email}.`);
  }

  return (
    <div data-ev-id="ev_ad064e260a" className="flex flex-col gap-5">
      <div data-ev-id="ev_048f7b7996" className={`${cardCls} grid gap-4 p-5 text-sm md:grid-cols-3`}>
        <div data-ev-id="ev_0b7ce51372">
          <p data-ev-id="ev_b63efb78ba" className="flex items-center gap-2 font-semibold text-ink"><ShieldCheck className="h-4 w-4 text-primary" aria-hidden="true" /> Betreiber</p>
          <p data-ev-id="ev_a2ffe4a931" className="mt-1 text-muted-foreground">Voller Zugriff auf den Betreiber-Bereich inkl. Rollenvergabe.</p>
        </div>
        {STAFF_INFO.map((s) =>
        <div data-ev-id="ev_9823b01ac2" key={s.id}>
            <p data-ev-id="ev_1722fc5988" className="font-semibold text-ink">{s.label}</p>
            <p data-ev-id="ev_0ecd832224" className="mt-1 text-muted-foreground">{s.text}</p>
          </div>
        )}
      </div>

      <form data-ev-id="ev_567e6b8d5f" onSubmit={search} className="flex flex-wrap gap-2">
        <input data-ev-id="ev_d8a99033e1" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Nach E-Mail oder Name suchen" aria-label="Nutzer suchen" className={`${inputCls} mt-0 max-w-md flex-1`} />
        <button data-ev-id="ev_b9c4e27cac" type="submit" className={btnSecondary}>
          <Search className="h-4 w-4" aria-hidden="true" /> Suchen
        </button>
      </form>

      <ErrorNote message={error} />
      {info && <p data-ev-id="ev_c60f89f59b" role="status" className="text-sm font-medium text-primary">{info}</p>}

      <div data-ev-id="ev_e5fd7e32b4" className={`${cardCls} overflow-x-auto`}>
        {loading ?
        <p data-ev-id="ev_fa11c06186" className="flex items-center justify-center gap-2 p-10 text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Lädt …</p> :
        users.length === 0 ?
        <p data-ev-id="ev_3c70084f76" className="p-10 text-center text-muted-foreground">Keine Nutzer gefunden.</p> :

        <table data-ev-id="ev_5c35d99c98" className="w-full min-w-[760px] text-left text-sm">
            <thead data-ev-id="ev_91f72dd731" className="border-b border-border bg-muted text-xs uppercase tracking-wide text-muted-foreground">
              <tr data-ev-id="ev_41d353488c">
                <th data-ev-id="ev_67390772df" className="px-4 py-3 font-semibold">Nutzer</th>
                <th data-ev-id="ev_ea763eeba4" className="px-4 py-3 font-semibold">Kontotyp</th>
                <th data-ev-id="ev_c414fb0574" className="px-4 py-3 font-semibold">Mitarbeiter-Rolle</th>
                <th data-ev-id="ev_2817470d1b" className="px-4 py-3 font-semibold">Betreiber</th>
              </tr>
            </thead>
            <tbody data-ev-id="ev_706d3b22f6" className="divide-y divide-border">
              {users.map((u) => {
              const busy = savingId === u.id;
              return (
                <tr data-ev-id="ev_46249e8bce" key={u.id} className={busy ? 'opacity-60' : ''}>
                    <td data-ev-id="ev_6ae14e428c" className="px-4 py-3">
                      <p data-ev-id="ev_1faef1db4c" className="font-medium text-ink break-all">{u.email ?? '–'}</p>
                      <p data-ev-id="ev_4a737d1ad7" className="text-xs text-muted-foreground">{u.full_name || 'Ohne Namen'} · seit {dateFmt.format(new Date(u.created_at))}</p>
                      <p data-ev-id="ev_3c797a8a29" className="mt-0.5 font-mono text-[11px] text-muted-foreground/80 break-all">{u.id}</p>
                    </td>
                    <td data-ev-id="ev_12be0213eb" className="px-4 py-3">
                      <select data-ev-id="ev_0f31bd82e4" value={u.role ?? ''} disabled={busy} onChange={(e) => setField(u, 'role', e.target.value)} aria-label={`Kontotyp ${u.email}`} className={selectCls}>
                        {!u.role && <option data-ev-id="ev_88a727d0a9" value="">– keiner –</option>}
                        <option data-ev-id="ev_2730fca22e" value="guest">Gast</option>
                        <option data-ev-id="ev_121500c5c6" value="company">Unternehmen</option>
                      </select>
                    </td>
                    <td data-ev-id="ev_30ea6729ac" className="px-4 py-3">
                      <select data-ev-id="ev_ddee500726" value={u.staff_role ?? 'none'} disabled={busy} onChange={(e) => setField(u, 'staff', e.target.value)} aria-label={`Mitarbeiter-Rolle ${u.email}`} className={selectCls}>
                        <option data-ev-id="ev_be2caac4b3" value="none">Keine</option>
                        <option data-ev-id="ev_409310c7fb" value="support">Support</option>
                        <option data-ev-id="ev_1b2d86853c" value="accounting">Buchhaltung</option>
                      </select>
                    </td>
                    <td data-ev-id="ev_cd708e1c3b" className="px-4 py-3">
                      <label data-ev-id="ev_ac72b0b068" className="inline-flex min-h-11 cursor-pointer items-center gap-2">
                        <input data-ev-id="ev_55cfdc3569"
                      type="checkbox"
                      checked={u.operator}
                      disabled={busy || u.id === user?.id && u.operator}
                      onChange={(e) => setField(u, 'operator', e.target.checked)}
                      className="h-4 w-4 accent-primary" />
                      
                        <span data-ev-id="ev_5d63cedc5a">{u.operator ? 'Ja' : 'Nein'}</span>
                        {u.id === user?.id && <span data-ev-id="ev_2a98702405" className="text-xs text-muted-foreground">(Sie)</span>}
                      </label>
                    </td>
                  </tr>);

            })}
            </tbody>
          </table>
        }
      </div>

      <div data-ev-id="ev_3ec2da5260" className={`${cardCls} flex flex-col gap-2 p-5 text-sm text-ink/80`}>
        <p data-ev-id="ev_d8df9225c8" className="flex items-center gap-2 font-semibold text-ink"><Database className="h-4 w-4 text-primary" aria-hidden="true" /> Alternativ in Cloud → Database</p>
        <ul data-ev-id="ev_66c11c3ca0" className="list-disc pl-5 leading-relaxed">
          <li data-ev-id="ev_3a84e845f9"><strong data-ev-id="ev_407a48ffc5">user_roles</strong>: Kontotyp – Feld <code data-ev-id="ev_440b0495b9">role</code> = <code data-ev-id="ev_b9b6fdf00e">guest</code> oder <code data-ev-id="ev_59eaf6c422">company</code></li>
          <li data-ev-id="ev_4835c39269"><strong data-ev-id="ev_3c0ee0f483">staff_roles</strong>: Mitarbeiter – neue Zeile mit <code data-ev-id="ev_3e1302f2c1">user_id</code> und <code data-ev-id="ev_40a2053b92">role</code> = <code data-ev-id="ev_887356f113">support</code> oder <code data-ev-id="ev_adff9d8418">accounting</code></li>
          <li data-ev-id="ev_36658aba33"><strong data-ev-id="ev_2d9141c01f">platform_operators</strong>: Betreiber – neue Zeile mit <code data-ev-id="ev_0bdc1aad83">user_id</code></li>
        </ul>
        <p data-ev-id="ev_6f04195afe" className="text-muted-foreground">Die <code data-ev-id="ev_75c885283e">user_id</code> steht oben unter jeder E-Mail-Adresse oder in der Tabelle <strong data-ev-id="ev_cd19208e38">profiles</strong> (Spalte <code data-ev-id="ev_9b5770ab2d">id</code>). Änderungen in der Datenbank werden nicht protokolliert.</p>
      </div>
    </div>);

}