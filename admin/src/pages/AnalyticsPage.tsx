import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api } from '../lib/api';
import { formatDistance, formatDuration, formatDateTime } from '../lib/format';
import type { AdminStats, AdminTrip, DemandAnalytics, Paginated, RouteAnalyticsRow } from '../types';
import { Badge, Card, ErrorNote, Spinner } from '../components/ui';
import { Icon } from '../components/Icon';

export function AnalyticsPage(): ReactNode {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [routes, setRoutes] = useState<RouteAnalyticsRow[]>([]);
  const [demand, setDemand] = useState<DemandAnalytics | null>(null);
  const [trips, setTrips] = useState<Paginated<AdminTrip> | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const [statsData, routeStats, tripPage, demandData] = await Promise.all([
        api<AdminStats>('/admin/stats'),
        api<RouteAnalyticsRow[]>('/admin/analytics/routes'),
        api<Paginated<AdminTrip>>(`/admin/trips?page=${page}&pageSize=10`),
        api<DemandAnalytics>('/admin/analytics/demand'),
      ]);
      setStats(statsData);
      setRoutes(routeStats);
      setTrips(tripPage);
      setDemand(demandData);
      setError('');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Failed to load analytics');
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    void load();
  }, [load]);

  const maxTrips = useMemo(
    () => Math.max(1, ...routes.map((row) => row.completedTrips)),
    [routes],
  );
  const maxDaily = useMemo(
    () => Math.max(1, ...(stats?.dailyTrips.map((row) => row.total) ?? [1])),
    [stats],
  );
  const maxWaitingHour = useMemo(
    () => Math.max(1, ...(demand?.hours.map((row) => row.waiting) ?? [1])),
    [demand],
  );
  const demandTotal = useMemo(
    () => (demand?.routes ?? []).reduce((sum, row) => sum + row.waiting, 0),
    [demand],
  );

  if (loading && !stats) return <Spinner label="Loading analytics" />;

  const totalPages = trips ? Math.max(1, Math.ceil(trips.total / trips.pageSize)) : 1;

  return (
    <div className="stack">
      {error ? <ErrorNote message={error} /> : null}

      <div className="stat-grid">
        <div className="stat stat--green">
          <span className="stat__label">Completed trips (14d)</span>
          <strong className="stat__value">
            {(stats?.dailyTrips ?? []).reduce((sum, day) => sum + day.total, 0)}
          </strong>
        </div>
        <div className="stat stat--blue">
          <span className="stat__label">Trips today</span>
          <strong className="stat__value">{stats?.tripsToday ?? 0}</strong>
        </div>
        <div className="stat stat--amber">
          <span className="stat__label">Active routes</span>
          <strong className="stat__value">{routes.length}</strong>
        </div>
        <div className="stat stat--red">
          <span className="stat__label">Open reports</span>
          <strong className="stat__value">{stats?.openReports ?? 0}</strong>
        </div>
      </div>

      <div className="grid grid--two">
        <Card title="Completed trips per route" subtitle="All-time successful duty trips">
          {routes.length === 0 ? (
            <p className="muted">No routes yet.</p>
          ) : (
            <div className="hbar">
              {routes.map((row) => (
                <div className="hbar__row" key={row.route.id}>
                  <span className="hbar__label">
                    <span className="route-chip" style={{ borderColor: row.route.color, color: row.route.color }}>
                      {row.route.code}
                    </span>
                    {row.route.name}
                  </span>
                  <span className="hbar__track">
                    <span
                      className="hbar__fill"
                      style={{
                        width: `${Math.max(2, (row.completedTrips / maxTrips) * 100)}%`,
                        background: row.route.color,
                      }}
                    />
                  </span>
                  <span className="hbar__value">{row.completedTrips}</span>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card title="Trips per day" subtitle="Last 14 days">
          <div className="bars bars--tall">
            {(stats?.dailyTrips ?? []).map((day) => (
              <div className="bars__col" key={day.day}>
                <span className="bars__value">{day.total}</span>
                <span
                  className="bars__bar"
                  style={{ height: `${Math.max(5, (day.total / maxDaily) * 100)}%` }}
                />
                <span className="bars__label">{day.day.slice(5)}</span>
              </div>
            ))}
            {(stats?.dailyTrips.length ?? 0) === 0 ? <p className="muted">No trip data yet.</p> : null}
          </div>
        </Card>
      </div>

      <div className="grid grid--two">
        <Card title="Waiting demand by hour" subtitle="Waiting requests in the last 7 days">
          <div className="bars bars--tall">
            {(demand?.hours ?? []).map((row) => (
              <div className="bars__col" key={row.hour} title={`${row.hour}:00 — ${row.waiting} waiting`}>
                {row.waiting > 0 ? <span className="bars__value">{row.waiting}</span> : null}
                <span
                  className="bars__bar"
                  style={{ height: `${Math.max(2, (row.waiting / maxWaitingHour) * 100)}%` }}
                />
                <span className="bars__label">{row.hour % 3 === 0 ? row.hour : ''}</span>
              </div>
            ))}
          </div>
          <p className="muted small">
            {demandTotal} waiting requests across {(demand?.routes ?? []).length} routes.
          </p>
        </Card>

        <Card title="Crowd reports (24h)" subtitle="How full jeepneys were reported">
          <div className="stat-grid">
            <div className="stat stat--green">
              <span className="stat__label">Not crowded</span>
              <strong className="stat__value">{demand?.crowd.low ?? 0}</strong>
            </div>
            <div className="stat stat--amber">
              <span className="stat__label">Moderately full</span>
              <strong className="stat__value">{demand?.crowd.medium ?? 0}</strong>
            </div>
            <div className="stat stat--red">
              <span className="stat__label">Packed</span>
              <strong className="stat__value">{demand?.crowd.high ?? 0}</strong>
            </div>
            <div className="stat stat--blue">
              <span className="stat__label">Open lost & found</span>
              <strong className="stat__value">{demand?.openLostFound ?? 0}</strong>
            </div>
          </div>
        </Card>
      </div>

      <Card title="Demand and coverage per route" subtitle="Waiting requests and trips in the last 7 days">
        {(demand?.routes.length ?? 0) === 0 ? (
          <p className="muted">No waiting requests or trips in the last 7 days.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Route</th>
                  <th>Waiting requests</th>
                  <th>Trips</th>
                  <th>Where students wait</th>
                </tr>
              </thead>
              <tbody>
                {(demand?.routes ?? []).map((row) => (
                  <tr key={row.routeId ?? 'unknown'}>
                    <td>
                      <strong>{row.routeCode ?? '—'}</strong>
                      <div className="cell-sub">{row.routeName ?? 'Unknown route'}</div>
                    </td>
                    <td>{row.waiting}</td>
                    <td>{row.trips}</td>
                    <td>
                      <span className="hbar__track" style={{ width: 160 }}>
                        <span
                          className="hbar__fill"
                          style={{
                            width: `${Math.max(
                              2,
                              (row.waiting / Math.max(1, ...(demand?.routes ?? []).map((r) => r.waiting))) * 100,
                            )}%`,
                            background: '#0e7490',
                          }}
                        />
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card title="Route performance" subtitle="Informational statistics — the app never relies on a fixed timetable.">
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Route</th>
                <th>Active jeepneys</th>
                <th>Completed trips</th>
                <th>Avg duration</th>
                <th>Avg distance</th>
                <th>Last trip</th>
              </tr>
            </thead>
            <tbody>
              {routes.map((row) => (
                <tr key={row.route.id}>
                  <td>
                    <span className="route-chip" style={{ borderColor: row.route.color, color: row.route.color }}>
                      {row.route.code}
                    </span>{' '}
                    {row.route.name}
                  </td>
                  <td>{row.activeJeepneys}</td>
                  <td>{row.completedTrips}</td>
                  <td>{formatDuration(row.avgDurationMinutes)}</td>
                  <td>{formatDistance(row.avgDistanceKm)}</td>
                  <td className="cell-sub">{formatDateTime(row.lastTripAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card
        title="Recent trips"
        subtitle="Duty-based trips recorded by the driver app"
        action={
          <div className="row-actions">
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={() => setPage((value) => Math.max(1, value - 1))}
              disabled={page <= 1}
            >
              ← Prev
            </button>
            <span className="muted small">
              {page} / {totalPages}
            </span>
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={() => setPage((value) => Math.min(totalPages, value + 1))}
              disabled={page >= totalPages}
            >
              Next →
            </button>
          </div>
        }
      >
        {!trips || trips.items.length === 0 ? (
          <p className="muted">
            <Icon name="analytics" size={16} /> No trips recorded yet. A trip starts when a driver goes on duty.
          </p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Started</th>
                  <th>Route</th>
                  <th>Driver</th>
                  <th>Jeepney</th>
                  <th>Status</th>
                  <th>Distance</th>
                  <th>Points</th>
                </tr>
              </thead>
              <tbody>
                {trips.items.map((trip) => (
                  <tr key={trip.id}>
                    <td className="cell-sub">{formatDateTime(trip.startedAt)}</td>
                    <td>{trip.routeCode ?? trip.routeName ?? '—'}</td>
                    <td>{trip.driverName ?? '—'}</td>
                    <td>{trip.plateNo ?? '—'}</td>
                    <td>
                      <Badge status={trip.status} />
                    </td>
                    <td>{formatDistance(trip.distanceKm)}</td>
                    <td>{trip.pointCount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
