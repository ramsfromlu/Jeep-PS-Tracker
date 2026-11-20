import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api } from '../lib/api';
import { relativeTime } from '../lib/format';
import { getSocket } from '../lib/socket';
import type { SosAlert } from '../types';
import { LiveMap, type MapMarker } from '../components/LiveMap';
import { Badge, Button, Card, EmptyState, ErrorNote, Spinner, SuccessNote } from '../components/ui';
import { Icon } from '../components/Icon';

export function SosPage(): ReactNode {
  const [alerts, setAlerts] = useState<SosAlert[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setAlerts(await api<SosAlert[]>('/sos/active'));
      setError('');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Failed to load SOS alerts');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    const timer = setInterval(() => void load(), 20_000);
    const socket = getSocket();
    const onChange = () => void load();
    socket.on('sos:alert', onChange);
    socket.on('sos:update', onChange);
    return () => {
      clearInterval(timer);
      socket.off('sos:alert', onChange);
      socket.off('sos:update', onChange);
    };
  }, [load]);

  const selected = alerts.find((alert) => alert.id === selectedId) ?? alerts[0] ?? null;

  const markers = useMemo<MapMarker[]>(
    () =>
      alerts
        .filter((alert) => alert.lat !== null && alert.lng !== null)
        .map((alert) => ({
          id: alert.id,
          lat: alert.lat as number,
          lng: alert.lng as number,
          label: `${alert.driverName} · ${alert.plateNo}`,
          subtitle: alert.routeName ?? 'No route',
          color: '#ef4444',
          pulse: true,
          onClick: () => setSelectedId(alert.id),
        })),
    [alerts],
  );

  async function act(alert: SosAlert, action: 'acknowledge' | 'resolve'): Promise<void> {
    setBusyId(alert.id);
    try {
      await api<SosAlert>(`/sos/${alert.id}/${action}`, { method: 'POST', body: {} });
      setNotice(action === 'acknowledge' ? 'SOS acknowledged. The driver was notified.' : 'SOS resolved.');
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not update the SOS');
    } finally {
      setBusyId(null);
    }
  }

  if (loading && alerts.length === 0) return <Spinner label="Loading SOS console" />;

  return (
    <div className="stack">
      {error ? <ErrorNote message={error} /> : null}
      {notice ? <SuccessNote message={notice} /> : null}

      {alerts.length === 0 ? (
        <Card>
          <EmptyState
            title="No active SOS alerts"
            description="When a driver presses the emergency button, the alert appears here with their live position and a push notification is sent to admins."
          />
        </Card>
      ) : (
        <>
          <div className="alert-banner alert-banner--pulse">
            <Icon name="sos" size={20} />
            <strong>{alerts.length} driver(s) need help</strong>
            <span>Respond immediately and coordinate with local authorities if needed.</span>
          </div>

          <div className="grid grid--map">
            <Card>
              <LiveMap
                markers={[]}
                sosMarkers={markers}
                height="520px"
                fit={markers.length > 0}
                center={selected && selected.lat !== null && selected.lng !== null ? [selected.lat, selected.lng] : undefined}
                zoom={selected ? 16 : 14}
              />
            </Card>

            <div className="stack">
              {alerts.map((alert) => (
                <Card
                  key={alert.id}
                  className={selected?.id === alert.id ? 'card--highlight' : undefined}
                  title={`${alert.driverName} · ${alert.plateNo}`}
                  subtitle={`${alert.routeName ?? 'No route'} · raised ${relativeTime(alert.createdAt)}`}
                  action={<Badge status={alert.status} />}
                >
                  <div className="stack">
                    {alert.message ? <p className="report-note">{alert.message}</p> : null}
                    <dl className="detail-grid detail-grid--tight">
                      <div>
                        <dt>Location</dt>
                        <dd>
                          {alert.lat !== null && alert.lng !== null
                            ? `${alert.lat.toFixed(5)}, ${alert.lng.toFixed(5)}`
                            : 'No GPS fix'}
                        </dd>
                      </div>
                      <div>
                        <dt>Created</dt>
                        <dd>{new Date(alert.createdAt).toLocaleTimeString()}</dd>
                      </div>
                      <div>
                        <dt>Acknowledged</dt>
                        <dd>{alert.acknowledgedAt ? relativeTime(alert.acknowledgedAt) : 'Not yet'}</dd>
                      </div>
                    </dl>
                    <div className="row-actions">
                      {alert.status === 'active' ? (
                        <Button
                          size="sm"
                          variant="warning"
                          loading={busyId === alert.id}
                          onClick={() => void act(alert, 'acknowledge')}
                        >
                          Acknowledge
                        </Button>
                      ) : null}
                      <Button
                        size="sm"
                        variant="secondary"
                        loading={busyId === alert.id}
                        onClick={() => void act(alert, 'resolve')}
                      >
                        Mark resolved
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => setSelectedId(alert.id)}>
                        Focus on map
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
