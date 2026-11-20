import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

export interface MapMarker {
  id: string;
  lat: number;
  lng: number;
  label: string;
  color?: string;
  subtitle?: string;
  pulse?: boolean;
  onClick?: () => void;
}

interface LiveMapProps {
  markers: MapMarker[];
  height?: string;
  center?: [number, number];
  zoom?: number;
  fit?: boolean;
  onPick?: (lat: number, lng: number) => void;
  sosMarkers?: MapMarker[];
}

const DEFAULT_CENTER: [number, number] = [14.5995, 121.0145];
const DEFAULT_ZOOM = 14;

function pinIcon(marker: MapMarker): L.DivIcon {
  const color = marker.color ?? '#14b8a6';
  return L.divIcon({
    className: `map-pin${marker.pulse ? ' map-pin--pulse' : ''}`,
    html: `<span style="--pin-color:${color}"></span>`,
    iconSize: [22, 22],
    iconAnchor: [11, 11],
  });
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

export function LiveMap({
  markers,
  height = '520px',
  center = DEFAULT_CENTER,
  zoom = DEFAULT_ZOOM,
  fit = true,
  onPick,
  sosMarkers = [],
}: LiveMapProps): ReactNode {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);
  const sosLayerRef = useRef<L.LayerGroup | null>(null);
  const pickRef = useRef(onPick);
  const [ready, setReady] = useState(false);

  pickRef.current = onPick;
  const allMarkers = useMemo(() => [...markers, ...sosMarkers], [markers, sosMarkers]);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center,
      zoom,
      zoomControl: true,
      attributionControl: true,
    });

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);

    layerRef.current = L.layerGroup().addTo(map);
    sosLayerRef.current = L.layerGroup().addTo(map);
    map.on('click', (event: L.LeafletMouseEvent) => {
      pickRef.current?.(event.latlng.lat, event.latlng.lng);
    });

    mapRef.current = map;
    setReady(true);

    return () => {
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
      sosLayerRef.current = null;
    };
    // The map is created once; center/zoom changes are handled below.
  }, []);

  useEffect(() => {
    if (!ready || !mapRef.current || !layerRef.current) return;

    layerRef.current.clearLayers();
    for (const marker of markers) {
      const instance = L.marker([marker.lat, marker.lng], { icon: pinIcon(marker) }).addTo(
        layerRef.current,
      );
      const subtitle = marker.subtitle ? `<br/><small>${escapeHtml(marker.subtitle)}</small>` : '';
      instance.bindPopup(`<strong>${escapeHtml(marker.label)}</strong>${subtitle}`);
      if (marker.onClick) instance.on('click', marker.onClick);
    }

    if (fit && markers.length > 0) {
      const bounds = L.latLngBounds(markers.map((marker) => [marker.lat, marker.lng] as [number, number]));
      mapRef.current.fitBounds(bounds.pad(0.25), { maxZoom: 16 });
    }
  }, [markers, ready, fit]);

  useEffect(() => {
    if (!ready || !sosLayerRef.current) return;
    sosLayerRef.current.clearLayers();
    for (const marker of sosMarkers) {
      L.marker([marker.lat, marker.lng], { icon: pinIcon({ ...marker, pulse: true }) })
        .addTo(sosLayerRef.current)
        .bindPopup(`<strong>${escapeHtml(marker.label)}</strong>`);
    }
  }, [sosMarkers, ready]);

  useEffect(() => {
    if (!ready || !mapRef.current || allMarkers.length === 0) return;
    if (fit) return;
    mapRef.current.setView([allMarkers[0]?.lat ?? center[0], allMarkers[0]?.lng ?? center[1]], zoom);
  }, [ready, center, zoom, fit, allMarkers]);

  return <div ref={containerRef} className="live-map" style={{ height }} />;
}
