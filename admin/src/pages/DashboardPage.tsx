import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import { formatTime, relativeTime, statusLabel } from '../lib/format';
import type { AdminStats, LiveJeepney, SosAlert } from '../types';
import { LiveMap, type MapMarker } from '../components/LiveMap';
import { Badge, Button, Card, ErrorNote, Spinner } from '../components/ui';
import { Icon } from '../components/Icon';

interface Snapshot {
  jeepneys: LiveJeepney[];
  sos: SosAlert[];
  serverTime: string;
}

export function DashboardPage(): ReactNode {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const [statsData, liveData] = await Promise.all([
        api<AdminStats>('/admin/stats'),
        api<Snapshot>('/admin/live'),
      ]);
      setStats(statsData);
      setSnapshot(liveData);
      setError('');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    const timer = setInterval(() => void load(), 20_000);
    return () => clearInterval(timer);
  }, [load]);

  const markers = useMemo<MapMarker[]>(
    () =>
      (snapshot?.jeepneys ?? []).map((jeepney) => ({
        id: jeepney.jeepneyId,
        lat: jeepney.lat,
        lng: jeepney.lng,
        label: `${jeepney.bodyNo ?? jeepney.plateNo} · ${jeepney.driverName}`,
        subtitle: `${jeepney.routeCode ?? 'No route'} · ${statusLabel(jeepney.driverStatus)}`,
        color: jeepney.routeColor ?? '#14b8a6',
        pulse: !jeepney.isStale,
      })),
    [snapshot],
  );

  const sosMarkers = useMemo<MapMarker[]>(
    () =>
      (snapshot?.sos ?? [])
        .filter((alert) => alert.lat !== null && alert.lng !== null)
        .map((alert) => ({
          id: alert.id,
          lat: alert.lat as number,
          lng: alert.lng as number,
          label: `SOS · ${alert.driverName} (${alert.plateNo})`,
          color: '#ef4444',
          pulse: true,
        })),
    [snapshot],
  );

  const maxTrips = Math.max(1, ...(stats?.dailyTrips.map((day) => day.total) ?? [1]));

  if (loading && !stats) return <Spinner label="Loading operations dashboard" />;

  return (
    <div className="dashboard">
      {error ? <ErrorNote message={error} onRetry={() => void load()} /> : null}

      {(snapshot?.sos.length ?? 0) > 0 ? (
        <Link to="/sos" className="alert-banner">
          <Icon name="sos" size={20} />
          <strong>{snapshot?.sos.length} active SOS alert(s)</strong>
          <span>Open the SOS console now</span>
        </Link>
      ) : null}

      <div className="stat-grid">
        <StatCard label="Active drivers" value={stats?.activeDrivers ?? 0} hint={`${stats?.drivers ?? 0} registered`} tone="green" />
        <StatCard label="Live jeepneys" value={snapshot?.jeepneys.length ?? 0} hint={`${stats?.jeepneys ?? 0} in fleet`} tone="blue" />
        <StatCard label="Trips today" value={stats?.tripsToday ?? 0} hint="Completed duty trips" tone="amber" />
        <StatCard label="Pending approvals" value={stats?.pendingDrivers ?? 0} hint="Drivers awaiting review" tone="slate" />
        <StatCard label="Open reports" value={stats?.openReports ?? 0} hint="Student submissions" tone="red" />
      </div>

      <div className="dashboard__zones">
        <div className="dashboard__primary">
          <Card
            title="Live fleet"
            subtitle="Refreshes every 20 seconds and on socket updates"
            action={
              <Button variant="ghost" size="sm" onClick={() => void load()}>
                <Icon name="refresh" size={16} /> Refresh
              </Button>
            }
          >
            {markers.length === 0 ? (
              <div className="map-empty">
                <Icon name="map" size={28} />
                <strong>No jeepneys are sharing location right now</strong>
                <p>Drivers appear here as soon as they go on duty and the mobile app reports GPS.</p>
                <Link to="/live" className="btn btn--secondary btn--sm">
                  Open live map
                </Link>
              </div>
            ) : (
              <LiveMap markers={markers} sosMarkers={sosMarkers} height="380px" />
            )}
          </Card>

          <div className="grid grid--two">
            <Card title="Trips · last 14 days" subtitle="Completed duty-based trips">
              <div className="bars">
                {(stats?.dailyTrips ?? []).map((day) => (
                  <div className="bars__col" key={day.day}>
                    <span className="bars__value">{day.total}</span>
                    <span
                      className="bars__bar"
                      style={{ height: `${Math.max(6, (day.total / maxTrips) * 100)}%` }}
                    />
                    <span className="bars__label">{day.day.slice(5)}</span>
                  </div>
                ))}
                {(stats?.dailyTrips.length ?? 0) === 0 ? <p className="muted">No trips yet.</p> : null}
              </div>
            </Card>

            <Card title="Route coverage" subtitle="Active routes and fleet">
              <div className="mini-rows">
                <MiniRow label="Active routes" value={stats?.routes ?? 0} />
                <MiniRow label="Students" value={stats?.students ?? 0} />
                <MiniRow label="Users" value={stats?.users ?? 0} />
                <MiniRow label="Fleet size" value={stats?.jeepneys ?? 0} />
              </div>
            </Card>
          </div>
        </div>

        <aside className="dashboard__aside" aria-label="Operations details">
          <Card title="Active SOS" subtitle="Acknowledge and coordinate response">
            {(snapshot?.sos.length ?? 0) === 0 ? (
              <p className="muted">No active SOS alerts. Good.</p>
            ) : (
              <ul className="list">
                {(snapshot?.sos ?? []).map((alert) => (
                  <li key={alert.id} className="list__row">
                    <div>
                      <strong>{alert.driverName}</strong>
                      <small>
                        {alert.plateNo} · {alert.routeName ?? 'No route'} · {relativeTime(alert.createdAt)}
                      </small>
                      {alert.message ? <p className="list__note">{alert.message}</p> : null}
                    </div>
                    <Badge status={alert.status} />
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card title="Quick actions" subtitle="Common operations">
            <div className="quick-grid">
              <Link to="/drivers" className="quick">
                <Icon name="drivers" />
                <span>Approve drivers</span>
              </Link>
              <Link to="/routes" className="quick">
                <Icon name="routes" />
                <span>Manage routes</span>
              </Link>
              <Link to="/jeepneys" className="quick">
                <Icon name="jeepneys" />
                <span>Assign jeepneys</span>
              </Link>
              <Link to="/reports" className="quick">
                <Icon name="reports" />
                <span>Review reports</span>
              </Link>
            </div>
          </Card>
        </aside>
      </div>

      <p className="muted small">
        Server time {formatTime(snapshot?.serverTime)} · data is live from the API
      </p>
    </div>
  );
}

function StatCard({
  label,
  value,
  hint,
  tone,
}: {
  label: string;
  value: number;
  hint: string;
  tone: 'green' | 'blue' | 'amber' | 'red' | 'slate';
}): ReactNode {
  return (
    <div className={`stat stat--${tone}`}>
      <span className="stat__label">{label}</span>
      <strong className="stat__value">{value}</strong>
      <span className="stat__hint">{hint}</span>
    </div>
  );
}

function MiniRow({ label, value }: { label: string; value: number }): ReactNode {
  return (
    <div className="mini-row">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}
