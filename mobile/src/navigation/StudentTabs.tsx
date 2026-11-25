import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useI18n } from '../i18n';
import { useUnreadConversations } from '../hooks/useUnreadConversations';
import { useTheme } from '../theme/ThemeProvider';
import { fontSizes, mobileTokens } from '../theme/theme';
import { HomeScreen } from '../screens/student/HomeScreen';
import { RoutesScreen } from '../screens/student/RoutesScreen';
import { FavoritesScreen } from '../screens/student/FavoritesScreen';
import { ChatListScreen } from '../screens/shared/ChatListScreen';
import { ProfileScreen } from '../screens/shared/ProfileScreen';
import type { StudentTabParamList } from './types';

const Tab = createBottomTabNavigator<StudentTabParamList>();

export function StudentTabs() {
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
        name="Map"
        component={HomeScreen}
        options={{
          title: t('tabs.map'),
          tabBarIcon: ({ color, size }) => <Ionicons name="map" size={size} color={color} />,
        }}
      />
      <Tab.Screen
        name="Routes"
        component={RoutesScreen}
        options={{
          title: t('tabs.routes'),
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="git-network-outline" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Messages"
        component={ChatListScreen}
        options={{
          title: t('tabs.messages'),
          tabBarBadge: unread > 0 ? (unread > 99 ? '99+' : unread) : undefined,
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="chatbubbles-outline" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Favorites"
        component={FavoritesScreen}
        options={{
          title: t('tabs.favorites'),
          tabBarIcon: ({ color, size }) => <Ionicons name="heart-outline" size={size} color={color} />,
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          title: t('tabs.profile'),
          tabBarIcon: ({ color, size }) => <Ionicons name="person-outline" size={size} color={color} />,
        }}
      />
    </Tab.Navigator>
  );
}
