import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import { useTheme } from '../theme/ThemeProvider';
import { useReducedMotion } from '../hooks/useReducedMotion';

export interface MapMarker {
  id: string;
  lat: number;
  lng: number;
  kind?: 'jeep' | 'stop' | 'user' | 'sos';
  color?: string;
  selected?: boolean;
}

interface MapViewProps {
  markers: MapMarker[];
  route?: { lat: number; lng: number }[];
  routeColor?: string;
  center?: { lat: number; lng: number };
  zoom?: number;
  fitKey?: string;
  onMarkerPress?: (id: string) => void;
  style?: StyleProp<ViewStyle>;
}

const DEFAULT_CENTER = { lat: 14.5995, lng: 121.0145 };
const DEFAULT_ZOOM = 14;

const MAP_HTML = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" crossorigin="" />
<style>
  html, body, #map { height: 100%; width: 100%; margin: 0; padding: 0; background: #dfe8ef; }
  .leaflet-control-attribution { font-size: 9px; background: rgba(255,255,255,0.72); }
  .leaflet-control-attribution a { color: #0d9488; }
  .pin { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; }
  .pin .body {
    width: 26px; height: 26px; border-radius: 50% 50% 50% 4px;
    transform: rotate(-45deg); background: var(--pin);
    border: 2px solid #ffffff; box-shadow: 0 3px 7px rgba(4,15,25,0.4);
    display: flex; align-items: center; justify-content: center;
  }
  .pin .dot { width: 8px; height: 8px; border-radius: 50%; background: #ffffff; transform: rotate(45deg); }
  .pin.selected .body { box-shadow: 0 0 0 5px rgba(20,184,166,0.32), 0 3px 8px rgba(4,15,25,0.45); }
  .stop { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; }
  .stop span { width: 15px; height: 15px; border-radius: 50%; background: #ffffff; border: 3px solid var(--pin); box-shadow: 0 1px 4px rgba(4,15,25,0.35); }
  .user { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; }
  .user span { width: 20px; height: 20px; border-radius: 50%; background: #2563eb; border: 3px solid #ffffff; box-shadow: 0 0 0 7px rgba(37,99,235,0.22); }
  .sos .body { animation: pulse 1.1s infinite; }
  @keyframes pulse { 0% { box-shadow: 0 0 0 0 rgba(220,38,38,0.55); } 70% { box-shadow: 0 0 0 14px rgba(220,38,38,0); } 100% { box-shadow: 0 0 0 0 rgba(220,38,38,0); } }
  .map-dark .leaflet-tile-pane { filter: invert(0.92) hue-rotate(180deg) brightness(0.92) contrast(0.88); }
  .map-dark .leaflet-control-attribution { background: rgba(12,24,39,0.7); color: #9bacc0; }
  .leaflet-bottom.leaflet-right { bottom: 10px; right: 4px; }
  @media (prefers-reduced-motion: reduce) { .sos .body { animation: none; } }
</style>
</head>
<body>
<div id="map"></div>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js" crossorigin=""></script>
<script>
(function () {
  function post(payload) {
    if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(JSON.stringify(payload));
  }
  var map = L.map('map', { zoomControl: false, attributionControl: true, preferCanvas: false })
    .setView([${DEFAULT_CENTER.lat}, ${DEFAULT_CENTER.lng}], ${DEFAULT_ZOOM});
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap'
  }).addTo(map);
  L.control.zoom({ position: 'bottomright' }).addTo(map);

  var layer = L.layerGroup().addTo(map);
  var entries = {};
  var routeLine = null;
  var frame = null;
  var fitted = false;
  var motion = true;
  var currentCenter = [${DEFAULT_CENTER.lat}, ${DEFAULT_CENTER.lng}];
  var currentZoom = ${DEFAULT_ZOOM};

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function iconFor(marker) {
    var color = marker.color || '#0d9488';
    var kind = marker.kind || 'jeep';
    var selected = marker.selected ? ' selected' : '';
    if (kind === 'stop') {
      return L.divIcon({
        className: '',
        html: '<div class="stop" style="--pin:' + escapeHtml(color) + '"><span></span></div>',
        iconSize: [22, 22], iconAnchor: [11, 11]
      });
    }
    if (kind === 'user') {
      return L.divIcon({ className: '', html: '<div class="user"><span></span></div>', iconSize: [26, 26], iconAnchor: [13, 13] });
    }
    var sos = kind === 'sos' ? ' sos' : '';
    return L.divIcon({
      className: '',
      html: '<div class="pin' + selected + sos + '" style="--pin:' + escapeHtml(color) + '"><div class="body"><div class="dot"></div></div></div>',
      iconSize: [34, 34], iconAnchor: [17, 30]
    });
  }

  function animate() {
    var now = Date.now();
    var active = false;
    Object.keys(entries).forEach(function (id) {
      var entry = entries[id];
      if (!entry.anim) return;
      var t = Math.min(1, (now - entry.anim.started) / 750);
      var eased = t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
      var lat = entry.anim.fromLat + (entry.anim.toLat - entry.anim.fromLat) * eased;
      var lng = entry.anim.fromLng + (entry.anim.toLng - entry.anim.fromLng) * eased;
      entry.marker.setLatLng([lat, lng]);
      if (t >= 1) entry.anim = null; else active = true;
    });
    if (active) { frame = requestAnimationFrame(animate); } else { frame = null; }
  }

  function move(entry, lat, lng) {
    var current = entry.marker.getLatLng();
    if (Math.abs(current.lat - lat) < 0.0000005 && Math.abs(current.lng - lng) < 0.0000005) return;
    if (!motion) { entry.marker.setLatLng([lat, lng]); return; }
    entry.anim = { fromLat: current.lat, fromLng: current.lng, toLat: lat, toLng: lng, started: Date.now() };
    if (!frame) frame = requestAnimationFrame(animate);
  }

  function setMarkers(list) {
    var keep = {};
    list.forEach(function (m) { keep[m.id] = true; });
    Object.keys(entries).forEach(function (id) {
      if (!keep[id]) {
        layer.removeLayer(entries[id].marker);
        delete entries[id];
      }
    });
    list.forEach(function (m) {
      var entry = entries[m.id];
      if (!entry) {
        var marker = L.marker([m.lat, m.lng], { icon: iconFor(m), keyboard: false }).addTo(layer);
        marker.on('click', function () { post({ type: 'marker', id: m.id }); });
        entries[m.id] = { marker: marker, signature: '', anim: null };
        entry = entries[m.id];
      }
      var signature = (m.kind || 'jeep') + '|' + (m.color || '') + '|' + (m.selected ? '1' : '0');
      if (entry.signature !== signature) {
        entry.marker.setIcon(iconFor(m));
        entry.signature = signature;
      }
      move(entry, m.lat, m.lng);
    });
    post({ type: 'count', count: list.length });
  }

  function fit() {
    var points = Object.keys(entries).map(function (id) { return entries[id].marker.getLatLng(); });
    if (routeLine) {
      routeLine.getLatLngs().forEach(function (point) { points.push(point); });
    }
    if (points.length === 0) return;
    if (points.length === 1) {
      map.setView([points[0].lat, points[0].lng], Math.max(map.getZoom(), 15), { animate: motion });
      return;
    }
    var bounds = L.latLngBounds(points);
    map.fitBounds(bounds.pad(0.22), { maxZoom: 16, animate: motion });
  }

  window.jeepUpdate = function (json) {
    try {
      var list = typeof json === 'string' ? JSON.parse(json) : json;
      setMarkers(list || []);
      if (!fitted && list && list.length > 0) {
        fitted = true;
        setTimeout(fit, 250);
      }
    } catch (error) { post({ type: 'error', message: String(error) }); }
  };

  window.jeepRoute = function (json, color) {
    try {
      var points = typeof json === 'string' ? JSON.parse(json) : json;
      if (routeLine) { map.removeLayer(routeLine); routeLine = null; }
      if (points && points.length > 1) {
        routeLine = L.polyline(points.map(function (p) { return [p.lat, p.lng]; }), {
          color: color || '#0d9488', weight: 4, opacity: 0.72, dashArray: '7 9', lineCap: 'round'
        }).addTo(map);
      }
    } catch (error) { post({ type: 'error', message: String(error) }); }
  };

  window.jeepFit = function () { fitted = true; fit(); };

  window.jeepCenter = function (lat, lng, zoom) {
    map.setView([lat, lng], zoom || map.getZoom(), { animate: motion });
  };

  window.jeepTheme = function (dark) {
    document.body.classList.toggle('map-dark', Boolean(dark));
    document.getElementById('map').classList.toggle('map-dark', Boolean(dark));
  };

  window.jeepMotion = function (enabled) { motion = Boolean(enabled); };

  map.on('moveend', function () {
    var center = map.getCenter();
    currentCenter = [center.lat, center.lng];
    currentZoom = map.getZoom();
    post({ type: 'move', lat: center.lat, lng: center.lng, zoom: currentZoom });
  });

  post({ type: 'ready' });
})();
</script>
</body>
</html>`;

export const MapView = memo(function MapView({
  markers,
  route,
  routeColor,
  center,
  zoom,
  fitKey,
  onMarkerPress,
  style,
}: MapViewProps) {
  const { scheme } = useTheme();
  const reducedMotion = useReducedMotion();
  const webViewRef = useRef<WebView<Record<string, unknown>>>(null);
  const [ready, setReady] = useState(false);
  const markerPressRef = useRef(onMarkerPress);
  markerPressRef.current = onMarkerPress;

  const inject = useCallback((code: string) => {
    webViewRef.current?.injectJavaScript(`${code}; true;`);
  }, []);

  const pushMarkers = useCallback(() => {
    inject(`window.jeepUpdate(${JSON.stringify(markers)})`);
    inject(`window.jeepRoute(${JSON.stringify(route ?? [])}, ${JSON.stringify(routeColor ?? '#0d9488')})`);
  }, [inject, markers, route, routeColor]);

  useEffect(() => {
    if (!ready) return;
    pushMarkers();
  }, [ready, pushMarkers]);

  useEffect(() => {
    if (!ready) return;
    inject(`window.jeepTheme(${scheme === 'dark' ? 'true' : 'false'})`);
  }, [ready, scheme, inject]);

  useEffect(() => {
    if (!ready) return;
    inject(`window.jeepMotion(${reducedMotion ? 'false' : 'true'})`);
  }, [ready, reducedMotion, inject]);

  useEffect(() => {
    if (!ready || !fitKey) return;
    const timer = setTimeout(() => inject('window.jeepFit()'), 120);
    return () => clearTimeout(timer);
  }, [ready, fitKey, inject]);

  useEffect(() => {
    if (!ready || !center) return;
    inject(`window.jeepCenter(${center.lat}, ${center.lng}, ${zoom ?? DEFAULT_ZOOM})`);
  }, [ready, center, zoom, inject]);

  const onMessage = useCallback((event: WebViewMessageEvent) => {
    try {
      const payload = JSON.parse(event.nativeEvent.data) as {
        type: string;
        id?: string;
        message?: string;
      };
      if (payload.type === 'ready') {
        setReady(true);
      } else if (payload.type === 'marker' && payload.id) {
        markerPressRef.current?.(payload.id);
      }
    } catch {
      // Ignore malformed messages from the map.
    }
  }, []);

  return (
    <View style={[styles.container, style]}>
      <WebView<Record<string, unknown>>
        ref={webViewRef}
        originWhitelist={['*']}
        source={{ html: MAP_HTML }}
        onMessage={onMessage}
        javaScriptEnabled
        domStorageEnabled
        scrollEnabled={false}
        overScrollMode="never"
        setSupportMultipleWindows={false}
        style={styles.webview}
        androidLayerType="hardware"
      />
    </View>
  );
});

const styles = StyleSheet.create({
  container: { flex: 1, overflow: 'hidden' },
  webview: { flex: 1, backgroundColor: 'transparent' },
});


