import { randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { closeDatabase, db } from './client';
import {
  conversations,
  drivers,
  jeepneys,
  messages,
  routeStops,
  routeSubscriptions,
  routes,
  stops,
  trips,
  users,
  favorites,
} from './schema';
import { hashPassword } from '../lib/password';

interface SeedUser {
  id: string;
  email: string;
  displayName: string;
  phone: string;
  role: 'student' | 'driver' | 'admin';
  password: string;
}

const seedUsers: SeedUser[] = [
  {
    id: randomUUID(),
    email: 'admin@jeep.ph',
    displayName: 'Barangay Admin',
    phone: '+63 917 000 0001',
    role: 'admin',
    password: 'Admin123!',
  },
  {
    id: randomUUID(),
    email: 'maria@student.ph',
    displayName: 'Maria Santos',
    phone: '+63 917 000 0002',
    role: 'student',
    password: 'Student123!',
  },
  {
    id: randomUUID(),
    email: 'jose@student.ph',
    displayName: 'Jose Reyes',
    phone: '+63 917 000 0003',
    role: 'student',
    password: 'Student123!',
  },
  {
    id: randomUUID(),
    email: 'mario.driver@jeep.ph',
    displayName: 'Mario Dela Cruz',
    phone: '+63 917 000 0004',
    role: 'driver',
    password: 'Driver123!',
  },
  {
    id: randomUUID(),
    email: 'lito.driver@jeep.ph',
    displayName: 'Lito Garcia',
    phone: '+63 917 000 0005',
    role: 'driver',
    password: 'Driver123!',
  },
  {
    id: randomUUID(),
    email: 'nico.driver@jeep.ph',
    displayName: 'Nico Ramos',
    phone: '+63 917 000 0006',
    role: 'driver',
    password: 'Driver123!',
  },
];

async function main(): Promise<void> {
  const [existingAdmin] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, 'admin@jeep.ph'))
    .limit(1);

  if (existingAdmin) {
    // eslint-disable-next-line no-console
    console.log('Seed data already present — skipping. Drop and recreate the DB to reseed.');
    await closeDatabase();
    return;
  }

  const passwordHashes = new Map<string, string>();
  for (const password of new Set(seedUsers.map((user) => user.password))) {
    passwordHashes.set(password, await hashPassword(password));
  }

  for (const user of seedUsers) {
    await db.insert(users).values({
      id: user.id,
      email: user.email,
      displayName: user.displayName,
      phone: user.phone,
      passwordHash: passwordHashes.get(user.password)!,
      role: user.role,
      isActive: true,
    });
  }

  const admin = seedUsers[0]!;
  const maria = seedUsers[1]!;
  const jose = seedUsers[2]!;
  const mario = seedUsers[3]!;
  const lito = seedUsers[4]!;
  const nico = seedUsers[5]!;

  const routeAId = randomUUID();
  const routeBId = randomUUID();
  await db.insert(routes).values([
    {
      id: routeAId,
      code: 'R1',
      name: 'PUP Main – Stop & Shop',
      description: 'Via Pureza and V. Mapa. The busiest student route in the morning.',
      origin: 'PUP Main Gate',
      destination: 'Stop & Shop',
      color: '#0F766E',
    },
    {
      id: routeBId,
      code: 'R2',
      name: 'PUP Main – Kalentong',
      description: 'Via Teresa Street and Kalentong market.',
      origin: 'PUP Main Gate',
      destination: 'Kalentong',
      color: '#B45309',
    },
  ]);

  const stopDefs = [
    { id: randomUUID(), name: 'PUP Main Gate', lat: 14.59775, lng: 121.01136 },
    { id: randomUUID(), name: 'Pureza', lat: 14.60134, lng: 121.00578 },
    { id: randomUUID(), name: 'V. Mapa', lat: 14.60446, lng: 121.01812 },
    { id: randomUUID(), name: 'Stop & Shop', lat: 14.60108, lng: 121.02286 },
    { id: randomUUID(), name: 'Teresa Street', lat: 14.6009, lng: 121.0157 },
    { id: randomUUID(), name: 'Kalentong', lat: 14.5994, lng: 121.0245 },
  ];
  await db.insert(stops).values(stopDefs);

  const stop = (name: string) => stopDefs.find((item) => item.name === name)!;
  const routeAStops = ['PUP Main Gate', 'Pureza', 'V. Mapa', 'Stop & Shop'];
  const routeBStops = ['PUP Main Gate', 'Teresa Street', 'Kalentong'];

  await db.insert(routeStops).values([
    ...routeAStops.map((name, index) => ({
      id: randomUUID(),
      routeId: routeAId,
      stopId: stop(name).id,
      sequence: index,
    })),
    ...routeBStops.map((name, index) => ({
      id: randomUUID(),
      routeId: routeBId,
      stopId: stop(name).id,
      sequence: index,
    })),
  ]);

  const jeepneyA1 = randomUUID();
  const jeepneyB1 = randomUUID();
  const jeepneyA2 = randomUUID();
  await db.insert(jeepneys).values([
    {
      id: jeepneyA1,
      plateNo: 'NCR 4821',
      bodyNo: 'A-01',
      model: 'Isuzu Elf',
      capacity: 18,
      routeId: routeAId,
      isActive: true,
    },
    {
      id: jeepneyB1,
      plateNo: 'NCR 5530',
      bodyNo: 'B-01',
      model: 'Mitsubishi Canter',
      capacity: 22,
      routeId: routeBId,
      isActive: true,
    },
    {
      id: jeepneyA2,
      plateNo: 'NCR 7712',
      bodyNo: 'A-02',
      model: 'Isuzu Elf',
      capacity: 18,
      routeId: routeAId,
      isActive: true,
    },
  ]);

  const driverMario = randomUUID();
  const driverLito = randomUUID();
  const driverNico = randomUUID();
  await db.insert(drivers).values([
    {
      id: driverMario,
      userId: mario.id,
      licenseNo: 'N01-23-456789',
      jeepneyId: jeepneyA1,
      status: 'offline',
      isApproved: true,
      approvedAt: new Date(),
      approvedBy: admin.id,
    },
    {
      id: driverLito,
      userId: lito.id,
      licenseNo: 'N02-34-567890',
      jeepneyId: jeepneyB1,
      status: 'offline',
      isApproved: true,
      approvedAt: new Date(),
      approvedBy: admin.id,
    },
    {
      id: driverNico,
      userId: nico.id,
      licenseNo: 'N03-45-678901',
      jeepneyId: jeepneyA2,
      status: 'offline',
      isApproved: false,
    },
  ]);

  await db.insert(routeSubscriptions).values({
    id: randomUUID(),
    studentId: maria.id,
    routeId: routeAId,
    notifyOnDuty: true,
  });
  await db.insert(favorites).values({
    id: randomUUID(),
    studentId: maria.id,
    routeId: routeAId,
  });

  const conversationId = randomUUID();
  await db.insert(conversations).values({
    id: conversationId,
    studentId: maria.id,
    driverId: driverMario,
    jeepneyId: jeepneyA1,
    routeId: routeAId,
    lastMessageAt: new Date(Date.now() - 45 * 60 * 1000),
    lastMessagePreview: 'Sige po, hintayin kita sa PUP gate.',
  });
  await db.insert(messages).values([
    {
      id: randomUUID(),
      conversationId,
      senderId: maria.id,
      body: 'Kuya, nasaan na po kayo?',
      status: 'read',
      deliveredAt: new Date(Date.now() - 50 * 60 * 1000),
      readAt: new Date(Date.now() - 49 * 60 * 1000),
      createdAt: new Date(Date.now() - 51 * 60 * 1000),
    },
    {
      id: randomUUID(),
      conversationId,
      senderId: mario.id,
      body: 'Malapit na po ako sa Pureza. Hintay lang po.',
      status: 'read',
      deliveredAt: new Date(Date.now() - 47 * 60 * 1000),
      readAt: new Date(Date.now() - 46 * 60 * 1000),
      createdAt: new Date(Date.now() - 47 * 60 * 1000),
    },
    {
      id: randomUUID(),
      conversationId,
      senderId: maria.id,
      body: 'Salamat po!',
      status: 'read',
      deliveredAt: new Date(Date.now() - 46 * 60 * 1000),
      readAt: new Date(Date.now() - 45 * 60 * 1000),
      createdAt: new Date(Date.now() - 46 * 60 * 1000),
    },
    {
      id: randomUUID(),
      conversationId,
      senderId: mario.id,
      body: 'Sige po, hintayin kita sa PUP gate.',
      status: 'read',
      deliveredAt: new Date(Date.now() - 45 * 60 * 1000),
      readAt: new Date(Date.now() - 44 * 60 * 1000),
      createdAt: new Date(Date.now() - 45 * 60 * 1000),
    },
  ]);

  const now = Date.now();
  await db.insert(trips).values([
    {
      id: randomUUID(),
      driverId: driverMario,
      jeepneyId: jeepneyA1,
      routeId: routeAId,
      status: 'completed',
      startedAt: new Date(now - 26 * 60 * 60 * 1000),
      endedAt: new Date(now - 26 * 60 * 60 * 1000 + 31 * 60 * 1000),
      distanceKm: 4.82,
      pointCount: 168,
    },
    {
      id: randomUUID(),
      driverId: driverMario,
      jeepneyId: jeepneyA1,
      routeId: routeAId,
      status: 'completed',
      startedAt: new Date(now - 50 * 60 * 60 * 1000),
      endedAt: new Date(now - 50 * 60 * 60 * 1000 + 27 * 60 * 1000),
      distanceKm: 4.65,
      pointCount: 142,
    },
    {
      id: randomUUID(),
      driverId: driverLito,
      jeepneyId: jeepneyB1,
      routeId: routeBId,
      status: 'completed',
      startedAt: new Date(now - 28 * 60 * 60 * 1000),
      endedAt: new Date(now - 28 * 60 * 60 * 1000 + 22 * 60 * 1000),
      distanceKm: 3.41,
      pointCount: 110,
    },
  ]);

  void jose;

  // eslint-disable-next-line no-console
  console.log(`
Seed complete.

Admin     admin@jeep.ph          Admin123!
Student   maria@student.ph       Student123!
Student   jose@student.ph        Student123!
Driver    mario.driver@jeep.ph   Driver123!  (approved, NCR 4821)
Driver    lito.driver@jeep.ph    Driver123!  (approved, NCR 5530)
Driver    nico.driver@jeep.ph    Driver123!  (pending approval, NCR 7712)

Drivers are offline by default. Log in as a driver and go on duty to share location.
`);
}

main()
  .catch((error) => {
    console.error('Seed failed', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeDatabase().catch(() => undefined);
  });
