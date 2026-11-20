import { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import * as Notifications from 'expo-notifications';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { ThemeProvider } from './theme/ThemeProvider';
import { I18nProvider } from './i18n';
import { AuthProvider, useAuth } from './context/AuthContext';
import { RealtimeProvider } from './context/RealtimeContext';
import { RootNavigator } from './navigation/RootNavigator';
import { openNotificationData } from './lib/notification-nav';
import { registerPushToken } from './lib/push';

function PushRegistrar() {
  const { status, user } = useAuth();
  useEffect(() => {
    if (status !== 'signedIn' || !user) return;
    void registerPushToken({ requestPermission: false });
  }, [status, user]);
  return null;
}

function NotificationDeepLinker() {
  useEffect(() => {
    const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
      const data = response.notification.request.content.data as Record<string, unknown> | undefined;
      openNotificationData(data);
    });
    void Notifications.getLastNotificationResponseAsync().then((response) => {
      if (!response) return;
      const data = response.notification.request.content.data as Record<string, unknown> | undefined;
      openNotificationData(data);
    });
    return () => subscription.remove();
  }, []);
  return null;
}

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider>
          <I18nProvider>
            <AuthProvider>
              <RealtimeProvider>
                <PushRegistrar />
                <NotificationDeepLinker />
                <StatusBar style="auto" />
                <RootNavigator />
              </RealtimeProvider>
            </AuthProvider>
          </I18nProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}


