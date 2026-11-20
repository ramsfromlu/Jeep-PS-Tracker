import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { resolveApiBase, socketUrlFromApi } from './lib/config-helpers';

const extra = (Constants.expoConfig?.extra ?? {}) as { apiUrl?: string };
const configured = process.env.EXPO_PUBLIC_API_URL ?? extra.apiUrl ?? '';
const hostUri =
  Constants.expoConfig?.hostUri ??
  (Constants.expoGoConfig as { debuggerHost?: string } | undefined)?.debuggerHost ??
  null;

export const API_BASE_URL = resolveApiBase(configured, hostUri, Platform.OS);
export const SOCKET_URL = socketUrlFromApi(API_BASE_URL);
export const APP_VERSION = Constants.expoConfig?.version ?? '1.0.0';

export const EAS_PROJECT_ID =
  process.env.EXPO_PUBLIC_EAS_PROJECT_ID ??
  ((extra as { eas?: { projectId?: string } }).eas?.projectId ?? '');

export const LOCATION_BATCH_SIZE = 100;
export const MAX_QUEUED_POINTS = 500;


