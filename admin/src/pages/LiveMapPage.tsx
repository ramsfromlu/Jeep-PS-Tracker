import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { api } from '../lib/api';
import { formatDistance, relativeTime, statusLabel } from '../lib/format';
import { getSocket, type DriverStatusUpdate, type LocationUpdate } from '../lib/socket';
import type { LiveJeepney, Route, SosAlert } from '../types';
import { LiveMap, type MapMarker } from '../components/LiveMap';
import { Badge, Button, Card, ErrorNote, Select, Spinner } from '../components/ui';
import { Icon } from '../components/Icon';

interface Snapshot {
  jeepneys: LiveJeepney[];
  sos: SosAlert[];
  serverTime: string;
}

export function LiveMapPage(): ReactNode {
  const [jeepneys, setJeepneys] = useState<LiveJeepney[]>([]);
  const [sos, setSos] = useState<SosAlert[]>([]);
  const [routes, setRoutes] = useState<Route[]>([]);
  const [routeFilter, setRouteFilter] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
  const refreshInFlight = useRef(false);

  const load = useCallback(async () => {
    if (refreshInFlight.current) return;
    refreshInFlight.current = true;
    try {
      const [snapshot, routeList] = await Promise.all([
        api<Snapshot>('/admin/live'),
        api<Route[]>('/routes'),
      ]);
      setJeepneys(snapshot.jeepneys);
      setSos(snapshot.sos);
      setRoutes(routeList);
      setLastUpdate(new Date());
      setError('');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Failed to load live map');
    } finally {
      refreshInFlight.current = false;
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    const timer = setInterval(() => void load(), 30_000);
    return () => clearInterval(timer);
  }, [load]);

  useEffect(() => {
    const socket = getSocket();

    const onLocation = (update: LocationUpdate) => {
      setJeepneys((current) => {
        const index = current.findIndex((item) => item.jeepneyId === update.jeepneyId);
        if (index === -1) {
          void load();
          return current;
        }
        const next = [...current];
        const item = next[index]!;
        next[index] = {
          ...item,
          lat: update.lat,
          lng: update.lng,
          speed: update.speed,
          heading: update.heading,
          accuracy: update.accuracy,
          recordedAt: update.recordedAt,
          ageSeconds: 0,
          isStale: false,
        };
        return next;
      });
      setLastUpdate(new Date());
    };

    const onStatus = (update: DriverStatusUpdate) => {
      setJeepneys((current) => {
        const index = current.findIndex((item) => item.driverId === update.driverId);
        if (index === -1) {
          void load();
          return current;
        }
        const next = [...current];
        next[index] = {
          ...next[index]!,
          driverStatus: update.status,
          seatAvailability: update.seatAvailability,
        };
        return next;
      });
    };

    const onOffline = (payload: { jeepneyId: string }) => {
      setJeepneys((current) => current.filter((item) => item.jeepneyId !== payload.jeepneyId));
    };

    const onSos = () => void load();

    socket.on('location:update', onLocation);
    socket.on('driver:status', onStatus);
    socket.on('jeepney:offline', onOffline);
    socket.on('sos:alert', onSos);
    socket.on('sos:update', onSos);

    return () => {
      socket.off('location:update', onLocation);
      socket.off('driver:status', onStatus);
      socket.off('jeepney:offline', onOffline);
      socket.off('sos:alert', onSos);
      socket.off('sos:update', onSos);
    };
  }, [load]);

  const visible = useMemo(
    () => jeepneys.filter((item) => !routeFilter || item.routeId === routeFilter),
    [jeepneys, routeFilter],
  );

  const selected = visible.find((item) => item.jeepneyId === selectedId) ?? null;

  const markers = useMemo<MapMarker[]>(
    () =>
      visible.map((jeepney) => ({
        id: jeepney.jeepneyId,
        lat: jeepney.lat,
        lng: jeepney.lng,
        label: `${jeepney.bodyNo ?? jeepney.plateNo} · ${jeepney.driverName}`,
        subtitle: `${jeepney.routeCode ?? 'No route'} · ${statusLabel(jeepney.driverStatus)} · ${
          jeepney.seatAvailability ?? '?'
        } seats`,
        color: jeepney.routeColor ?? '#14b8a6',
        pulse: !jeepney.isStale,
        onClick: () => setSelectedId(jeepney.jeepneyId),
      })),
    [visible],
  );

  const sosMarkers = useMemo<MapMarker[]>(
    () =>
      sos
        .filter((alert) => alert.lat !== null && alert.lng !== null)
        .map((alert) => ({
          id: alert.id,
          lat: alert.lat as number,
          lng: alert.lng as number,
          label: `SOS · ${alert.driverName} (${alert.plateNo})`,
          subtitle: alert.message ?? 'Driver pressed SOS',
          color: '#ef4444',
          pulse: true,
        })),
    [sos],
  );

  if (loading) return <Spinner label="Loading live fleet" />;

  return (
    <div className="stack">
      {error ? <ErrorNote message={error} /> : null}

      <div className="toolbar">
        <div className="toolbar__group">
          <Icon name="map" size={18} />
          <strong>{visible.length}</strong>
          <span className="muted">jeepneys sharing location</span>
          {sos.length > 0 ? <Badge status="active" /> : null}
        </div>
        <div className="toolbar__group">
          <Select value={routeFilter} onChange={(event) => setRouteFilter(event.target.value)}>
            <option value="">All routes</option>
            {routes.map((route) => (
              <option key={route.id} value={route.id}>
                {route.code} · {route.name}
              </option>
            ))}
          </Select>
          <Button variant="secondary" size="sm" onClick={() => void load()}>
            <Icon name="refresh" size={16} /> Refresh
          </Button>
        </div>
      </div>

      <div className="grid grid--map">
        <Card>
          {markers.length === 0 ? (
            <div className="map-empty map-empty--tall">
              <Icon name="map" size={30} />
              <strong>No live jeepneys {routeFilter ? 'on this route' : 'right now'}</strong>
              <p>Drivers appear after going on duty with an approved, active jeepney.</p>
            </div>
          ) : (
            <LiveMap
              markers={markers}
              sosMarkers={sosMarkers}
              height="560px"
              fit={!selected}
              center={selected ? [selected.lat, selected.lng] : undefined}
              zoom={selected ? 16 : 14}
            />
          )}
        </Card>

        <div className="stack">
          <Card
            title="Fleet status"
            subtitle={lastUpdate ? `Updated ${relativeTime(lastUpdate.toISOString())}` : undefined}
          >
            {visible.length === 0 ? (
              <p className="muted">Nothing to show.</p>
            ) : (
              <ul className="fleet-list">
                {visible.map((jeepney) => (
                  <li key={jeepney.jeepneyId}>
                    <button
                      type="button"
                      className={`fleet${selectedId === jeepney.jeepneyId ? ' fleet--active' : ''}`}
                      onClick={() => setSelectedId(jeepney.jeepneyId)}
                    >
                      <span
                        className="fleet__dot"
                        style={{ background: jeepney.routeColor ?? '#14b8a6' }}
                      />
                      <span className="fleet__main">
                        <strong>
                          {jeepney.bodyNo ?? jeepney.plateNo}{' '}
                          <small>{jeepney.routeCode ?? 'No route'}</small>
                        </strong>
                        <small>
                          {jeepney.driverName} · {jeepney.seatAvailability ?? '?'} seats ·{' '}
                          {relativeTime(jeepney.recordedAt)}
                        </small>
                      </span>
                      <Badge status={jeepney.driverStatus} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          {selected ? (
            <Card title="Selected jeepney" subtitle={selected.plateNo}>
              <dl className="detail-grid">
                <Detail label="Driver" value={selected.driverName} />
                <Detail label="Body no." value={selected.bodyNo ?? '—'} />
                <Detail label="Route" value={selected.routeName ?? 'Unassigned'} />
                <Detail label="Capacity" value={`${selected.capacity} seats`} />
                <Detail label="Available seats" value={String(selected.seatAvailability ?? '—')} />
                <Detail label="Speed" value={selected.speed ? `${Math.round(selected.speed)} km/h` : '—'} />
                <Detail label="Accuracy" value={selected.accuracy ? `±${Math.round(selected.accuracy)} m` : '—'} />
                <Detail label="GPS age" value={`${selected.ageSeconds}s`} />
                <Detail
                  label="Position"
                  value={`${selected.lat.toFixed(5)}, ${selected.lng.toFixed(5)}`}
                />
                <Detail
                  label="Nearest measurable"
                  value={selected.distanceKm !== undefined ? formatDistance(selected.distanceKm) : '—'}
                />
              </dl>
            </Card>
          ) : null}

          {sos.length > 0 ? (
            <Card title="SOS active">
              <ul className="list">
                {sos.map((alert) => (
                  <li key={alert.id} className="list__row">
                    <div>
                      <strong>
                        {alert.driverName} · {alert.plateNo}
                      </strong>
                      <small>{alert.message ?? 'Emergency button pressed'}</small>
                    </div>
                    <Badge status={alert.status} />
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }): ReactNode {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}
