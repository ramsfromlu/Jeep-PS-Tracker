import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { MAX_QUEUED_POINTS } from '../config';
import { api } from './api';
import { readJson, storageKeys, writeJson } from './storage';

export const DRIVER_LOCATION_TASK = 'jeep-driver-location';

export interface QueuedPoint {
  lat: number;
  lng: number;
  speed: number | null;
  heading: number | null;
  accuracy: number | null;
  recordedAt: string;
}

export type TrackingMode = 'background' | 'foreground' | 'off';

let foregroundSubscription: Location.LocationSubscription | null = null;
let currentMode: TrackingMode = 'off';
let queueLock: Promise<unknown> = Promise.resolve();
let syncing = false;

function toQueuedPoint(location: Location.LocationObject): QueuedPoint {
  return {
    lat: location.coords.latitude,
    lng: location.coords.longitude,
    speed:
      location.coords.speed !== null && location.coords.speed >= 0
        ? Math.round(location.coords.speed * 3.6 * 10) / 10
        : null,
    heading:
      location.coords.heading !== null && location.coords.heading >= 0
        ? Math.round(location.coords.heading)
        : null,
    accuracy:
      location.coords.accuracy !== null ? Math.round(location.coords.accuracy) : null,
    recordedAt: new Date(location.timestamp).toISOString(),
  };
}

async function readQueue(): Promise<QueuedPoint[]> {
  return readJson<QueuedPoint[]>(storageKeys.gpsQueue, []);
}

async function mutateQueue(mutator: (points: QueuedPoint[]) => QueuedPoint[]): Promise<QueuedPoint[]> {
  const next = await new Promise<QueuedPoint[]>((resolve) => {
    queueLock = queueLock
      .catch(() => undefined)
      .then(async () => {
        const current = await readQueue();
        const updated = mutator(current).slice(-MAX_QUEUED_POINTS);
        await writeJson(storageKeys.gpsQueue, updated);
        resolve(updated);
      });
  });
  return next;
}

export async function enqueuePoints(points: QueuedPoint[]): Promise<number> {
  if (points.length === 0) return getQueueCount();
  const updated = await mutateQueue((current) => [...current, ...points]);
  return updated.length;
}

export async function getQueueCount(): Promise<number> {
  return (await readQueue()).length;
}

export async function clearQueue(): Promise<void> {
  await writeJson(storageKeys.gpsQueue, []);
}

function withoutDuplicates(points: QueuedPoint[]): QueuedPoint[] {
  const seen = new Set<string>();
  return points.filter((point) => {
    const key = `${point.recordedAt}|${point.lat.toFixed(6)}|${point.lng.toFixed(6)}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/**
 * Upload queued points oldest-first. Points stay queued when the network or the
 * API is unavailable so a driver never loses a leg of their trip.
 */
export async function flushQueue(): Promise<number> {
  if (syncing) return 0;
  syncing = true;
  let uploaded = 0;
  try {
    const queued = withoutDuplicates(await readQueue());
    if (queued.length === 0) return 0;

    for (let offset = 0; offset < queued.length; offset += 100) {
      const chunk = queued.slice(offset, offset + 100);
      try {
        await api.locations.batch(chunk);
      } catch {
        break;
      }
      uploaded += chunk.length;
      const uploadedKeys = new Set(
        chunk.map((point) => `${point.recordedAt}|${point.lat.toFixed(6)}|${point.lng.toFixed(6)}`),
      );
      await mutateQueue((current) =>
        current.filter(
          (point) => !uploadedKeys.has(`${point.recordedAt}|${point.lat.toFixed(6)}|${point.lng.toFixed(6)}`),
        ),
      );
    }
    return uploaded;
  } finally {
    syncing = false;
  }
}

async function handleLocations(locations: Location.LocationObject[]): Promise<void> {
  const points = locations.map(toQueuedPoint);
  await enqueuePoints(points);
  await flushQueue();
}

if (!TaskManager.isTaskDefined(DRIVER_LOCATION_TASK)) {
  TaskManager.defineTask(DRIVER_LOCATION_TASK, async ({ data, error }) => {
    if (error) return;
    const payload = data as { locations?: Location.LocationObject[] } | undefined;
    if (!payload?.locations?.length) return;
    try {
      await handleLocations(payload.locations);
    } catch {
      // Points are already queued; the next foreground sync retries.
    }
  });
}

export interface TrackingResult {
  mode: TrackingMode;
  backgroundGranted: boolean;
}

export async function hasLocationPermission(): Promise<boolean> {
  const permission = await Location.getForegroundPermissionsAsync();
  return permission.status === 'granted';
}

export async function startTracking(): Promise<TrackingResult> {
  const foreground = await Location.requestForegroundPermissionsAsync();
  if (foreground.status !== 'granted') {
    throw new Error('LOCATION_PERMISSION_DENIED');
  }

  let backgroundGranted = false;
  try {
    const background = await Location.requestBackgroundPermissionsAsync();
    backgroundGranted = background.status === 'granted';
  } catch {
    backgroundGranted = false;
  }

  const started = await Location.hasStartedLocationUpdatesAsync(DRIVER_LOCATION_TASK);
  if (!started) {
    try {
      await Location.startLocationUpdatesAsync(DRIVER_LOCATION_TASK, {
        accuracy: Location.Accuracy.High,
        timeInterval: 10_000,
        distanceInterval: 20,
        deferredUpdatesInterval: 10_000,
        pausesUpdatesAutomatically: false,
        activityType: Location.ActivityType.AutomotiveNavigation,
        showsBackgroundLocationIndicator: true,
        foregroundService: {
          notificationTitle: 'Jeep PS Tracker · On duty',
          notificationBody: 'Sharing your live location with students. Tap to open.',
          notificationColor: '#14b8a6',
          killServiceOnDestroy: false,
        },
      });
      currentMode = 'background';
      return { mode: currentMode, backgroundGranted };
    } catch {
      // Fall back to updates while the app is open.
    }
  } else {
    currentMode = 'background';
    return { mode: currentMode, backgroundGranted };
  }

  if (!foregroundSubscription) {
    foregroundSubscription = await Location.watchPositionAsync(
      {
        accuracy: Location.Accuracy.High,
        timeInterval: 10_000,
        distanceInterval: 20,
      },
      (location) => {
        void handleLocations([location]);
      },
    );
  }
  currentMode = 'foreground';
  return { mode: currentMode, backgroundGranted: false };
}

export async function stopTracking(): Promise<void> {
  foregroundSubscription?.remove();
  foregroundSubscription = null;
  try {
    const started = await Location.hasStartedLocationUpdatesAsync(DRIVER_LOCATION_TASK);
    if (started) await Location.stopLocationUpdatesAsync(DRIVER_LOCATION_TASK);
  } catch {
    // Nothing to stop.
  }
  currentMode = 'off';
}

export async function isTracking(): Promise<boolean> {
  try {
    return await Location.hasStartedLocationUpdatesAsync(DRIVER_LOCATION_TASK);
  } catch {
    return false;
  }
}

export function getTrackingMode(): TrackingMode {
  return currentMode;
}

export async function getLastKnownPoint(): Promise<QueuedPoint | null> {
  const points = await readQueue();
  return points.length > 0 ? (points[points.length - 1] ?? null) : null;
}


