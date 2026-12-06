import type { Tables } from '@/integrations/supabase/helpers';
import { inputCls, labelCls } from '@/lib/ui';
import { todayISO } from '@/lib/format';
import { toCount } from '@/lib/party';
import type { Occupancy, Stay } from '@/lib/occupancy';
import { StayAvailability } from '@/components/hotel/StayAvailability';
import { OccupancyCalendar } from '@/components/hotel/OccupancyCalendar';
import { useHotelI18n } from '@/contexts/HotelI18nContext';

interface Props {
  property: Tables<'properties'>;
  rooms: Tables<'rooms'>[];
  stay: Stay;
  onStayChange: (s: Stay) => void;
  occupancy: Occupancy | null;
}

export function StepStay({ property, rooms, stay, onStayChange, occupancy }: Props) {
  const { t } = useHotelI18n();
  const set = (patch: Partial<Stay>) => onStayChange({ ...stay, ...patch });
  const maxCap = rooms.length ? Math.max(...rooms.map((r) => r.capacity)) : 20;
  const kids = property.children_allowed ? toCount(stay.children) : 0;

  return (
    <div data-ev-id="ev_9efca0d30d" className="flex flex-col gap-6">
			<div data-ev-id="ev_5bbacfe18b">
				<h2 data-ev-id="ev_ecc7f363a7" className="font-heading text-xl font-semibold">{t('Wann reisen Sie an?')}</h2>
				<p data-ev-id="ev_4789ed5119" className="mt-1 text-sm text-muted-foreground text-pretty">
					{t('Wählen Sie Ihren Zeitraum über die Felder oder direkt im Kalender. Die Farben zeigen die aktuelle Belegung.')}
				</p>
			</div>
			<div data-ev-id="ev_3c44bd19a4" className={`grid gap-3 sm:grid-cols-2 ${property.children_allowed ? 'lg:grid-cols-4' : 'lg:grid-cols-3'}`}>
				<label data-ev-id="ev_de0fd9b7a6" className={labelCls}>
					{t('Anreise')}
					<input data-ev-id="ev_6e4a5b4c35"
          type="date"
          required
          min={todayISO()}
          value={stay.checkIn}
          onChange={(e) => set({ checkIn: e.target.value, checkOut: stay.checkOut && stay.checkOut <= e.target.value ? '' : stay.checkOut })}
          className={inputCls} />
          
				</label>
				<label data-ev-id="ev_5027b7f4fe" className={labelCls}>
					{t('Abreise')}
					<input data-ev-id="ev_a6e1b6194d" type="date" required min={stay.checkIn || todayISO()} value={stay.checkOut} onChange={(e) => set({ checkOut: e.target.value })} className={inputCls} />
				</label>
				<label data-ev-id="ev_248a6d9d51" className={labelCls}>
					{t('Erwachsene')}
					<input data-ev-id="ev_bd7444c02a" type="number" min={1} max={Math.max(1, maxCap - kids)} value={stay.guests} onChange={(e) => set({ guests: e.target.value })} className={inputCls} />
				</label>
				{property.children_allowed &&
        <label data-ev-id="ev_5e0c15b345" className={labelCls}>
						<span data-ev-id="ev_7ea75c1888">
							{t('Kinder')} <span data-ev-id="ev_471878c837" className="font-normal text-muted-foreground">{t('(bis {n} J.)', { n: property.children_max_age })}</span>
						</span>
						<input data-ev-id="ev_c31257673e" type="number" min={0} max={Math.max(0, maxCap - 1)} value={stay.children} onChange={(e) => set({ children: e.target.value })} className={inputCls} />
					</label>
        }
			</div>
			<div data-ev-id="ev_d5883095d0" className="rounded-lg border border-border p-4">
				<StayAvailability occupancy={occupancy} stay={stay} onStayChange={onStayChange} />
			</div>
			<OccupancyCalendar occupancy={occupancy} stay={stay} onStayChange={onStayChange} />
		</div>);

}