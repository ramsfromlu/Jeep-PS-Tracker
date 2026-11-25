import { memo, useCallback, useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import NetInfo from '@react-native-community/netinfo';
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
  Input,
  Screen,
  Spinner,
} from '../../components/ui';
import { RoutePill, ScreenHeader } from '../../components/Header';
import { useSocketEvent } from '../../hooks/useSocketEvent';
import type { RootStackParamList } from '../../navigation/types';

const ConversationRow = memo(function ConversationRow({
  conversation,
  onOpen,
}: {
  conversation: Conversation;
  onOpen: (conversation: Conversation) => void;
}) {
  const { t } = useI18n();
  const { colors } = useTheme();
  const unread = conversation.unreadCount > 0;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${conversation.counterpart.displayName}. ${
        unread ? t('chats.unread', { count: conversation.unreadCount }) : ''
      }`}
      onPress={() => onOpen(conversation)}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
        padding: spacing.md,
        borderRadius: radii.lg,
        backgroundColor: pressed ? colors.surfaceAlt : colors.surface,
        borderWidth: 1,
        borderColor: unread ? colors.primary : colors.border,
      })}
    >
      <Avatar name={conversation.counterpart.displayName} />
      <View style={{ flex: 1, gap: 3 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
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
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
          <AppText
            variant="caption"
            color={unread ? colors.text : colors.textMuted}
            weight={unread ? '700' : '400'}
            numberOfLines={1}
            style={{ flex: 1 }}
          >
            {conversation.lastMessagePreview ?? t('chats.startHint')}
          </AppText>
          {unread ? (
            <View
              accessibilityRole="text"
              style={{
                minWidth: spacing.xl,
                height: spacing.xl,
                borderRadius: radii.pill,
                paddingHorizontal: spacing.xs,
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
  );
});

export function ChatListScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { user } = useAuth();
  const { t } = useI18n();
  const { colors } = useTheme();

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [online, setOnline] = useState(true);
  const [query, setQuery] = useState('');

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
  }, [t]);

  useFocusEffect(
    useCallback(() => {
      void NetInfo.fetch().then((state) => setOnline(Boolean(state.isConnected)));
      const unsubscribe = NetInfo.addEventListener((state) => setOnline(Boolean(state.isConnected)));
      void load();
      return unsubscribe;
    }, [load]),
  );

  useSocketEvent(
    'message:new',
    useCallback(
      ({ message }) => {
        setConversations((current) => {
          const index = current.findIndex((item) => item.id === message.conversationId);
          if (index === -1) {
            void load();
            return current;
          }
          const existing = current[index];
          if (!existing) return current;
          const updated: Conversation = {
            ...existing,
            lastMessageAt: message.createdAt,
            lastMessagePreview: message.body,
            unreadCount:
              message.senderId === user?.id ? existing.unreadCount : existing.unreadCount + 1,
          };
          const rest = current.filter((item) => item.id !== existing.id);
          return [updated, ...rest];
        });
      },
      [user?.id, load],
    ),
  );

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return conversations;
    return conversations.filter(
      (item) =>
        item.counterpart.displayName.toLowerCase().includes(needle) ||
        (item.lastMessagePreview ?? '').toLowerCase().includes(needle),
    );
  }, [conversations, query]);

  const openConversation = useCallback(
    (conversation: Conversation) => {
      navigation.navigate('Conversation', {
        conversationId: conversation.id,
        counterpartName: conversation.counterpart.displayName,
        driverId: conversation.driverId,
        jeepneyId: conversation.jeepneyId ?? undefined,
      });
    },
    [navigation],
  );

  async function refresh(): Promise<void> {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  return (
    <Screen>
      <ScreenHeader title={t('tabs.messages')} />
      {loading ? (
        <Spinner label={t('common.loading')} />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} tintColor={colors.primary} />
          }
          removeClippedSubviews
          initialNumToRender={10}
          windowSize={7}
          contentContainerStyle={{ padding: spacing.lg, gap: spacing.sm }}
          renderItem={({ item }) => (
            <ConversationRow conversation={item} onOpen={openConversation} />
          )}
          ListHeaderComponent={
            <View style={{ gap: spacing.sm, paddingBottom: spacing.sm }}>
              <Input
                value={query}
                onChangeText={setQuery}
                placeholder={t('chats.search')}
                leftIcon="search-outline"
                accessibilityLabel={t('chats.search')}
              />
              {!online ? (
                <View
                  accessibilityRole="alert"
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: spacing.sm,
                    padding: spacing.md,
                    borderRadius: radii.md,
                    backgroundColor: colors.warningSoft,
                  }}
                >
                  <Ionicons name="cloud-offline-outline" size={18} color={colors.warning} />
                  <AppText variant="caption" color={colors.warning} style={{ flex: 1 }}>
                    {t('duty.offlineBanner')}
                  </AppText>
                </View>
              ) : null}
              {error ? <ErrorBanner message={error} onRetry={() => void load()} /> : null}
            </View>
          }
          ListEmptyComponent={
            <EmptyState
              icon="chatbubbles-outline"
              title={
                query.trim()
                  ? t('common.noneFound')
                  : t('chats.empty')
              }
              body={
                query.trim()
                  ? undefined
                  : user?.role === 'driver'
                    ? t('chats.driverEmptyBody')
                    : t('chats.emptyBody')
              }
            />
          }
        />
      )}
    </Screen>
  );
}
