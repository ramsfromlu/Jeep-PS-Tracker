import { useCallback, useState } from 'react';
import { Pressable, RefreshControl, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { api } from '../../lib/api';
import { errorKey } from '../../lib/errors';
import { relativeTime } from '../../lib/format';
import type { Conversation } from '../../types/api';
import { useAuth } from '../../context/AuthContext';
import { useI18n } from '../../i18n';
import { useTheme } from '../../theme/ThemeProvider';
import { radii, spacing } from '../../theme/theme';
import {
  AppText,
  Avatar,
  EmptyState,
  ErrorBanner,
  Screen,
  ScrollScreen,
  Spinner,
} from '../../components/ui';
import { RoutePill, ScreenHeader } from '../../components/Header';
import { useSocketEvent } from '../../hooks/useSocketEvent';
import type { RootStackParamList } from '../../navigation/types';

export function ChatListScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { user } = useAuth();
  const { t } = useI18n();
  const { colors } = useTheme();

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const items = await api.conversations.list();
      setConversations(
        [...items].sort((a, b) => {
          const left = a.lastMessageAt ? new Date(a.lastMessageAt).getTime() : 0;
          const right = b.lastMessageAt ? new Date(b.lastMessageAt).getTime() : 0;
          return right - left;
        }),
      );
      setError(null);
    } catch (caught) {
      setError(t(errorKey(caught)));
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  useSocketEvent(
    'message:new',
    useCallback(
      (payload) => {
        const incoming = payload.message;
        setConversations((current) => {
          const index = current.findIndex((item) => item.id === incoming.conversationId);
          if (index === -1) {
            void load();
            return current;
          }
          const existing = current[index];
          if (!existing) return current;
          const updated: Conversation = {
            ...existing,
            lastMessageAt: incoming.createdAt,
            lastMessagePreview: incoming.body,
            unreadCount:
              incoming.senderId === user?.id
                ? existing.unreadCount
                : existing.unreadCount + 1,
          };
          const rest = current.filter((item) => item.id !== existing.id);
          return [updated, ...rest];
        });
      },
      [user?.id, load],
    ),
  );

  async function refresh(): Promise<void> {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  return (
    <Screen>
      <ScreenHeader title={t('chats.title')} />
      {loading ? (
        <Spinner label={t('common.loading')} />
      ) : (
        <ScrollScreen
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} tintColor={colors.primary} />
          }
        >
          {error ? <ErrorBanner message={error} onRetry={() => void load()} /> : null}

          {conversations.length === 0 ? (
            <EmptyState
              icon="chatbubbles-outline"
              title={t('chats.empty')}
              body={
                user?.role === 'driver' ? t('chats.driverEmptyBody') : t('chats.emptyBody')
              }
            />
          ) : (
            conversations.map((conversation) => (
              <Pressable
                key={conversation.id}
                onPress={() =>
                  navigation.navigate('Conversation', {
                    conversationId: conversation.id,
                    counterpartName: conversation.counterpart.displayName,
                    driverId: conversation.driverId,
                    jeepneyId: conversation.jeepneyId ?? undefined,
                  })
                }
                style={({ pressed }) => ({
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: spacing.md,
                  padding: spacing.md,
                  borderRadius: radii.lg,
                  backgroundColor: pressed ? colors.surfaceAlt : colors.surface,
                  borderWidth: 1,
                  borderColor: colors.border,
                })}
              >
                <Avatar name={conversation.counterpart.displayName} />
                <View style={{ flex: 1, gap: 3 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <AppText variant="body" weight="700" numberOfLines={1} style={{ flex: 1 }}>
                      {conversation.counterpart.displayName}
                    </AppText>
                    {conversation.counterpart.plateNo ? (
                      <RoutePill code={conversation.counterpart.plateNo} color={colors.textMuted} />
                    ) : null}
                    <AppText variant="tiny" color={colors.textFaint}>
                      {relativeTime(conversation.lastMessageAt)}
                    </AppText>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <AppText
                      variant="caption"
                      color={conversation.unreadCount > 0 ? colors.text : colors.textMuted}
                      weight={conversation.unreadCount > 0 ? '600' : '400'}
                      numberOfLines={1}
                      style={{ flex: 1 }}
                    >
                      {conversation.lastMessagePreview ?? t('chats.startHint')}
                    </AppText>
                    {conversation.unreadCount > 0 ? (
                      <View
                        style={{
                          minWidth: 20,
                          height: 20,
                          borderRadius: 10,
                          paddingHorizontal: 5,
                          backgroundColor: colors.primary,
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <AppText variant="tiny" color={colors.primaryText} weight="800">
                          {conversation.unreadCount > 99 ? '99+' : conversation.unreadCount}
                        </AppText>
                      </View>
                    ) : (
                      <Ionicons name="chevron-forward" size={16} color={colors.textFaint} />
                    )}
                  </View>
                </View>
              </Pressable>
            ))
          )}
        </ScrollScreen>
      )}
    </Screen>
  );
}


