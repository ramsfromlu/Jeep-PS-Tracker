import { sql } from 'drizzle-orm';
import {
  bigint,
  boolean,
  datetime,
  decimal,
  index,
  int,
  json,
  mysqlEnum,
  mysqlTable,
  text,
  uniqueIndex,
  varchar,
} from 'drizzle-orm/mysql-core';

const createdAt = () =>
  datetime('created_at', { fsp: 3 })
    .notNull()
    .default(sql`CURRENT_TIMESTAMP(3)`);

const updatedAt = () =>
  datetime('updated_at', { fsp: 3 })
    .notNull()
    .default(sql`CURRENT_TIMESTAMP(3)`)
    .$onUpdateFn(() => new Date());

const coordinate = (name: string) => decimal(name, { precision: 10, scale: 7, mode: 'number' });

export const users = mysqlTable(
  'users',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    email: varchar('email', { length: 255 }).notNull(),
    phone: varchar('phone', { length: 32 }),
    displayName: varchar('display_name', { length: 120 }).notNull(),
    passwordHash: varchar('password_hash', { length: 255 }).notNull(),
    role: mysqlEnum('role', ['student', 'driver', 'admin']).notNull(),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [uniqueIndex('users_email_uq').on(table.email), index('users_role_idx').on(table.role)],
);

export const refreshTokens = mysqlTable(
  'refresh_tokens',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    userId: varchar('user_id', { length: 36 })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    tokenHash: varchar('token_hash', { length: 64 }).notNull(),
    userAgent: varchar('user_agent', { length: 255 }),
    expiresAt: datetime('expires_at', { fsp: 3 }).notNull(),
    revokedAt: datetime('revoked_at', { fsp: 3 }),
    replacedById: varchar('replaced_by_id', { length: 36 }),
    createdAt: createdAt(),
  },
  (table) => [
    uniqueIndex('refresh_tokens_hash_uq').on(table.tokenHash),
    index('refresh_tokens_user_idx').on(table.userId, table.expiresAt),
  ],
);

export const routes = mysqlTable(
  'routes',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    code: varchar('code', { length: 32 }).notNull(),
    name: varchar('name', { length: 160 }).notNull(),
    description: varchar('description', { length: 500 }),
    origin: varchar('origin', { length: 160 }).notNull(),
    destination: varchar('destination', { length: 160 }).notNull(),
    color: varchar('color', { length: 16 }).notNull().default('#0F766E'),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    uniqueIndex('routes_code_uq').on(table.code),
    index('routes_active_idx').on(table.isActive),
  ],
);

export const stops = mysqlTable(
  'stops',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    name: varchar('name', { length: 160 }).notNull(),
    lat: coordinate('lat').notNull(),
    lng: coordinate('lng').notNull(),
    isActive: boolean('is_active').notNull().default(true),
    deletedAt: datetime('deleted_at', { fsp: 3 }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    index('stops_coords_idx').on(table.lat, table.lng),
    index('stops_deleted_idx').on(table.deletedAt),
  ],
);

export const jeepneys = mysqlTable(
  'jeepneys',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    plateNo: varchar('plate_no', { length: 32 }).notNull(),
    bodyNo: varchar('body_no', { length: 32 }),
    model: varchar('model', { length: 80 }),
    capacity: int('capacity').notNull().default(18),
    routeId: varchar('route_id', { length: 36 }).references(() => routes.id, {
      onDelete: 'set null',
    }),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    uniqueIndex('jeepneys_plate_uq').on(table.plateNo),
    index('jeepneys_route_idx').on(table.routeId),
    index('jeepneys_active_idx').on(table.isActive),
  ],
);

export const drivers = mysqlTable(
  'drivers',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    userId: varchar('user_id', { length: 36 })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    licenseNo: varchar('license_no', { length: 64 }),
    jeepneyId: varchar('jeepney_id', { length: 36 }).references(() => jeepneys.id, {
      onDelete: 'set null',
    }),
    status: mysqlEnum('status', ['offline', 'on_route', 'full', 'on_break'])
      .notNull()
      .default('offline'),
    isApproved: boolean('is_approved').notNull().default(false),
    approvedAt: datetime('approved_at', { fsp: 3 }),
    approvedBy: varchar('approved_by', { length: 36 }).references(() => users.id, {
      onDelete: 'set null',
    }),
    lastSeenAt: datetime('last_seen_at', { fsp: 3 }),
    dutyStartedAt: datetime('duty_started_at', { fsp: 3 }),
    seatAvailability: int('seat_availability'),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    uniqueIndex('drivers_user_uq').on(table.userId),
    uniqueIndex('drivers_jeepney_uq').on(table.jeepneyId),
    index('drivers_status_seen_idx').on(table.status, table.lastSeenAt),
    index('drivers_approved_idx').on(table.isApproved),
  ],
);

