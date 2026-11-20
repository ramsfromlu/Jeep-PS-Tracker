import { Platform } from 'react-native';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { EAS_PROJECT_ID } from '../config';
import { api } from './api';
import { readJson, storageKeys, writeJson } from './storage';

export type PushStatus = 'registered' | 'denied' | 'unsupported' | 'error';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

async function ensureAndroidChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync('default', {
    name: 'Jeep PS Tracker',
    importance: Notifications.AndroidImportance.HIGH,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: '#14b8a6',
    sound: 'default',
  });
}

export async function getPushPermission(): Promise<'granted' | 'denied' | 'undetermined'> {
  const permission = await Notifications.getPermissionsAsync();
  if (permission.granted) return 'granted';
  if (permission.canAskAgain) return 'undetermined';
  return 'denied';
}

export async function registerPushToken(options: { requestPermission?: boolean } = {}): Promise<PushStatus> {
  if (!Device.isDevice) return 'unsupported';
  if (!EAS_PROJECT_ID) return 'unsupported';

  try {
    await ensureAndroidChannel();
    const current = await Notifications.getPermissionsAsync();
    let granted = current.granted;
    if (!granted && current.canAskAgain && options.requestPermission !== false) {
      const requested = await Notifications.requestPermissionsAsync();
      granted = requested.granted;
    }
    if (!granted) return 'denied';

    const token = (await Notifications.getExpoPushTokenAsync({ projectId: EAS_PROJECT_ID })).data;
    const previous = await readJson<string | null>(storageKeys.pushToken, null);
    if (previous && previous !== token) {
      try {
        await api.notifications.removeToken(previous);
      } catch {
        // The old token may already be gone.
      }
    }
    await api.notifications.registerToken(
      token,
      Platform.OS === 'ios' ? 'ios' : 'android',
    );
    await writeJson(storageKeys.pushToken, token);
    return 'registered';
  } catch {
    return 'error';
  }
}

export async function unregisterPushToken(): Promise<void> {
  const token = await readJson<string | null>(storageKeys.pushToken, null);
  if (!token) return;
  try {
    await api.notifications.removeToken(token);
  } catch {
    // Best effort.
  }
  await writeJson(storageKeys.pushToken, null);
}


