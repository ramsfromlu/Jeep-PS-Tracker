import { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useSocketEvent } from './useSocketEvent';

/** Small, read-only count used by the Messages tab badge. */
export function useUnreadConversations(): number {
  const { user } = useAuth();
  const [unread, setUnread] = useState(0);

  const load = useCallback(async () => {
    try {
      const items = await api.conversations.list();
      setUnread(items.reduce((sum, item) => sum + item.unreadCount, 0));
    } catch {
      // The badge is decorative; a failed count must never block navigation.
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
      ({ message }) => {
        if (message.senderId === user?.id) return;
        setUnread((current) => current + 1);
      },
      [user?.id],
    ),
  );

  return unread;
}
