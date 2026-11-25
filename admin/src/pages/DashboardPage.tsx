import { memo, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api, ApiError, getAdminOverview } from '../lib/api';
import { formatDuration, relativeTime, statusLabel, statusTone } from '../lib/format';
import { getSocket } from '../lib/socket';
import type {
  AdminOverview,
  AdminOverviewPeriod,
  AdminStats,
  DriverStatus,
  LiveJeepney,
  LostFoundItem,
  Report,
  Route,
  SosAlert,
} from '../types';
import { LiveMap, type MapMarker } from '../components/LiveMap';
import { ArcGauge, Sparkline, StackedBars, type BarColumn } from '../components/charts';
import { Icon } from '../components/Icon';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorNote,
  OfflineNote,
  PermissionNote,
  ProgressBar,
  SearchPill,
  Skeleton,
  StatusPill,
  Tabs,
  TimelineItem,
} from '../components/ui';

interface DashboardContext {
  stats: AdminStats;
  live: LiveJeepney[];
  routes: Route[];
  sos: SosAlert[];
  reports: Report[];
  lostFound: LostFoundItem[];
}

interface DashboardIssue {
  kind: 'error' | 'offline' | 'forbidden';
  message: string;
}

interface Attempt<T> {
  data: T | null;
  error: unknown | null;
}

const periodOptions: { value: AdminOverviewPeriod; label: string }[] = [
  { value: 'today', label: 'Today' },
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
  { value: 'year', label: 'Year' },
];

const periodNames: Record<AdminOverviewPeriod, string> = {
  today: 'today',
  week: 'this week',
  month: 'this month',
  year: 'this year',
};

const trackedStatuses: DriverStatus[] = ['on_route', 'full', 'on_break', 'offline'];

async function attempt<T>(request: () => Promise<T>): Promise<Attempt<T>> {
  try {
    return { data: await request(), error: null };
  } catch (error) {
    return { data: null, error };
  }
}

function classify(error: unknown): DashboardIssue {
  if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
    return { kind: 'forbidden', message: 'You do not have permission to view this dashboard.' };
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return { kind: 'offline', message: 'Offline — showing the last information we received.' };
  }
  if (error instanceof TypeError) {
    return { kind: 'offline', message: 'Connection lost — showing the last information we received.' };
  }
  return {
    kind: 'error',
    message: error instanceof Error ? error.message : 'Could not refresh the dashboard',
  };
}

function toneColor(status: string): string {
  switch (statusTone(status)) {
    case 'green':
      return 'var(--success)';
    case 'red':
      return 'var(--danger)';
    case 'amber':
      return 'var(--warning)';
    case 'orange':
      return 'var(--orange)';
    case 'blue':
      return 'var(--info)';
    default:
      return 'var(--slate)';
  }
}

function routeColor(routes: Route[], routeId: string | null): string {
  return routes.find((route) => route.id === routeId)?.color ?? 'var(--slate)';
}

function routeName(routes: Route[], routeId: string | null, fallback?: string | null): string {
  return (
    routes.find((route) => route.id === routeId)?.code ??
    fallback ??
    'Unassigned'
  );
}

