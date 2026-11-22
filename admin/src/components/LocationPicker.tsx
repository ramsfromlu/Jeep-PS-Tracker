import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { searchPlaces, type GeocodeResult } from '../services/geocoding';

export interface LocationPickerValue {
  lat: number;
  lng: number;
}

interface LocationPickerProps {
  value: LocationPickerValue;
  onChange: (lat: number, lng: number) => void;
  onSelect?: (result: GeocodeResult) => void;
  height?: string;
  initialCenter?: [number, number];
}

export function LocationPicker({
  value,
  onChange,
  onSelect,
  height = '360px',
  initialCenter,
}: LocationPickerProps): ReactNode {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const [query, setQuery] = useState('');
  const debouncedQuery = useDebouncedValue(query, 500);
  const [results, setResults] = useState<GeocodeResult[]>([]);
  const [open, setOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [geoError, setGeoError] = useState('');
  const [activeIndex, setActiveIndex] = useState(-1);
  const [viewbox, setViewbox] = useState<[number, number, number, number] | undefined>();

  // Create the map once.
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const center = initialCenter ?? [value.lat, value.lng];
    const map = L.map(containerRef.current, { center, zoom: 16, zoomControl: true });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    const marker = L.marker([value.lat, value.lng], {
      draggable: true,
      icon: L.divIcon({
        className: 'map-pin map-pin--amber',
        html: '<span></span>',
        iconSize: [22, 22],
        iconAnchor: [11, 11],
      }),
    }).addTo(map);
    marker.on('dragend', () => {
      const position = marker.getLatLng();
      onChangeRef.current(position.lat, position.lng);
    });
    map.on('click', (event: L.LeafletMouseEvent) => {
      marker.setLatLng(event.latlng);
      onChangeRef.current(event.latlng.lat, event.latlng.lng);
    });
    map.on('moveend', () => {
      const bounds = map.getBounds();
      setViewbox([bounds.getWest(), bounds.getSouth(), bounds.getEast(), bounds.getNorth()]);
    });

    mapRef.current = map;
    markerRef.current = marker;
    window.setTimeout(() => map.invalidateSize(), 0);

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, []);

  // Keep marker and map in sync with external value changes.
  useEffect(() => {
    const map = mapRef.current;
    const marker = markerRef.current;
    if (!map || !marker || !value) return;
    const current = marker.getLatLng();
    if (Math.abs(current.lat - value.lat) > 1e-9 || Math.abs(current.lng - value.lng) > 1e-9) {
      marker.setLatLng([value.lat, value.lng]);
      map.setView([value.lat, value.lng], Math.max(map.getZoom(), 15), { animate: true });
    }
  }, [value]);

  // Debounced geocoding.
  useEffect(() => {
    const trimmed = debouncedQuery.trim();
    if (trimmed.length < 3) {
      setResults([]);
      setOpen(false);
      setSearchError('');
      setSearching(false);
      return;
    }
    const controller = new AbortController();
    setSearching(true);
    setSearchError('');
    searchPlaces(trimmed, { signal: controller.signal, viewbox })
      .then((found) => {
        if (controller.signal.aborted) return;
        setResults(found);
        setOpen(true);
        setActiveIndex(found.length > 0 ? 0 : -1);
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        if (error instanceof DOMException && error.name === 'AbortError') return;
        setSearchError(error instanceof Error ? error.message : 'Search failed');
        setResults([]);
        setOpen(true);
      })
      .finally(() => {
        if (!controller.signal.aborted) setSearching(false);
      });
    return () => controller.abort();
  }, [debouncedQuery, viewbox]);

  function selectResult(result: GeocodeResult): void {
    onChange(result.lat, result.lng);
    onSelect?.(result);
    setQuery(result.name);
    setOpen(false);
    setResults([]);
    const map = mapRef.current;
    const marker = markerRef.current;
    if (marker) marker.setLatLng([result.lat, result.lng]);
    if (map) map.flyTo([result.lat, result.lng], 17, { animate: true, duration: 0.8 });
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>): void {
    if (!open || results.length === 0) {
      if (event.key === 'Escape') setOpen(false);
      return;
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((index) => (index + 1) % results.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((index) => (index <= 0 ? results.length - 1 : index - 1));
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const selected = results[activeIndex >= 0 ? activeIndex : 0];
      if (selected) selectResult(selected);
    } else if (event.key === 'Escape') {
      setOpen(false);
    }
  }

  function useCurrentLocation(): void {
    setGeoError('');
    if (!navigator.geolocation) {
      setGeoError('Geolocation is not supported by this browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        onChange(lat, lng);
        const map = mapRef.current;
        const marker = markerRef.current;
        if (marker) marker.setLatLng([lat, lng]);
        if (map) map.flyTo([lat, lng], 17, { animate: true, duration: 0.8 });
      },
      (error) => {
        setGeoError(error.code === error.PERMISSION_DENIED ? 'Location permission denied.' : error.message);
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  const showDropdown = open && (searching || results.length > 0 || searchError.length > 0);

  const selectedResult = useMemo(() => results[activeIndex], [results, activeIndex]);

  return (
    <div className="location-picker">
      <div className="location-picker__search">
        <input
          type="search"
          className="input"
          placeholder="Type a place, landmark, or address"
          aria-label="Search location"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
          }}
          onFocus={() => {
            if (results.length > 0 || searchError) setOpen(true);
          }}
          onKeyDown={handleKeyDown}
          autoComplete="off"
        />
        <button type="button" className="button button--ghost button--sm" onClick={useCurrentLocation}>
          Use my current location
        </button>
      </div>
      <div className="location-picker__meta">
        <span className="muted small">Search location</span>
        {searching ? <span className="muted small">Searching…</span> : null}
      </div>
      {geoError ? <p className="note note--error">{geoError}</p> : null}
      {showDropdown ? (
        <div className="location-picker__dropdown" role="listbox">
          {searching && results.length === 0 ? (
            <div className="location-picker__state">Searching…</div>
          ) : null}
          {!searching && searchError ? (
            <div className="location-picker__state location-picker__state--error">{searchError}</div>
          ) : null}
          {!searching && !searchError && results.length === 0 && debouncedQuery.trim().length >= 3 ? (
            <div className="location-picker__state">No results found</div>
          ) : null}
          {results.map((result, index) => (
            <button
              key={result.id}
              type="button"
              role="option"
              aria-selected={index === activeIndex}
              className={`location-picker__result${index === activeIndex ? ' location-picker__result--active' : ''}`}
              onClick={() => selectResult(result)}
              onMouseEnter={() => setActiveIndex(index)}
            >
              <strong>{result.name}</strong>
              <small>{result.address}</small>
            </button>
          ))}
          {selectedResult ? <span className="sr-only">{selectedResult.name}</span> : null}
        </div>
      ) : null}
      <div ref={containerRef} className="live-map location-picker__map" style={{ height }} />
    </div>
  );
}