export const routeStops = mysqlTable(
  'route_stops',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    routeId: varchar('route_id', { length: 36 })
      .notNull()
      .references(() => routes.id, { onDelete: 'cascade' }),
    stopId: varchar('stop_id', { length: 36 })
      .notNull()
      .references(() => stops.id, { onDelete: 'cascade' }),
    sequence: int('sequence').notNull(),
  },
  (table) => [
    uniqueIndex('route_stops_route_stop_uq').on(table.routeId, table.stopId),
    uniqueIndex('route_stops_route_seq_uq').on(table.routeId, table.sequence),
    index('route_stops_stop_idx').on(table.stopId),
  ],
);

export const latestLocations = mysqlTable(
  'latest_locations',
  {
    jeepneyId: varchar('jeepney_id', { length: 36 })
      .primaryKey()
      .references(() => jeepneys.id, { onDelete: 'cascade' }),
    driverId: varchar('driver_id', { length: 36 })
      .notNull()
      .references(() => drivers.id, { onDelete: 'cascade' }),
    routeId: varchar('route_id', { length: 36 }).references(() => routes.id, {
      onDelete: 'set null',
    }),
    lat: coordinate('lat').notNull(),
    lng: coordinate('lng').notNull(),
    speed: decimal('speed', { precision: 6, scale: 2, mode: 'number' }),
    heading: decimal('heading', { precision: 5, scale: 1, mode: 'number' }),
    accuracy: decimal('accuracy', { precision: 7, scale: 2, mode: 'number' }),
    recordedAt: datetime('recorded_at', { fsp: 3 }).notNull(),
    updatedAt: updatedAt(),
  },
  (table) => [
    index('latest_route_idx').on(table.routeId),
    index('latest_route_updated_idx').on(table.routeId, table.updatedAt),
    index('latest_driver_idx').on(table.driverId),
    index('latest_updated_idx').on(table.updatedAt),
  ],
);

export const locationHistory = mysqlTable(
  'location_history',
  {
    id: bigint('id', { mode: 'number', unsigned: true }).autoincrement().primaryKey(),
    jeepneyId: varchar('jeepney_id', { length: 36 })
      .notNull()
      .references(() => jeepneys.id, { onDelete: 'cascade' }),
    driverId: varchar('driver_id', { length: 36 })
      .notNull()
      .references(() => drivers.id, { onDelete: 'cascade' }),
    routeId: varchar('route_id', { length: 36 }).references(() => routes.id, {
      onDelete: 'set null',
    }),
    lat: coordinate('lat').notNull(),
    lng: coordinate('lng').notNull(),
    speed: decimal('speed', { precision: 6, scale: 2, mode: 'number' }),
    heading: decimal('heading', { precision: 5, scale: 1, mode: 'number' }),
    accuracy: decimal('accuracy', { precision: 7, scale: 2, mode: 'number' }),
    recordedAt: datetime('recorded_at', { fsp: 3 }).notNull(),
    createdAt: createdAt(),
  },
  (table) => [
    index('history_jeepney_time_idx').on(table.jeepneyId, table.recordedAt),
    index('history_driver_time_idx').on(table.driverId, table.recordedAt),
    index('history_time_idx').on(table.recordedAt),
    index('history_route_time_idx').on(table.routeId, table.recordedAt),
  ],
);

export const conversations = mysqlTable(
  'conversations',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    studentId: varchar('student_id', { length: 36 })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    driverId: varchar('driver_id', { length: 36 })
      .notNull()
      .references(() => drivers.id, { onDelete: 'cascade' }),
    jeepneyId: varchar('jeepney_id', { length: 36 }).references(() => jeepneys.id, {
      onDelete: 'set null',
    }),
    routeId: varchar('route_id', { length: 36 }).references(() => routes.id, {
      onDelete: 'set null',
    }),
    lastMessageAt: datetime('last_message_at', { fsp: 3 }),
    lastMessagePreview: varchar('last_message_preview', { length: 160 }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    uniqueIndex('conversations_pair_uq').on(table.studentId, table.driverId),
    index('conversations_student_idx').on(table.studentId, table.lastMessageAt),
    index('conversations_driver_idx').on(table.driverId, table.lastMessageAt),
  ],
);

