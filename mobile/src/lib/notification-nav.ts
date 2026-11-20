import { navigate } from '../navigation/navigationRef';

function text(value: unknown): string | undefined {
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}

/**
 * Every push mirrors an in-app notification with a `screen` hint. Keep the
 * mapping in one place so notification taps and cold-start deep links agree.
 */
export function openNotificationData(data: Record<string, unknown> | null | undefined): boolean {
  if (!data) return false;
  const screen = text(data.screen);
  const conversationId = text(data.conversationId);

  if (screen === 'chat' && conversationId) {
    navigate('Conversation', {
      conversationId,
      counterpartName: text(data.senderName) ?? 'Chat',
      driverId: text(data.driverId),
      jeepneyId: text(data.jeepneyId),
    });
    return true;
  }

  const jeepneyId = text(data.jeepneyId);
  if (screen === 'student-track' && jeepneyId) {
    navigate('Track', { jeepneyId, routeId: text(data.routeId) });
    return true;
  }

  if (screen === 'driver-home') {
    navigate('DriverTabs', { screen: 'Duty' });
    return true;
  }

  navigate('Notifications');
  return true;
}


