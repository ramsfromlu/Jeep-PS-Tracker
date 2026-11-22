import { ActivityIndicator, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../theme/ThemeProvider';
import { LoginScreen } from '../screens/auth/LoginScreen';
import { RegisterScreen } from '../screens/auth/RegisterScreen';
import { StudentTabs } from './StudentTabs';
import { DriverTabs } from './DriverTabs';
import { TrackScreen } from '../screens/student/TrackScreen';
import { ArrivalBoardScreen } from '../screens/student/ArrivalBoardScreen';
import { QrScanScreen } from '../screens/shared/QrScanScreen';
import { JeepInfoScreen } from '../screens/shared/JeepInfoScreen';
import { ConversationScreen } from '../screens/shared/ConversationScreen';
import { ReportScreen } from '../screens/shared/ReportScreen';
import { ShareTripScreen } from '../screens/shared/ShareTripScreen';
import { NotificationsScreen } from '../screens/shared/NotificationsScreen';
import { navigationRef } from './navigationRef';
import type { RootStackParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();

export function RootNavigator() {
  const { status, user } = useAuth();
  const { colors } = useTheme();

  if (status === 'loading') {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg }}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  const isDriver = user?.role === 'driver';
  const isStudent = user?.role === 'student';

  return (
    <NavigationContainer ref={navigationRef}>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {status === 'signedOut' || !user ? (
          <>
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="Register" component={RegisterScreen} />
          </>
        ) : isDriver ? (
          <>
            <Stack.Screen name="DriverTabs" component={DriverTabs} />
            <Stack.Screen name="Conversation" component={ConversationScreen} />
            <Stack.Screen name="Notifications" component={NotificationsScreen} />
            <Stack.Screen name="Report" component={ReportScreen} />
          </>
        ) : isStudent ? (
          <>
            <Stack.Screen name="StudentTabs" component={StudentTabs} />
            <Stack.Screen name="Track" component={TrackScreen} />
            <Stack.Screen name="ArrivalBoard" component={ArrivalBoardScreen} />
            <Stack.Screen name="QrScan" component={QrScanScreen} />
            <Stack.Screen name="JeepInfo" component={JeepInfoScreen} />
            <Stack.Screen name="Conversation" component={ConversationScreen} />
            <Stack.Screen name="Report" component={ReportScreen} />
            <Stack.Screen name="ShareTrip" component={ShareTripScreen} />
            <Stack.Screen name="Notifications" component={NotificationsScreen} />
          </>
        ) : (
          <>
            <Stack.Screen name="Login" component={LoginScreen} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}