export const messages = mysqlTable(
  'messages',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    conversationId: varchar('conversation_id', { length: 36 })
      .notNull()
      .references(() => conversations.id, { onDelete: 'cascade' }),
    senderId: varchar('sender_id', { length: 36 })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    body: text('body').notNull(),
    status: mysqlEnum('status', ['sent', 'delivered', 'read']).notNull().default('sent'),
    deliveredAt: datetime('delivered_at', { fsp: 3 }),
    readAt: datetime('read_at', { fsp: 3 }),
    createdAt: createdAt(),
  },
  (table) => [
    index('messages_conversation_time_idx').on(table.conversationId, table.createdAt),
    index('messages_sender_time_idx').on(table.senderId, table.createdAt),
    index('messages_status_idx').on(table.status),
  ],
);

export const favorites = mysqlTable(
  'favorites',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    studentId: varchar('student_id', { length: 36 })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    routeId: varchar('route_id', { length: 36 }).references(() => routes.id, {
      onDelete: 'cascade',
    }),
    jeepneyId: varchar('jeepney_id', { length: 36 }).references(() => jeepneys.id, {
      onDelete: 'cascade',
    }),
    createdAt: createdAt(),
  },
  (table) => [
    index('favorites_student_idx').on(table.studentId),
    uniqueIndex('favorites_student_route_uq').on(table.studentId, table.routeId),
    uniqueIndex('favorites_student_jeepney_uq').on(table.studentId, table.jeepneyId),
  ],
);

export const routeSubscriptions = mysqlTable(
  'route_subscriptions',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    studentId: varchar('student_id', { length: 36 })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    routeId: varchar('route_id', { length: 36 })
      .notNull()
      .references(() => routes.id, { onDelete: 'cascade' }),
    notifyOnDuty: boolean('notify_on_duty').notNull().default(true),
    createdAt: createdAt(),
  },
  (table) => [uniqueIndex('route_subs_student_route_uq').on(table.studentId, table.routeId)],
);

export const stopAlerts = mysqlTable(
  'stop_alerts',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    studentId: varchar('student_id', { length: 36 })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    routeId: varchar('route_id', { length: 36 })
      .notNull()
      .references(() => routes.id, { onDelete: 'cascade' }),
    stopId: varchar('stop_id', { length: 36 })
      .notNull()
      .references(() => stops.id, { onDelete: 'cascade' }),
    radiusMeters: int('radius_meters').notNull().default(600),
    lastNotifiedAt: datetime('last_notified_at', { fsp: 3 }),
    createdAt: createdAt(),
  },
  (table) => [
    uniqueIndex('stop_alerts_student_stop_uq').on(table.studentId, table.routeId, table.stopId),
    index('stop_alerts_route_stop_idx').on(table.routeId, table.stopId),
  ],
);

export const trips = mysqlTable(
  'trips',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    driverId: varchar('driver_id', { length: 36 })
      .notNull()
      .references(() => drivers.id, { onDelete: 'cascade' }),
    jeepneyId: varchar('jeepney_id', { length: 36 })
      .notNull()
      .references(() => jeepneys.id, { onDelete: 'cascade' }),
    routeId: varchar('route_id', { length: 36 }).references(() => routes.id, {
      onDelete: 'set null',
    }),
    status: mysqlEnum('status', ['active', 'completed']).notNull().default('active'),
    startedAt: datetime('started_at', { fsp: 3 }).notNull(),
    endedAt: datetime('ended_at', { fsp: 3 }),
    distanceKm: decimal('distance_km', { precision: 10, scale: 2, mode: 'number' })
      .notNull()
      .default(0),
    pointCount: int('point_count').notNull().default(0),
    createdAt: createdAt(),
  },
  (table) => [
    index('trips_driver_time_idx').on(table.driverId, table.startedAt),
    index('trips_route_time_idx').on(table.routeId, table.startedAt),
    index('trips_status_idx').on(table.status),
  ],
);

export const reports = mysqlTable(
  'reports',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    reporterId: varchar('reporter_id', { length: 36 })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    driverId: varchar('driver_id', { length: 36 }).references(() => drivers.id, {
      onDelete: 'set null',
    }),
    jeepneyId: varchar('jeepney_id', { length: 36 }).references(() => jeepneys.id, {
      onDelete: 'set null',
    }),
    category: mysqlEnum('category', [
      'driver_behavior',
      'overcharging',
      'no_show',
      'app_issue',
      'other',
    ]).notNull(),
    description: text('description').notNull(),
    status: mysqlEnum('status', ['open', 'reviewing', 'resolved']).notNull().default('open'),
    adminNote: text('admin_note'),
    createdAt: createdAt(),
    resolvedAt: datetime('resolved_at', { fsp: 3 }),
  },
  (table) => [
    index('reports_status_idx').on(table.status),
    index('reports_reporter_idx').on(table.reporterId, table.createdAt),
  ],
);

