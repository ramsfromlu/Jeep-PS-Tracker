export type Role = 'student' | 'driver' | 'admin';
export type DriverStatus = 'offline' | 'on_route' | 'full' | 'on_break';
export type MessageStatus = 'sending' | 'sent' | 'delivered' | 'read' | 'failed';
export type ReportStatus = 'open' | 'reviewing' | 'resolved';
export type TripStatus = 'active' | 'completed';

export interface User {
  id: string;
  email: string;
  phone: string | null;
  displayName: string;
  role: Role;
  isActive: boolean;
  createdAt: string;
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

export interface JeepneySummary {
  id: string;
  plateNo: string;
  bodyNo: string | null;
  routeId: string | null;
  isActive: boolean;
  route?: RouteSummary | null;
  isOnDuty?: boolean;
}

export interface Jeepney extends JeepneySummary {
  model: string | null;
  capacity: number;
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

export interface PublicDriver {
  id: string;
  displayName: string;
  status: DriverStatus;
  isApproved: boolean;
  seatAvailability: number | null;
  lastSeenAt: string | null;
  jeepney: Jeepney | null;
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

export interface TypicalTrip {
  routeId: string;
  tripCount: number;
  avgDurationMinutes: number | null;
  avgDistanceKm: number | null;
  lastTripAt: string | null;
}

export interface RouteLive {
  route: Route;
  jeepneys: LiveJeepney[];
  selectedStop: (Stop & { id: string }) | null;
  typicalTrip: TypicalTrip | null;
  serverTime: string;
}

export interface NearbyResult {
  target: { lat: number; lng: number; stopId?: string; stopName?: string };
  items: LiveJeepney[];
}

export interface Counterpart {
  userId: string;
  displayName: string;
  role: 'student' | 'driver';
  driverId?: string;
  plateNo?: string | null;
}

export interface Conversation {
  id: string;
  counterpart: Counterpart;
  driverId: string;
  jeepneyId: string | null;
  routeId: string | null;
  lastMessageAt: string | null;
  lastMessagePreview: string | null;
  unreadCount: number;
  createdAt: string;
}

export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  body: string;
  status: MessageStatus;
  deliveredAt: string | null;
  readAt: string | null;
  createdAt: string;
  pending?: boolean;
}

export interface ChatMessagePayload {
  message: Message;
  conversation?: Conversation;
}

export interface MessageStatusPayload {
  conversationId: string;
  messageIds: string[];
  status: 'delivered' | 'read';
  at: string;
}

export interface FavoriteRoute {
  id: string;
  code: string;
  name: string;
  color: string;
  origin: string;
  destination: string;
  isActive: boolean;
  activeJeepneys: number;
  isActiveNow: boolean;
}

export interface FavoriteJeepney {
  id: string;
  plateNo: string;
  bodyNo: string | null;
  routeId: string | null;
  isActive: boolean;
  isOnDuty: boolean;
}

export interface FavoriteItem {
  id: string;
  type: 'route' | 'jeepney';
  createdAt: string;
  route: FavoriteRoute | null;
  jeepney: FavoriteJeepney | null;
}

export interface RouteSubscription {
  id: string;
  routeId: string;
  routeCode: string;
  routeName: string;
  routeColor: string;
  notifyOnDuty: boolean;
  isActiveNow: boolean;
  activeJeepneys: number;
  createdAt: string;
}

export interface StopAlert {
  id: string;
  routeId: string;
  routeName: string;
  stopId: string;
  stopName: string;
  radiusMeters: number;
  lastNotifiedAt: string | null;
  createdAt: string;
}

export interface AppNotification {
  id: string;
  type: string;
  title: string;
  body: string;
  data: Record<string, unknown> | null;
  isRead: boolean;
  readAt: string | null;
  createdAt: string;
}

export interface TripRouteRef {
  id: string;
  code: string;
  name: string;
  color: string;
}

export interface TripJeepneyRef {
  id: string;
  plateNo: string;
  bodyNo: string | null;
}

export interface Trip {
  id: string;
  driverId: string;
  jeepneyId: string;
  routeId: string;
  status: TripStatus;
  startedAt: string;
  endedAt: string | null;
  distanceKm: number | null;
  pointCount: number;
  createdAt: string;
  route: TripRouteRef | null;
  jeepney: TripJeepneyRef | null;
}

export interface Report {
  id: string;
  reporterId: string;
  reporterName?: string | null;
  driverId: string | null;
  driverName?: string | null;
  jeepneyId: string | null;
  plateNo?: string | null;
  category: string;
  description: string;
  status: ReportStatus;
  adminNote: string | null;
  resolvedAt: string | null;
  createdAt: string;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface AuthSession {
  user: User;
  driver: Driver | null;
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface SessionMe {
  user: User;
  driver: Driver | null;
  activeTrip: Trip | null;
}

export interface DriverMe {
  driver: Driver;
  activeTrip: Trip | null;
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

export interface NotificationList {
  items: AppNotification[];
}

export interface MessageList {
  items: Message[];
  hasMore: boolean;
}

export type DutyStatus = Exclude<DriverStatus, never>;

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

export interface Announcement {
  id: string;
  title: string;
  message: string;
  severity: 'info' | 'warning' | 'urgent';
  routeId: string | null;
  routeName: string | null;
  startsAt: string;
  endsAt: string;
  isRead: boolean;
  createdAt: string;
}

export interface DriverDaySummary {
  date: string;
  driverId: string;
  driverName: string;
  jeepney: { id: string; plateNo: string; bodyNo: string | null } | null;
  trips: number;
  completedTrips: number;
  activeTrips: number;
  distanceKm: number;
  activeMinutes: number;
  ratings: { up: number; down: number; total: number };
  routes: Array<{ routeId: string; routeCode: string | null; routeName: string | null; trips: number }>;
}

export interface DutyInput {
  status: DriverStatus;
  jeepneyId?: string;
  seatAvailability?: number | null;
}


