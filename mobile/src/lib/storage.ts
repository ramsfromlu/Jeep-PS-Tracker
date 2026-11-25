import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

let secureAvailable: boolean | null = null;

async function canUseSecureStore(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  if (secureAvailable !== null) return secureAvailable;
  try {
    secureAvailable = await SecureStore.isAvailableAsync();
  } catch {
    secureAvailable = false;
  }
  return secureAvailable;
}

export async function getSecret(key: string): Promise<string | null> {
  if (await canUseSecureStore()) {
    try {
      return await SecureStore.getItemAsync(key);
    } catch {
      // Fall through to AsyncStorage.
    }
  }
  return AsyncStorage.getItem(key);
}

export async function setSecret(key: string, value: string): Promise<void> {
  if (await canUseSecureStore()) {
    try {
      await SecureStore.setItemAsync(key, value, {
        keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
      });
      return;
    } catch {
      // Fall through to AsyncStorage.
    }
  }
  await AsyncStorage.setItem(key, value);
}

export async function deleteSecret(key: string): Promise<void> {
  if (await canUseSecureStore()) {
    try {
      await SecureStore.deleteItemAsync(key);
    } catch {
      // Fall through to AsyncStorage.
    }
  }
  await AsyncStorage.removeItem(key);
}

export async function readJson<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export async function writeJson(key: string, value: unknown): Promise<void> {
  await AsyncStorage.setItem(key, JSON.stringify(value));
}

export const storageKeys = {
  accessToken: 'jeep.auth.access',
  refreshToken: 'jeep.auth.refresh',
  cachedUser: 'jeep.auth.user',
  gpsQueue: 'jeep.gps.queue',
  pushToken: 'jeep.push.token',
  pushPrompted: 'jeep.push.prompted',
  dataSaver: 'jeep.settings.dataSaver',
  mapIntroSeen: 'jeep.settings.mapIntroSeen',
} as const;