export const sosAlerts = mysqlTable(
  'sos_alerts',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    driverId: varchar('driver_id', { length: 36 })
      .notNull()
      .references(() => drivers.id, { onDelete: 'cascade' }),
    jeepneyId: varchar('jeepney_id', { length: 36 })
      .notNull()
      .references(() => jeepneys.id, { onDelete: 'cascade' }),
    routeId: varchar('route_id', { length: 36 }).references(() => routes.id, {
      onDelete: 'set null',
    }),
    lat: coordinate('lat'),
    lng: coordinate('lng'),
    message: varchar('message', { length: 500 }),
    status: mysqlEnum('status', ['active', 'acknowledged', 'resolved'])
      .notNull()
      .default('active'),
    acknowledgedBy: varchar('acknowledged_by', { length: 36 }).references(() => users.id, {
      onDelete: 'set null',
    }),
    acknowledgedAt: datetime('acknowledged_at', { fsp: 3 }),
    resolvedAt: datetime('resolved_at', { fsp: 3 }),
    createdAt: createdAt(),
  },
  (table) => [
    index('sos_status_time_idx').on(table.status, table.createdAt),
    index('sos_driver_idx').on(table.driverId),
  ],
);

export const notificationTokens = mysqlTable(
  'notification_tokens',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    userId: varchar('user_id', { length: 36 })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    expoToken: varchar('expo_token', { length: 255 }).notNull(),
    platform: mysqlEnum('platform', ['android', 'ios']).notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    uniqueIndex('notification_tokens_token_uq').on(table.expoToken),
    index('notification_tokens_user_idx').on(table.userId),
  ],
);

export const notifications = mysqlTable(
  'notifications',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    userId: varchar('user_id', { length: 36 })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    type: varchar('type', { length: 50 }).notNull(),
    title: varchar('title', { length: 160 }).notNull(),
    body: varchar('body', { length: 500 }).notNull(),
    data: json('data').$type<Record<string, unknown>>(),
    readAt: datetime('read_at', { fsp: 3 }),
    createdAt: createdAt(),
  },
  (table) => [index('notifications_user_time_idx').on(table.userId, table.createdAt)],
);

export const announcements = mysqlTable(
  'announcements',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    title: varchar('title', { length: 160 }).notNull(),
    message: text('message').notNull(),
    severity: mysqlEnum('severity', ['info', 'warning', 'urgent']).notNull().default('info'),
    routeId: varchar('route_id', { length: 36 }).references(() => routes.id, { onDelete: 'set null' }),
    startsAt: datetime('starts_at', { fsp: 3 }).notNull(),
    endsAt: datetime('ends_at', { fsp: 3 }).notNull(),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    index('announcements_active_idx').on(table.isActive, table.startsAt, table.endsAt),
    index('announcements_route_idx').on(table.routeId),
  ],
);

export const announcementReads = mysqlTable(
  'announcement_reads',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    announcementId: varchar('announcement_id', { length: 36 })
      .notNull()
      .references(() => announcements.id, { onDelete: 'cascade' }),
    userId: varchar('user_id', { length: 36 })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    readAt: datetime('read_at', { fsp: 3 }).notNull(),
  },
  (table) => [
    index('announcement_reads_user_idx').on(table.userId),
    uniqueIndex('announcement_reads_unique').on(table.announcementId, table.userId),
  ],
);

export const shareLinks = mysqlTable(
  'share_links',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    token: varchar('token', { length: 64 }).notNull().unique(),
    studentId: varchar('student_id', { length: 36 })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    jeepneyId: varchar('jeepney_id', { length: 36 }).references(() => jeepneys.id, { onDelete: 'set null' }),
    routeId: varchar('route_id', { length: 36 }).references(() => routes.id, { onDelete: 'set null' }),
    expiresAt: datetime('expires_at', { fsp: 3 }).notNull(),
    revokedAt: datetime('revoked_at', { fsp: 3 }),
    createdAt: createdAt(),
  },
  (table) => [
    index('share_links_token_idx').on(table.token),
    index('share_links_student_idx').on(table.studentId),
    index('share_links_expires_idx').on(table.expiresAt),
  ],
);

