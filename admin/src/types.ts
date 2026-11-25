export type Role = 'student' | 'driver' | 'admin';
export type DriverStatus = 'offline' | 'on_route' | 'full' | 'on_break';

export interface AdminUser {
  id: string;
  email: string;
  displayName: string;
  phone: string | null;
  role: Role;
  isActive: boolean;
  createdAt: string;
}

export interface AuthResponse {
  user: AdminUser;
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface RouteSummary {
  id: string;
  code: string;
  name: string;
  origin: string;
  destination: string;
  color: string;
  isActive: boolean;
}

export interface Stop {
  id: string;
  name: string;
  lat: number;
  lng: number;
  isActive: boolean;
  sequence?: number;
}

export interface Route extends RouteSummary {
  description: string | null;
  stops: Stop[];
  createdAt: string;
  updatedAt: string;
}

export interface Jeepney {
  id: string;
  plateNo: string;
  bodyNo: string | null;
  model: string | null;
  capacity: number;
  isActive: boolean;
  routeId: string | null;
  route: RouteSummary | null;
  assignedDriver?: {
    id: string;
    displayName: string;
    status: DriverStatus;
    isApproved: boolean;
  } | null;
}

export interface Driver {
  id: string;
  userId: string;
  displayName: string;
  email: string;
  phone: string | null;
  licenseNo: string | null;
  status: DriverStatus;
  isApproved: boolean;
  approvedAt: string | null;
  seatAvailability: number | null;
  lastSeenAt: string | null;
  dutyStartedAt: string | null;
  jeepney: Jeepney | null;
  createdAt: string;
}

export interface EtaInfo {
  distanceKm: number;
  etaMinutes: number;
  speedKmh: number;
  method: 'recent_average' | 'reported_speed' | 'default';
}

export interface LiveJeepney {
  jeepneyId: string;
  plateNo: string;
  bodyNo: string | null;
  capacity: number;
  driverId: string;
  driverUserId: string;
  driverName: string;
  driverStatus: DriverStatus;
  seatAvailability: number | null;
  routeId: string | null;
  routeCode: string | null;
  routeName: string | null;
  routeColor: string | null;
  lat: number;
  lng: number;
  speed: number | null;
  heading: number | null;
  accuracy: number | null;
  recordedAt: string;
  lastSeenAt: string | null;
  ageSeconds: number;
  isStale: boolean;
  distanceKm?: number;
  eta?: EtaInfo;
}

export interface SosAlert {
  id: string;
  driverId: string;
  driverName: string;
  driverUserId: string;
  jeepneyId: string;
  plateNo: string;
  routeId: string | null;
  routeName: string | null;
  lat: number | null;
  lng: number | null;
  message: string | null;
  status: 'active' | 'acknowledged' | 'resolved';
  acknowledgedAt: string | null;
  resolvedAt: string | null;
  createdAt: string;
}

export interface Report {
  id: string;
  reporterId: string;
  reporterName?: string;
  driverId: string | null;
  driverName?: string | null;
  jeepneyId: string | null;
  plateNo?: string | null;
  category: string;
  description: string;
  status: 'open' | 'reviewing' | 'resolved';
  adminNote: string | null;
  resolvedAt: string | null;
  createdAt: string;
}

export interface AdminStats {
  users: number;
  students: number;
  drivers: number;
  pendingDrivers: number;
  activeDrivers: number;
  jeepneys: number;
  routes: number;
  openReports: number;
  activeSos: number;
  tripsToday: number;
  dailyTrips: { day: string; total: number }[];
}

export interface AdminUserRow {
  id: string;
  email: string;
  displayName: string;
  phone: string | null;
  role: Role;
  isActive: boolean;
  createdAt: string;
  driverId: string | null;
  driverStatus: DriverStatus | null;
  driverApproved: boolean | null;
  plateNo: string | null;
}

export interface AdminTrip {
  id: string;
  driverId: string;
  driverName: string | null;
  jeepneyId: string;
  plateNo: string | null;
  routeId: string;
  routeName: string | null;
  routeCode: string | null;
  status: 'active' | 'completed';
  startedAt: string;
  endedAt: string | null;
  distanceKm: string | number | null;
  pointCount: number;
}

export interface RouteAnalyticsRow {
  route: {
    id: string;
    code: string;
    name: string;
    color: string;
    isActive: boolean;
  };
  activeJeepneys: number;
  completedTrips: number;
  avgDurationMinutes: number | null;
  avgDistanceKm: number | null;
  lastTripAt: string | null;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface NotificationItem {
  id: string;
  type: string;
  title: string;
  body: string;
  data: Record<string, unknown> | null;
  isRead: boolean;
  createdAt: string;
}

export interface FareRule {
  id: string;
  routeId: string;
  baseFare: string;
  perStopFare: string;
  studentDiscountPct: number;
  pwdDiscountPct: number;
  seniorDiscountPct: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Announcement {
  id: string;
  title: string;
  message: string;
  severity: 'info' | 'warning' | 'urgent';
  routeId: string | null;
  routeName: string | null;
  startsAt: string;
  endsAt: string;
  isActive: boolean;
  createdAt: string;
}

export interface LostFoundItem {
  id: string;
  reporterId: string;
  reporterName: string | null;
  routeId: string | null;
  routeName: string | null;
  routeCode: string | null;
  jeepneyId: string | null;
  plateNo: string | null;
  description: string;
  status: 'open' | 'claimed' | 'closed';
  response: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DemandAnalytics {
  hours: { hour: number; waiting: number }[];
  routes: {
    routeId: string | null;
    routeCode: string | null;
    routeName: string | null;
    waiting: number;
    trips: number;
  }[];
  crowd: { low: number; medium: number; high: number };
  openLostFound: number;
}

/** Period accepted by the read-only dashboard overview endpoint. */
export type AdminOverviewPeriod = 'today' | 'week' | 'month' | 'year';

export interface OverviewRouteRef {
  routeId: string;
  routeCode: string | null;
  routeName: string | null;
}

export interface OverviewActivity {
  id: string;
  type: 'trip' | 'sos' | 'report';
  at: string;
  status: string;
  title: string;
  detail: string;
  routeCode: string | null;
}

/** Shape of GET /admin/analytics/overview (inside the success envelope). */
export interface AdminOverview {
  period: AdminOverviewPeriod;
  range: { from: string; to: string };
  duty: {
    totalHours: number;
    byStatus: { status: DriverStatus; drivers: number; hours: number }[];
    byRoute: (OverviewRouteRef & { hours: number; trips: number })[];
  };
  trips: {
    total: number;
    byHour: { hour: number; trips: number }[];
    byDay: {
      day: string;
      total: number;
      byRoute: (OverviewRouteRef & { count: number })[];
    }[];
    byRoute: (OverviewRouteRef & { count: number })[];
  };
  topStops: {
    stopId: string;
    stopName: string;
    waiting: number;
    routeTrips: number;
    routes: string[];
  }[];
  ratings: { up: number; down: number; total: number; score: number | null };
  activity: OverviewActivity[];
}
