import { CalendarSearch } from 'lucide-react';
import type { Tables } from '@/integrations/supabase/helpers';
import { btnAccent, inputCls, labelCls } from '@/lib/ui';
import { formatEuro, todayISO } from '@/lib/format';
import type { Occupancy, Stay } from '@/lib/occupancy';
import { StayAvailability } from '@/components/hotel/StayAvailability';
import { toCount } from '@/lib/party';
import { useHotelI18n } from '@/contexts/HotelI18nContext';

interface Props {
  rooms: Tables<'rooms'>[];
  roomId: string;
  onRoomChange: (id: string) => void;
  stay: Stay;
  onStayChange: (s: Stay) => void;
  occupancy: Occupancy | null;
  ctaLabel?: string | null;
  childrenAllowed?: boolean;
  childMaxAge?: number;
  /** Opens the step-by-step checkout with the chosen values. */
  onBook?: () => void;
}

/** Compact booking mask inside the hero. Values are shared with the full booking form. */
export function HeroBookingBar({ rooms, roomId, onRoomChange, stay, onStayChange, occupancy, ctaLabel, childrenAllowed = false, childMaxAge = 12, onBook }: Props) {
  const { t } = useHotelI18n();
  const set = (patch: Partial<Stay>) => onStayChange({ ...stay, ...patch });
  const room = rooms.find((r) => r.id === roomId);
  const cap = room?.capacity ?? 20;
  const kids = childrenAllowed ? toCount(stay.children) : 0;
  const cols = rooms.length ?
  childrenAllowed ? 'lg:grid-cols-[1fr_1fr_0.7fr_0.7fr_1.2fr_auto]' : 'lg:grid-cols-[1fr_1fr_0.6fr_1.2fr_auto]' :
  childrenAllowed ? 'lg:grid-cols-[1fr_1fr_0.7fr_0.7fr_auto]' : 'lg:grid-cols-[1fr_1fr_0.6fr_auto]';

  function go() {
    if (onBook) return onBook();
    document.getElementById('buchen')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  return (
    <form data-ev-id="ev_aaca9912a6"
    onSubmit={(e) => {
      e.preventDefault();
      go();
    }}
    className="w-full rounded-xl bg-white p-4 text-ink shadow-2xl shadow-black/30 sm:p-5"
    aria-label={t('Zeitraum wählen')}>
			
			<div data-ev-id="ev_e2e9f81a94" className={`grid gap-3 sm:grid-cols-2 ${cols} lg:items-end`}>
				<label data-ev-id="ev_da9643d754" className={labelCls}>
					{t('Anreise')}
					<input data-ev-id="ev_b698609783"
          type="date"
          min={todayISO()}
          value={stay.checkIn}
          onChange={(e) => set({ checkIn: e.target.value, checkOut: stay.checkOut && stay.checkOut <= e.target.value ? '' : stay.checkOut })}
          className={inputCls} />
					
				</label>
				<label data-ev-id="ev_08560eaf74" className={labelCls}>
					{t('Abreise')}
					<input data-ev-id="ev_94f084510a" type="date" min={stay.checkIn || todayISO()} value={stay.checkOut} onChange={(e) => set({ checkOut: e.target.value })} className={inputCls} />
				</label>
				<label data-ev-id="ev_7ab44ef793" className={labelCls}>
					{t('Erwachsene')}
					<input data-ev-id="ev_9ea971c087" type="number" min={1} max={Math.max(1, cap - kids)} value={stay.guests} onChange={(e) => set({ guests: e.target.value })} className={inputCls} />
				</label>
				{childrenAllowed &&
        <label data-ev-id="ev_7c03f70040" className={labelCls} title={t('Kinder bis {n} Jahre', { n: childMaxAge })}>
						<span data-ev-id="ev_d7131da779">{t('Kinder')} <span data-ev-id="ev_fcf03408c6" className="font-normal text-muted-foreground">{t('(bis {n} J.)', { n: childMaxAge })}</span></span>
						<input data-ev-id="ev_fed1bbd35e" type="number" min={0} max={Math.max(0, cap - 1)} value={stay.children} onChange={(e) => set({ children: e.target.value })} className={inputCls} />
					</label>
        }
				{rooms.length > 0 &&
        <label data-ev-id="ev_ca589a1917" className={labelCls}>
						{t('Zimmer')}
						<select data-ev-id="ev_03f18e5779" value={roomId} onChange={(e) => onRoomChange(e.target.value)} className={inputCls}>
							<option data-ev-id="ev_6fa3a93432" value="">{t('Alle Zimmer')}</option>
							{rooms.map((r) =>
            <option data-ev-id="ev_8a85e71d7e" key={r.id} value={r.id}>
									{r.name} – {formatEuro(r.base_price)}
								</option>
            )}
						</select>
					</label>
        }
				<button data-ev-id="ev_461ef0d93a" type="submit" className={`${btnAccent} w-full sm:col-span-2 lg:col-span-1 lg:w-auto`}>
					<CalendarSearch className="h-4 w-4" aria-hidden="true" /> {ctaLabel || t('Jetzt buchen')}
				</button>
			</div>
			<div data-ev-id="ev_30c52898c8" className="mt-4 flex flex-col gap-2 border-t border-border pt-4">
				<StayAvailability occupancy={occupancy} stay={stay} onStayChange={onStayChange} />
				<a data-ev-id="ev_aa59a5758e" href="#belegung" className="self-start text-sm font-medium text-primary hover:underline sm:self-end">
					{t('Belegungskalender ansehen')}
				</a>
			</div>
		</form>);
}