export const driverRatings = mysqlTable(
  'driver_ratings',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    driverId: varchar('driver_id', { length: 36 })
      .notNull()
      .references(() => drivers.id, { onDelete: 'cascade' }),
    studentId: varchar('student_id', { length: 36 })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    tripId: varchar('trip_id', { length: 36 }).references(() => trips.id, { onDelete: 'set null' }),
    rating: mysqlEnum('rating', ['up', 'down']).notNull(),
    comment: varchar('comment', { length: 280 }),
    createdAt: createdAt(),
  },
  (table) => [
    index('driver_ratings_driver_idx').on(table.driverId),
    index('driver_ratings_student_idx').on(table.studentId),
  ],
);

export const crowdReports = mysqlTable(
  'crowd_reports',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    jeepneyId: varchar('jeepney_id', { length: 36 })
      .notNull()
      .references(() => jeepneys.id, { onDelete: 'cascade' }),
    reporterId: varchar('reporter_id', { length: 36 })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    level: mysqlEnum('level', ['low', 'medium', 'high']).notNull(),
    createdAt: createdAt(),
  },
  (table) => [
    index('crowd_reports_jeepney_idx').on(table.jeepneyId),
    index('crowd_reports_created_idx').on(table.createdAt),
  ],
);

export const reminderPreferences = mysqlTable(
  'reminder_preferences',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    userId: varchar('user_id', { length: 36 })
      .notNull()
      .unique()
      .references(() => users.id, { onDelete: 'cascade' }),
    enabled: boolean('enabled').notNull().default(true),
    timeLocal: varchar('time_local', { length: 5 }).notNull().default('07:00'),
    daysOfWeek: varchar('days_of_week', { length: 20 }).notNull().default('1,2,3,4,5'),
    lastSentOn: varchar('last_sent_on', { length: 10 }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [index('reminder_preferences_enabled_idx').on(table.enabled)],
);

export const fareRules = mysqlTable(
  'fare_rules',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    routeId: varchar('route_id', { length: 36 })
      .notNull()
      .references(() => routes.id, { onDelete: 'cascade' }),
    baseFare: decimal('base_fare', { precision: 8, scale: 2 }).notNull(),
    perStopFare: decimal('per_stop_fare', { precision: 8, scale: 2 }).notNull().default('0'),
    studentDiscountPct: int('student_discount_pct').notNull().default(20),
    pwdDiscountPct: int('pwd_discount_pct').notNull().default(20),
    seniorDiscountPct: int('senior_discount_pct').notNull().default(20),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [index('fare_rules_route_idx').on(table.routeId)],
);

export const lostFound = mysqlTable(
  'lost_found',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    reporterId: varchar('reporter_id', { length: 36 })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    routeId: varchar('route_id', { length: 36 }).references(() => routes.id, { onDelete: 'set null' }),
    jeepneyId: varchar('jeepney_id', { length: 36 }).references(() => jeepneys.id, { onDelete: 'set null' }),
    description: text('description').notNull(),
    status: mysqlEnum('status', ['open', 'claimed', 'closed']).notNull().default('open'),
    response: text('response'),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [index('lost_found_status_idx').on(table.status), index('lost_found_reporter_idx').on(table.reporterId)],
);

export const waitingRequests = mysqlTable(
  'waiting_requests',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    studentId: varchar('student_id', { length: 36 })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    routeId: varchar('route_id', { length: 36 })
      .notNull()
      .references(() => routes.id, { onDelete: 'cascade' }),
    stopId: varchar('stop_id', { length: 36 })
      .notNull()
      .references(() => stops.id, { onDelete: 'cascade' }),
    expiresAt: datetime('expires_at', { fsp: 3 }).notNull(),
    cancelledAt: datetime('cancelled_at', { fsp: 3 }),
    createdAt: createdAt(),
  },
  (table) => [
    index('waiting_requests_student_idx').on(table.studentId),
    index('waiting_requests_route_stop_idx').on(table.routeId, table.stopId),
    index('waiting_requests_expires_idx').on(table.expiresAt),
  ],
);

export type User = typeof users.$inferSelect;
export type Driver = typeof drivers.$inferSelect;
export type Jeepney = typeof jeepneys.$inferSelect;
export type Route = typeof routes.$inferSelect;
export type Stop = typeof stops.$inferSelect;
export type LatestLocation = typeof latestLocations.$inferSelect;
export type LocationHistoryRow = typeof locationHistory.$inferSelect;
export type Conversation = typeof conversations.$inferSelect;
export type Message = typeof messages.$inferSelect;
export type Trip = typeof trips.$inferSelect;
export type Report = typeof reports.$inferSelect;
export type SosAlert = typeof sosAlerts.$inferSelect;