function buildTripColumns(
  overview: AdminOverview,
  period: AdminOverviewPeriod,
  routes: Route[],
): BarColumn[] {
  if (period === 'today') {
    return overview.trips.byHour.map((entry) => ({
      label: `${String(entry.hour).padStart(2, '0')}`,
      segments: [
        {
          key: 'trips',
          value: entry.trips,
          color: 'var(--primary)',
          label: 'Trips',
        },
      ],
    }));
  }

  interface Bucket {
    label: string;
    totals: Map<string, number>;
    names: Map<string, string>;
  }
  const buckets = new Map<string, Bucket>();
  const put = (key: string, label: string, row: AdminOverview['trips']['byDay'][number]) => {
    const bucket = buckets.get(key) ?? { label, totals: new Map(), names: new Map() };
    for (const route of row.byRoute) {
      const routeId = route.routeId || 'unassigned';
      bucket.totals.set(routeId, (bucket.totals.get(routeId) ?? 0) + route.count);
      bucket.names.set(routeId, route.routeCode ?? route.routeName ?? 'Unassigned');
    }
    buckets.set(key, bucket);
  };

  if (period === 'week') {
    const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    for (const [index, label] of weekdays.entries()) {
      buckets.set(String(index), { label, totals: new Map(), names: new Map() });
    }
    for (const row of overview.trips.byDay) {
      const date = new Date(`${row.day}T00:00:00Z`);
      if (Number.isNaN(date.getTime())) continue;
      const index = (date.getUTCDay() + 6) % 7;
      put(String(index), weekdays[index] ?? '', row);
    }
    return weekdays.map((label, index) => {
      const bucket = buckets.get(String(index));
      return {
        label,
        segments: bucket
          ? [...bucket.totals].map(([routeId, value]) => ({
              key: routeId,
              value,
              color: routeColor(routes, routeId),
              label: bucket.names.get(routeId) ?? routeName(routes, routeId),
            }))
          : [],
      };
    });
  }

  if (period === 'year') {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    for (const [index, label] of months.entries()) {
      buckets.set(String(index + 1), { label, totals: new Map(), names: new Map() });
    }
    for (const row of overview.trips.byDay) {
      const month = Number(row.day.slice(5, 7));
      if (month >= 1 && month <= 12) put(String(month), months[month - 1] ?? '', row);
    }
    return months.map((label, index) => {
      const bucket = buckets.get(String(index + 1));
      return {
        label,
        segments: bucket
          ? [...bucket.totals].map(([routeId, value]) => ({
              key: routeId,
              value,
              color: routeColor(routes, routeId),
              label: bucket.names.get(routeId) ?? routeName(routes, routeId),
            }))
          : [],
      };
    });
  }

  for (const row of overview.trips.byDay) {
    const day = Number(row.day.slice(8, 10));
    put(String(day), String(day), row);
  }
  return [...buckets.entries()]
    .sort(([a], [b]) => Number(a) - Number(b))
    .map(([key, bucket]) => ({
      label: bucket.label || key,
      segments: [...bucket.totals].map(([routeId, value]) => ({
        key: routeId,
        value,
        color: routeColor(routes, routeId),
        label: bucket.names.get(routeId) ?? routeName(routes, routeId),
      })),
    }));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function asString(value: unknown): string | null {
  return typeof value === 'string' ? value : null;
}

function asNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function isDriverStatus(value: unknown): value is DriverStatus {
  return value === 'offline' || value === 'on_route' || value === 'full' || value === 'on_break';
}

function isSosStatus(value: unknown): value is SosAlert['status'] {
  return value === 'active' || value === 'acknowledged' || value === 'resolved';
}

const DashboardSkeleton = memo(function DashboardSkeleton(): ReactNode {
  return (
    <div className="dashboard" aria-busy="true" aria-label="Loading dashboard">
      <div className="stat-grid">
        {[0, 1, 2, 3, 4].map((key) => (
          <div className="stat" key={key}>
            <Skeleton width="60%" height={10} />
            <Skeleton width="40%" height={30} />
          </div>
        ))}
      </div>
      <div className="card-grid">
        {[0, 1, 2, 3].map((key) => (
          <Card key={key} title="Loading">
            <Skeleton width="100%" height={18} />
            <Skeleton width="80%" height={18} />
            <Skeleton width="100%" height={120} />
          </Card>
        ))}
      </div>
    </div>
  );
});

const DutyCard = memo(function DutyCard({
  overview,
  onRetry,
}: {
  overview: AdminOverview;
  onRetry: () => void;
}): ReactNode {
  if (overview.duty.byStatus.length === 0 && overview.duty.byRoute.length === 0) {
    return (
      <Card title="Duty hours" subtitle={`Distribution ${periodNames[overview.period]}`}>
        <EmptyState
          title="No duty time recorded for this period"
          description="Hours appear when drivers start a duty and report their status."
          action={<Button size="sm" variant="secondary" onClick={onRetry}>Refresh</Button>}
        />
      </Card>
    );
  }
  const maxHours = Math.max(
    0.1,
    ...overview.duty.byStatus.map((entry) => entry.hours),
    ...overview.duty.byRoute.map((entry) => entry.hours),
  );
  const hoursByStatus = new Map(overview.duty.byStatus.map((entry) => [entry.status, entry.hours]));
  return (
    <Card
      title="Duty hours"
      subtitle={`${formatDuration(overview.duty.totalHours * 60)} logged ${periodNames[overview.period]}`}
    >
      <div className="duty-arcs">
        {trackedStatuses.map((status) => (
          <ArcGauge
            key={status}
            value={hoursByStatus.get(status) ?? 0}
            max={maxHours}
            label={statusLabel(status)}
            color={toneColor(status)}
            format={(hours) => formatDuration(hours * 60)}
          />
        ))}
      </div>
      {overview.duty.byRoute.length > 0 ? (
        <div className="hbar">
          {overview.duty.byRoute.map((route) => (
            <div className="hbar__row" key={route.routeId}>
              <span className="hbar__label">
                <i className="status-dot" style={{ color: toneColor(route.routeCode ?? '') }} aria-hidden />
                {route.routeCode ?? 'Unassigned'}
              </span>
              <ProgressBar
                label={`${route.routeCode ?? 'Route'} duty hours`}
                value={route.hours}
                max={overview.duty.totalHours || 1}
                color="var(--primary)"
              />
              <span className="muted">{route.trips}</span>
            </div>
          ))}
        </div>
      ) : null}
    </Card>
  );
});

const JeepneysCard = memo(function JeepneysCard({
  stats,
  live,
  onRetry,
}: {
  stats: AdminStats;
  live: LiveJeepney[];
  onRetry: () => void;
}): ReactNode {
  const counts: Record<DriverStatus, number> = { on_route: 0, full: 0, on_break: 0, offline: 0 };
  for (const jeepney of live) counts[jeepney.driverStatus] += 1;

  const lats = live.map((jeepney) => jeepney.lat);
  const lngs = live.map((jeepney) => jeepney.lng);
  const minLat = lats.length ? Math.min(...lats) : 0;
  const maxLat = lats.length ? Math.max(...lats) : 1;
  const minLng = lngs.length ? Math.min(...lngs) : 0;
  const maxLng = lngs.length ? Math.max(...lngs) : 1;
  const latSpan = Math.max(0.0001, maxLat - minLat);
  const lngSpan = Math.max(0.0001, maxLng - minLng);

  return (
    <Card
      title="Jeepneys"
      subtitle="Fleet size and live duty status"
      action={<Link to="/live" className="btn btn--ghost btn--sm">Open map</Link>}
    >
      <div className="jeep-number">
        <strong>{stats.jeepneys}</strong>
        <span>registered jeepneys · {live.length} sharing location</span>
      </div>
      <div className="status-tiles">
        {trackedStatuses.map((status) => (
          <div className={`status-tile status-tile--${statusTone(status)}`} key={status}>
            <span className="status-dot" style={{ color: toneColor(status) }} aria-hidden />
            <div>
              <strong>{counts[status]}</strong>
              <span>{statusLabel(status)}</span>
            </div>
          </div>
        ))}
      </div>
      <div className="fleet-map" aria-label="Live jeepney positions">
        <div className="fleet-map__grid" aria-hidden />
        {live.length === 0 ? (
          <div className="fleet-map__overlay">
            <span>No jeepneys are sharing location right now</span>
            <Button size="sm" variant="secondary" onClick={onRetry}>Refresh</Button>
          </div>
        ) : (
          <>
            {live.map((jeepney) => (
              <span
                key={jeepney.jeepneyId}
                className="fleet-map__pin"
                title={`${jeepney.plateNo} · ${statusLabel(jeepney.driverStatus)}`}
                style={{
                  left: `${8 + ((jeepney.lng - minLng) / lngSpan) * 84}%`,
                  top: `${12 + ((maxLat - jeepney.lat) / latSpan) * 70}%`,
                  background: jeepney.routeColor ?? 'var(--primary)',
                }}
              />
            ))}
            <div className="fleet-map__overlay">
              <span>{live.length} live position{live.length === 1 ? '' : 's'}</span>
              <span>Updated from reported GPS</span>
            </div>
          </>
        )}
      </div>
    </Card>
  );
});

const TripBarsCard = memo(function TripBarsCard({
  overview,
  routes,
  onRetry,
}: {
  overview: AdminOverview;
  routes: Route[];
  onRetry: () => void;
}): ReactNode {
  const columns = useMemo(
    () => buildTripColumns(overview, overview.period, routes),
    [overview, routes],
  );
  const legend = useMemo(() => {
    const found = new Map<string, { label: string; color: string }>();
    for (const column of columns) {
      for (const segment of column.segments) {
        found.set(segment.key, { label: segment.label, color: segment.color });
      }
    }
    return [...found.entries()];
  }, [columns]);

  if (overview.trips.total === 0) {
    return (
      <Card title={`Trips ${periodNames[overview.period]}`} subtitle="Completed duty trips by route">
        <EmptyState
          title="No trips for this period"
          description="Trip bars appear after drivers complete a duty trip."
          action={<Button size="sm" variant="secondary" onClick={onRetry}>Refresh</Button>}
        />
      </Card>
    );
  }

  return (
    <Card title={`Trips ${periodNames[overview.period]}`} subtitle="Completed duty trips by route">
      <StackedBars columns={columns} label={`Trips ${periodNames[overview.period]} by route`} />
      {legend.length > 0 ? (
        <div className="chart-legend">
          {legend.map(([key, item], index) => (
            <span key={`${key}-${index}`}>
              <i style={{ background: item.color }} aria-hidden /> {item.label}
            </span>
          ))}
        </div>
      ) : null}
    </Card>
  );
});

const TripsSummaryCard = memo(function TripsSummaryCard({
  overview,
}: {
  overview: AdminOverview;
}): ReactNode {
  const hourly = Array.from({ length: 24 }, (_, hour) =>
    overview.trips.byHour.find((entry) => entry.hour === hour)?.trips ?? 0,
  );
  const maxRoute = Math.max(1, ...overview.trips.byRoute.map((route) => route.count));

  return (
    <Card
      title="Trips today"
      subtitle={`${overview.trips.total} completed ${periodNames[overview.period]}`}
    >
      <div className="jeep-number">
        <strong>{overview.trips.total}</strong>
        <span>completed trips</span>
      </div>
      {hourly.some((value) => value > 0) ? (
        <Sparkline values={hourly} label="Trips by hour" color="var(--primary)" />
      ) : (
        <EmptyState title="No trips in this period yet" />
      )}
      <div className="hbar">
        {overview.trips.byRoute.map((route) => (
          <ProgressBar
            key={route.routeId}
            label={route.routeCode ?? route.routeName ?? 'Unassigned'}
            value={route.count}
            max={maxRoute}
          />
        ))}
      </div>
    </Card>
  );
});

const ActivityCard = memo(function ActivityCard({
  overview,
  query,
}: {
  overview: AdminOverview;
  query: string;
}): ReactNode {
  const needle = query.trim().toLowerCase();
  const activity = overview.activity.filter((item) =>
    !needle ||
    item.title.toLowerCase().includes(needle) ||
    item.detail.toLowerCase().includes(needle) ||
    (item.routeCode ?? '').toLowerCase().includes(needle),
  );

  return (
    <Card title="Recent activity" subtitle="Trips, safety alerts and student reports">
      {activity.length === 0 ? (
        <EmptyState
          title={needle ? 'No matching activity' : 'No recent activity'}
          description={needle ? 'Try a route code or a different word.' : 'New activity appears here as it happens.'}
        />
      ) : (
        <ul className="timeline">
          {activity.map((item) => (
            <TimelineItem
              key={item.id}
              title={item.title}
              time={relativeTime(item.at)}
              detail={item.detail}
              tone={item.type === 'sos' ? 'danger' : item.type === 'report' ? 'warning' : 'primary'}
              badge={<StatusPill status={item.status} />}
            />
          ))}
        </ul>
      )}
    </Card>
  );
});

const RatingsCard = memo(function RatingsCard({
  overview,
}: {
  overview: AdminOverview;
}): ReactNode {
  if (overview.ratings.total === 0) {
    return (
      <Card title="Ratings" subtitle="Thumbs up and thumbs down">
        <EmptyState title="No ratings yet" description="Student feedback will appear here." />
      </Card>
    );
  }
  return (
    <Card title="Ratings" subtitle="Student feedback, not a star score">
      <div className="rating-summary">
        <strong className="rating-summary__score">{overview.ratings.score ?? 0}%</strong>
        <div>
          <div>
            <Icon name="check" size={15} /> {overview.ratings.up} thumbs up
          </div>
          <div>
            <Icon name="x" size={15} /> {overview.ratings.down} thumbs down
          </div>
          <p className="rating-summary__meta">{overview.ratings.total} total responses</p>
        </div>
      </div>
    </Card>
  );
});

const TopStopsCard = memo(function TopStopsCard({
  overview,
  query,
}: {
  overview: AdminOverview;
  query: string;
}): ReactNode {
  const needle = query.trim().toLowerCase();
  const stops = overview.topStops.filter(
    (stop) =>
      !needle ||
      stop.stopName.toLowerCase().includes(needle) ||
      stop.routes.some((code) => code.toLowerCase().includes(needle)),
  );
  return (
    <Card title="Top stops" subtitle="Waiting requests, then route trips">
      {stops.length === 0 ? (
        <EmptyState
          title={needle ? 'No matching stops' : 'No stop activity yet'}
          description={needle ? 'Try a different stop name or route code.' : undefined}
        />
      ) : (
        <ol className="stop-list">
          {stops.map((stop, index) => (
            <li key={stop.stopId}>
              <span className="stop-list__rank">{index + 1}</span>
              <span className="stop-list__name">
                {stop.stopName}
                <small className="cell-sub">{stop.routes.join(' · ') || 'No route code'}</small>
              </span>
              <span className="stop-list__value">
                {stop.waiting} waiting · {stop.routeTrips} trips
              </span>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
});

interface Incident {
  id: string;
  title: string;
  detail: string;
  status: string;
  at: string;
}

const IncidentsCard = memo(function IncidentsCard({
  sos,
  reports,
  lostFound,
  query,
}: {
  sos: SosAlert[];
  reports: Report[];
  lostFound: LostFoundItem[];
  query: string;
}): ReactNode {
  const incidents = useMemo<Incident[]>(
    () => [
      ...sos.map((alert) => ({
        id: `sos-${alert.id}`,
        title: `SOS · ${alert.driverName}`,
        detail: `${alert.plateNo}${alert.routeName ? ` · ${alert.routeName}` : ''}`,
        status: alert.status,
        at: alert.createdAt,
      })),
      ...reports.map((report) => ({
        id: `report-${report.id}`,
        title: `Report · ${report.category.replaceAll('_', ' ')}`,
        detail: report.reporterName ?? 'Student report',
        status: report.status,
        at: report.createdAt,
      })),
      ...lostFound.map((item) => ({
        id: `lost-${item.id}`,
        title: 'Lost & found',
        detail: item.description,
        status: item.status,
        at: item.updatedAt,
      })),
    ],
    [sos, reports, lostFound],
  );
  const needle = query.trim().toLowerCase();
  const visible = incidents.filter(
    (item) =>
      !needle ||
      item.title.toLowerCase().includes(needle) ||
      item.detail.toLowerCase().includes(needle),
  );

  return (
    <Card title="Incidents" subtitle="Open safety and student reports">
      {visible.length === 0 ? (
        <EmptyState
          title={needle ? 'No matching incidents' : 'All clear — no open incidents'}
          description={needle ? 'Try a different search.' : 'Active alerts and open reports will appear here.'}
        />
      ) : (
        <ul className="timeline">
          {visible.map((item) => (
            <TimelineItem
              key={item.id}
              title={item.title}
              time={relativeTime(item.at)}
              detail={item.detail}
              tone={statusTone(item.status) === 'red' ? 'danger' : 'warning'}
              badge={<StatusPill status={item.status} />}
            />
          ))}
        </ul>
      )}
    </Card>
  );
});

const UserCard = memo(function UserCard({
  name,
  email,
  role,
}: {
  name: string;
  email: string;
  role: string;
}): ReactNode {
  return (
    <div className="user-block">
      <span className="avatar" aria-hidden>{name.slice(0, 2).toUpperCase() || 'JP'}</span>
      <div>
        <strong>{name}</strong>
        <small>{email}</small>
      </div>
      <Badge status={role === 'admin' ? 'active' : 'offline'} />
    </div>
  );
});

export function DashboardPage(): ReactNode {
  const { user } = useAuth();
  const [period, setPeriod] = useState<AdminOverviewPeriod>('today');
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [context, setContext] = useState<DashboardContext | null>(null);
  const [issue, setIssue] = useState<DashboardIssue | null>(null);
  const [loading, setLoading] = useState(true);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [query, setQuery] = useState('');

  const load = useCallback(async () => {
    const results = await Promise.all([
      attempt(() => getAdminOverview(period)),
      attempt(() => api<AdminStats>('/admin/stats')),
      attempt(() => api<{ jeepneys: LiveJeepney[]; sos: SosAlert[]; serverTime: string }>('/admin/live')),
      attempt(() => api<Route[]>('/routes')),
      attempt(() => api<SosAlert[]>('/sos/active')),
      attempt(() => api<Report[]>('/admin/reports?status=open')),
      attempt(() => api<LostFoundItem[]>('/lost-found?status=open')),
    ]);
    const [overviewResult, statsResult, liveResult, routesResult, sosResult, reportsResult, lostResult] =
      results;

    if (overviewResult.data) setOverview(overviewResult.data);
    if (
      statsResult.data &&
      liveResult.data &&
      routesResult.data &&
      sosResult.data &&
      reportsResult.data &&
      lostResult.data
    ) {
      setContext({
        stats: statsResult.data,
        live: liveResult.data.jeepneys,
        routes: routesResult.data,
        sos: sosResult.data,
        reports: reportsResult.data,
        lostFound: lostResult.data,
      });
      setUpdatedAt(liveResult.data.serverTime);
    }

    const firstError = results.find((result) => result.error)?.error;
    setIssue(firstError ? classify(firstError) : null);
    setLoading(false);
  }, [period]);

  useEffect(() => {
    void load();
    const timer = setInterval(() => void load(), 20_000);
    return () => clearInterval(timer);
  }, [load]);

  useEffect(() => {
    const socket = getSocket();

    const onLocation = (payload: unknown) => {
      if (!isRecord(payload)) return;
      const jeepneyId = asString(payload.jeepneyId);
      const lat = asNumber(payload.lat);
      const lng = asNumber(payload.lng);
      if (!jeepneyId || lat === null || lng === null) return;
      setContext((previous) =>
        previous
          ? {
              ...previous,
              live: previous.live.map((jeepney) =>
                jeepney.jeepneyId === jeepneyId ? { ...jeepney, lat, lng } : jeepney,
              ),
            }
          : previous,
      );
    };

    const onStatus = (payload: unknown) => {
      if (!isRecord(payload)) return;
      const driverId = asString(payload.driverId);
      const status = asString(payload.status);
      if (!driverId || !isDriverStatus(status)) return;
      setContext((previous) =>
        previous
          ? {
              ...previous,
              live: previous.live.map((jeepney) =>
                jeepney.driverId === driverId ? { ...jeepney, driverStatus: status } : jeepney,
              ),
            }
          : previous,
      );
    };

    const onOffline = (payload: unknown) => {
      if (!isRecord(payload)) return;
      const jeepneyId = asString(payload.jeepneyId);
      if (!jeepneyId) return;
      setContext((previous) =>
        previous
          ? { ...previous, live: previous.live.filter((jeepney) => jeepney.jeepneyId !== jeepneyId) }
          : previous,
      );
    };

    const onSosUpdate = (payload: unknown) => {
      if (!isRecord(payload)) return;
      const id = asString(payload.id);
      const status = asString(payload.status);
      if (!id || !isSosStatus(status)) return;
      setContext((previous) =>
        previous
          ? {
              ...previous,
              sos: previous.sos.map((alert) => (alert.id === id ? { ...alert, status } : alert)),
            }
          : previous,
      );
    };

    const onSosAlert = () => void load();
    socket.on('location:update', onLocation);
    socket.on('driver:status', onStatus);
    socket.on('jeepney:offline', onOffline);
    socket.on('sos:update', onSosUpdate);
    socket.on('sos:alert', onSosAlert);
    return () => {
      socket.off('location:update', onLocation);
      socket.off('driver:status', onStatus);
      socket.off('jeepney:offline', onOffline);
      socket.off('sos:update', onSosUpdate);
      socket.off('sos:alert', onSosAlert);
    };
  }, [load]);

  const markers = useMemo<MapMarker[]>(
    () =>
      (context?.live ?? []).map((jeepney) => ({
        id: jeepney.jeepneyId,
        lat: jeepney.lat,
        lng: jeepney.lng,
        label: `${jeepney.plateNo} · ${jeepney.driverName}`,
        subtitle: `${jeepney.routeCode ?? 'No route'} · ${statusLabel(jeepney.driverStatus)}`,
        color: jeepney.routeColor ?? 'var(--primary)',
        pulse: !jeepney.isStale,
      })),
    [context?.live],
  );

  const refresh = () => void load();

  const issueNote = issue ? (
    issue.kind === 'forbidden' ? (
      <PermissionNote message={issue.message} />
    ) : issue.kind === 'offline' ? (
      <OfflineNote message={issue.message} onRetry={refresh} />
    ) : (
      <ErrorNote message={issue.message} onRetry={refresh} />
    )
  ) : null;

  if (loading && !overview && !context) return <DashboardSkeleton />;

  if (!overview && !context) {
    return issueNote ?? (
      <ErrorNote message="The dashboard has no data yet." onRetry={refresh} />
    );
  }

  return (
    <div className="dashboard">
      <div className="toolbar">
        <Tabs
          options={periodOptions}
          value={period}
          onChange={setPeriod}
          period
          label="Dashboard reporting period"
        />
        <div className="toolbar__group">
          <SearchPill
            value={query}
            onChange={setQuery}
            placeholder="Search activity, stops or incidents"
            label="Search dashboard activity"
          />
          <Button variant="secondary" size="sm" onClick={refresh}>
            <Icon name="refresh" size={15} /> Refresh
          </Button>
        </div>
      </div>

      {issueNote}

      {(context?.sos.length ?? 0) > 0 ? (
        <Link to="/sos" className="alert-banner">
          <Icon name="sos" size={20} />
          <strong>{context?.sos.length} active SOS alert(s)</strong>
          <span>Open the SOS console now</span>
        </Link>
      ) : null}

      <div className="dashboard__zones">
        <div className="dashboard__primary">
          {overview ? <DutyCard overview={overview} onRetry={refresh} /> : null}
          {context ? <JeepneysCard stats={context.stats} live={context.live} onRetry={refresh} /> : null}
          {markers.length > 0 ? (
            <Card title="Live fleet map" subtitle="Reported positions from on-duty jeepneys">
              <LiveMap markers={markers} height="360px" />
            </Card>
          ) : null}
          {overview && context ? (
            <div className="grid grid--two">
              <TripBarsCard overview={overview} routes={context.routes} onRetry={refresh} />
              <TripsSummaryCard overview={overview} />
            </div>
          ) : null}
          {overview ? <ActivityCard overview={overview} query={query} /> : null}
        </div>

        <aside className="dashboard__aside" aria-label="Operations details">
          {overview ? <RatingsCard overview={overview} /> : null}
          {overview ? <TopStopsCard overview={overview} query={query} /> : null}
          {context ? (
            <IncidentsCard
              sos={context.sos}
              reports={context.reports}
              lostFound={context.lostFound}
              query={query}
            />
          ) : null}
          <Card title="Signed in as" subtitle="Administrator account">
            <UserCard
              name={user?.displayName ?? 'Administrator'}
              email={user?.email ?? ''}
              role={user?.role ?? 'admin'}
            />
          </Card>
        </aside>
      </div>

      <p className="muted small">
        {updatedAt ? `Server time ${new Date(updatedAt).toLocaleTimeString()}` : 'Waiting for live data'}
        · data comes from the admin API
      </p>
    </div>
  );
}
