import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useI18n } from '../i18n';
import { useTheme } from '../theme/ThemeProvider';
import { fontSizes, mobileTokens } from '../theme/theme';
import { useUnreadConversations } from '../hooks/useUnreadConversations';
import { DutyScreen } from '../screens/driver/DutyScreen';
import { TripsScreen } from '../screens/driver/TripsScreen';
import { ChatListScreen } from '../screens/shared/ChatListScreen';
import { ProfileScreen } from '../screens/shared/ProfileScreen';
import type { DriverTabParamList } from './types';

const Tab = createBottomTabNavigator<DriverTabParamList>();

export function DriverTabs() {
  const { t } = useI18n();
  const { colors } = useTheme();
  const unread = useUnreadConversations();
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textFaint,
        tabBarLabelStyle: { fontSize: fontSizes.xs, fontWeight: '700' },
        tabBarBadgeStyle: {
          backgroundColor: colors.danger,
          color: colors.dangerText,
          fontSize: fontSizes.xs,
        },
        tabBarStyle: {
          backgroundColor: colors.bgElevated,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          minHeight: mobileTokens.minTouchTarget + 12,
        },
      }}
    >
      <Tab.Screen
        name="Duty"
        component={DutyScreen}
        options={{
          title: t('tabs.duty'),
          tabBarIcon: ({ color, size }) => <Ionicons name="radio" size={size} color={color} />,
        }}
      />
      <Tab.Screen
        name="Trips"
        component={TripsScreen}
        options={{
          title: t('tabs.trips'),
          tabBarIcon: ({ color, size }) => <Ionicons name="time" size={size} color={color} />,
        }}
      />
      <Tab.Screen
        name="Chats"
        component={ChatListScreen}
        options={{
          title: t('tabs.chats'),
          tabBarBadge: unread > 0 ? (unread > 99 ? '99+' : unread) : undefined,
          tabBarIcon: ({ color, size }) => <Ionicons name="chatbubbles" size={size} color={color} />,
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          title: t('tabs.profile'),
          tabBarIcon: ({ color, size }) => <Ionicons name="person" size={size} color={color} />,
        }}
      />
    </Tab.Navigator>
  );
}


