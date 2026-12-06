import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { ConsentGate } from '@/components/ConsentGate';

export interface MapMarker {
  id: string;
  lat: number;
  lng: number;
  color: string;
  label: string;
  /** The accommodation itself – larger house marker */
  main?: boolean;
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function iconFor(m: MapMarker) {
  if (m.main) {
    return L.divIcon({
      className: '',
      iconSize: [40, 40],
      iconAnchor: [20, 20],
      html: `<span style="display:flex;width:40px;height:40px;align-items:center;justify-content:center;border-radius:9999px;background:${m.color};border:3px solid #fff;box-shadow:0 2px 8px #0005"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10l9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg></span>`
    });
  }
  return L.divIcon({
    className: '',
    iconSize: [22, 22],
    iconAnchor: [11, 11],
    html: `<span style="display:block;width:22px;height:22px;border-radius:9999px;background:${m.color};border:3px solid #fff;box-shadow:0 1px 5px #0006"></span>`
  });
}

interface Props {
  center: [number, number];
  markers: MapMarker[];
  activeId?: string | null;
  onPick?: (lat: number, lng: number) => void;
  onMarkerClick?: (id: string) => void;
  className?: string;
  label: string;
}

/** Map tiles come from OpenStreetMap – only loaded after consent. */
export function LeafletMap(props: Props) {
  return (
    <ConsentGate service="OpenStreetMap" className={props.className ?? 'h-80'}>
			<LeafletMapInner {...props} />
		</ConsentGate>);

}

function LeafletMapInner({ center, markers, activeId, onPick, onMarkerClick, className = 'h-80', label }: Props) {
  const el = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);
  const byId = useRef(new Map<string, L.Marker>());
  const pickRef = useRef(onPick);
  const clickRef = useRef(onMarkerClick);
  pickRef.current = onPick;
  clickRef.current = onMarkerClick;

  useEffect(() => {
    if (!el.current) return;
    const map = L.map(el.current, { scrollWheelZoom: false }).setView(center, 15);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
    }).addTo(map);
    map.on('click', (e: L.LeafletMouseEvent) => pickRef.current?.(e.latlng.lat, e.latlng.lng));
    layerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const key = markers.map((m) => `${m.id}:${m.lat}:${m.lng}:${m.color}:${m.label}`).join('|');
  useEffect(() => {
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!map || !layer) return;
    layer.clearLayers();
    byId.current.clear();
    markers.forEach((m) => {
      const mk = L.marker([m.lat, m.lng], { icon: iconFor(m), title: m.label, keyboard: true, zIndexOffset: m.main ? 1000 : 0 }).
      bindTooltip(esc(m.label), { direction: 'top', offset: [0, m.main ? -18 : -10] }).
      on('click', () => clickRef.current?.(m.id)).
      addTo(layer);
      byId.current.set(m.id, mk);
    });
    if (markers.length > 1) {
      map.fitBounds(L.latLngBounds(markers.map((m) => [m.lat, m.lng] as [number, number])), { padding: [40, 40], maxZoom: 16 });
    } else {
      map.setView(markers[0] ? [markers[0].lat, markers[0].lng] : center, 15);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => {
    if (!activeId) return;
    const mk = byId.current.get(activeId);
    if (mk && mapRef.current) {
      mapRef.current.panTo(mk.getLatLng());
      mk.openTooltip();
    }
  }, [activeId]);

  return <div data-ev-id="ev_dae036778a" ref={el} role="region" aria-label={label} className={`relative z-0 w-full overflow-hidden rounded-lg border border-border ${className}`} />;
}