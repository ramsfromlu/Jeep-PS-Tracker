import { useCallback, useEffect, useRef, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { api, ApiError } from '../../lib/api';
import { errorKey } from '../../lib/errors';
import { formatTime } from '../../lib/format';
import type { Message } from '../../types/api';
import { useAuth } from '../../context/AuthContext';
import { useI18n } from '../../i18n';
import { useTheme } from '../../theme/ThemeProvider';
import { fontSizes, radii, spacing } from '../../theme/theme';
import { AppText, ErrorBanner, IconButton, Screen, Spinner } from '../../components/ui';
import { ScreenHeader } from '../../components/Header';
import { useSocketEvent } from '../../hooks/useSocketEvent';
import { useRealtime } from '../../context/RealtimeContext';
import type { RootStackParamList } from '../../navigation/types';

const STATUS_RANK: Record<string, number> = { sending: 0, sent: 1, delivered: 2, read: 3, failed: -1 };

function mergeMessage(current: Message[], incoming: Message): Message[] {
  const byId = current.findIndex((message) => message.id === incoming.id);
  if (byId !== -1) {
    const copy = [...current];
    copy[byId] = { ...copy[byId], ...incoming, pending: false };
    return copy;
  }
  const localIndex = current.findIndex(
    (message) =>
      message.id.startsWith('local-') &&
      message.senderId === incoming.senderId &&
      message.body === incoming.body &&
      message.status !== 'failed',
  );
  if (localIndex !== -1) {
    const copy = [...current];
    copy[localIndex] = incoming;
    return copy;
  }
  return [...current, incoming];
}

function dayLabel(value: string, todayLabel: string): string {
  const date = new Date(value);
  const now = new Date();
  if (date.toDateString() === now.toDateString()) return todayLabel;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export function ConversationScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const params = useRoute<RouteProp<RootStackParamList, 'Conversation'>>().params;
  const { user } = useAuth();
  const { t } = useI18n();
  const { colors } = useTheme();
  const { socket, connected } = useRealtime();
  const insets = useSafeAreaInsets();
  const listRef = useRef<FlatList<Message>>(null);

  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [counterpartTyping, setCounterpartTyping] = useState(false);
  const typingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastTypingSent = useRef(false);

  const markRead = useCallback(() => {
    void api.conversations.read(params.conversationId).catch(() => undefined);
    socket.emit('message:read', { conversationId: params.conversationId });
  }, [params.conversationId, socket]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    void api.conversations
      .messages(params.conversationId)
      .then((result) => {
        if (!active) return;
        setMessages(result.items);
        setHasMore(result.hasMore);
        setTimeout(() => listRef.current?.scrollToEnd({ animated: false }), 80);
        if (result.items.some((message) => message.senderId !== user?.id && message.status !== 'read')) {
          markRead();
        }
      })
      .catch((caught) => {
        if (active) setError(t(errorKey(caught)));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    socket.emit('conversation:subscribe', { conversationId: params.conversationId });
    return () => {
      active = false;
      if (typingTimer.current) clearTimeout(typingTimer.current);
      socket.emit('chat:typing', { conversationId: params.conversationId, isTyping: false });
    };
  }, [params.conversationId]);

  useSocketEvent(
    'message:new',
    useCallback(
      (payload) => {
        if (payload.message.conversationId !== params.conversationId) return;
        setMessages((current) => mergeMessage(current, payload.message));
        if (payload.message.senderId !== user?.id) {
          socket.emit('message:delivered', {
            conversationId: params.conversationId,
            messageIds: [payload.message.id],
          });
          markRead();
          setCounterpartTyping(false);
        }
        setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 60);
      },
      [params.conversationId, user?.id, socket, markRead],
    ),
  );

  useSocketEvent(
    'message:status',
    useCallback(
      (payload) => {
        if (payload.conversationId !== params.conversationId) return;
        setMessages((current) =>
          current.map((message) => {
            if (!payload.messageIds.includes(message.id)) return message;
            const nextRank = STATUS_RANK[payload.status] ?? 0;
            const currentRank = STATUS_RANK[message.status] ?? 0;
            return nextRank > currentRank ? { ...message, status: payload.status } : message;
          }),
        );
      },
      [params.conversationId],
    ),
  );

  useSocketEvent(
    'chat:typing',
    useCallback(
      (payload) => {
        if (payload.conversationId !== params.conversationId) return;
        if (payload.userId === user?.id) return;
        setCounterpartTyping(payload.isTyping);
        if (payload.isTyping) {
          setTimeout(() => setCounterpartTyping(false), 4000);
        }
      },
      [params.conversationId, user?.id],
    ),
  );

  async function loadOlder(): Promise<void> {
    if (loadingOlder || !hasMore || messages.length === 0) return;
    setLoadingOlder(true);
    try {
      const oldest = messages[0];
      if (!oldest) return;
      const result = await api.conversations.messages(params.conversationId, oldest.createdAt);
      setMessages((current) => [...result.items, ...current]);
      setHasMore(result.hasMore);
    } catch (caught) {
      setError(t(errorKey(caught)));
    } finally {
      setLoadingOlder(false);
    }
  }

  function sendTyping(next: boolean): void {
    if (next === lastTypingSent.current) return;
    lastTypingSent.current = next;
    socket.emit('chat:typing', { conversationId: params.conversationId, isTyping: next });
  }

  function onChangeDraft(value: string): void {
    setDraft(value);
    if (!connected) return;
    sendTyping(true);
    if (typingTimer.current) clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => sendTyping(false), 1500);
  }

  async function deliver(body: string, localId: string): Promise<void> {
    try {
      const created = await api.conversations.send(params.conversationId, body);
      setMessages((current) => mergeMessage(current, created));
      socket.emit('message:delivered', {
        conversationId: params.conversationId,
        messageIds: [created.id],
      });
    } catch (caught) {
      const message =
        caught instanceof ApiError && caught.status === 429
          ? t('chats.rateLimited')
          : t(errorKey(caught));
      setError(message);
      setMessages((current) =>
        current.map((item) => (item.id === localId ? { ...item, status: 'failed' } : item)),
      );
    }
  }

  async function send(bodyOverride?: string): Promise<void> {
    const body = (bodyOverride ?? draft).trim();
    if (!body) {
      setError(t('chats.emptyMessage'));
      return;
    }
    if (body.length > 1000) {
      setError(t('chats.messageTooLong'));
      return;
    }
    if (!user) return;
    sendTyping(false);
    setDraft('');
    setError(null);

    const localId = `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const optimistic: Message = {
      id: localId,
      conversationId: params.conversationId,
      senderId: user.id,
      body,
      status: 'sending',
      deliveredAt: null,
      readAt: null,
      createdAt: new Date().toISOString(),
      pending: true,
    };
    setMessages((current) => [...current, optimistic]);
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 60);
    await deliver(body, localId);
  }

  function retry(message: Message): void {
    setMessages((current) =>
      current.map((item) => (item.id === message.id ? { ...item, status: 'sending' } : item)),
    );
    void deliver(message.body, message.id);
  }

  const quickReplies =
    user?.role === 'driver'
      ? [t('chats.quick.driver.1'), t('chats.quick.driver.2'), t('chats.quick.driver.3')]
      : [t('chats.quick.student.1'), t('chats.quick.student.2'), t('chats.quick.student.3')];

  return (
    <Screen>
      <ScreenHeader
        title={params.counterpartName}
        subtitle={counterpartTyping ? t('chats.typing') : connected ? undefined : t('errors.network')}
        onBack={() => navigation.goBack()}
      />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 8 : 0}
      >
        {loading ? (
          <Spinner label={t('common.loading')} />
        ) : (
          <FlatList
            ref={listRef}
            data={messages}
            keyExtractor={(item) => item.id}
            removeClippedSubviews
            initialNumToRender={12}
            windowSize={9}
            contentContainerStyle={{ padding: spacing.lg, gap: 6, paddingBottom: spacing.lg }}
            onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
            ListHeaderComponent={
              <View style={{ gap: spacing.sm, paddingBottom: spacing.sm }}>
                {hasMore ? (
                  <Pressable onPress={() => void loadOlder()} style={{ alignItems: 'center', padding: 6 }}>
                    <AppText variant="caption" color={colors.primary} weight="600">
                      {loadingOlder ? t('common.loading') : t('chats.loadOlder')}
                    </AppText>
                  </Pressable>
                ) : null}
                {error ? <ErrorBanner message={error} /> : null}
                <AppText variant="tiny" color={colors.textFaint} style={{ textAlign: 'center' }}>
                  {t('chats.startHint')}
                </AppText>
              </View>
            }
            renderItem={({ item, index }) => {
              const own = item.senderId === user?.id;
              const previous = messages[index - 1];
              const next = messages[index + 1];
              const showDay =
                !previous ||
                new Date(previous.createdAt).toDateString() !== new Date(item.createdAt).toDateString();
              const tight =
                previous &&
                previous.senderId === item.senderId &&
                new Date(item.createdAt).getTime() - new Date(previous.createdAt).getTime() < 120000;
              return (
                <View style={{ gap: 4 }}>
                  {showDay ? (
                    <AppText
                      variant="tiny"
                      color={colors.textFaint}
                      style={{ textAlign: 'center', marginVertical: 8 }}
                    >
                      {dayLabel(item.createdAt, t('chats.today'))}
                    </AppText>
                  ) : null}
                  <View style={{ alignItems: own ? 'flex-end' : 'flex-start' }}>
                    <Pressable
                      onPress={() => {
                        if (own && item.status === 'failed') retry(item);
                      }}
                      style={{
                        maxWidth: '82%',
                        backgroundColor: own ? colors.primary : colors.surface,
                        borderWidth: own ? 0 : 1,
                        borderColor: colors.border,
                        borderRadius: radii.lg,
                        borderBottomRightRadius: own && !next ? 6 : radii.lg,
                        borderBottomLeftRadius: !own && !next ? 6 : radii.lg,
                        paddingHorizontal: spacing.md,
                        paddingVertical: 9,
                        marginTop: tight ? 0 : 4,
                      }}
                    >
                      <AppText
                        variant="body"
                        color={own ? colors.primaryText : colors.text}
                        style={{ lineHeight: 20 }}
                      >
                        {item.body}
                      </AppText>
                      <View
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          alignSelf: 'flex-end',
                          gap: 4,
                          marginTop: 2,
                        }}
                      >
                        <AppText
                          variant="tiny"
                          color={own ? colors.primaryText : colors.textFaint}
                          style={{ opacity: own ? 0.72 : 1, fontSize: 10 }}
                        >
                          {formatTime(item.createdAt)}
                        </AppText>
                        {own ? (
                          item.status === 'failed' ? (
                            <Ionicons name="alert-circle" size={12} color={colors.danger} />
                          ) : item.status === 'sending' ? (
                            <Ionicons name="time-outline" size={12} color={colors.primaryText} />
                          ) : item.status === 'read' ? (
                            <Ionicons name="checkmark-done" size={13} color={colors.primaryText} />
                          ) : item.status === 'delivered' ? (
                            <Ionicons name="checkmark-done" size={13} color={colors.primaryText} style={{ opacity: 0.5 }} />
                          ) : (
                            <Ionicons name="checkmark" size={13} color={colors.primaryText} />
                          )
                        ) : null}
                      </View>
                    </Pressable>
                  </View>
                </View>
              );
            }}
            ListEmptyComponent={
              <View style={{ alignItems: 'center', paddingVertical: spacing.xxl }}>
                <Ionicons name="chatbubble-ellipses-outline" size={40} color={colors.textFaint} />
                <AppText variant="caption" color={colors.textMuted} style={{ marginTop: 8 }}>
                  {t('chats.empty')}
                </AppText>
              </View>
            }
          />
        )}

        <View
          style={{
            borderTopWidth: 1,
            borderTopColor: colors.border,
            backgroundColor: colors.bgElevated,
            paddingHorizontal: spacing.md,
            paddingTop: spacing.sm,
            paddingBottom: Math.max(insets.bottom, spacing.sm),
            gap: spacing.sm,
          }}
        >
          <FlatList
            horizontal
            data={quickReplies}
            keyExtractor={(item) => item}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 6 }}
            renderItem={({ item }) => (
              <Pressable
                onPress={() => void send(item)}
                style={{
                  paddingHorizontal: 11,
                  paddingVertical: 6,
                  borderRadius: radii.pill,
                  backgroundColor: colors.surfaceAlt,
                  borderWidth: 1,
                  borderColor: colors.border,
                }}
              >
                <AppText variant="tiny" color={colors.textMuted}>
                  {item}
                </AppText>
              </Pressable>
            )}
          />
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm }}>
            <TextInput
              value={draft}
              onChangeText={onChangeDraft}
              placeholder={t('chats.placeholder')}
              placeholderTextColor={colors.textFaint}
              multiline
              maxLength={1000}
              style={{
                flex: 1,
                minHeight: 42,
                maxHeight: 120,
                borderRadius: radii.lg,
                backgroundColor: colors.surface,
                borderWidth: 1,
                borderColor: colors.border,
                paddingHorizontal: spacing.md,
                paddingTop: 10,
                paddingBottom: 10,
                color: colors.text,
                fontSize: fontSizes.md,
              }}
            />
            <IconButton
              icon="send"
              label={t('chats.send')}
              onPress={() => void send()}
              color={colors.primaryText}
              style={{ backgroundColor: colors.primary, borderRadius: radii.md }}
            />
          </View>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}


