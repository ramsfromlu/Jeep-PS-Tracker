import { useEffect } from 'react';
import { useRealtime } from '../context/RealtimeContext';
import type { ServerToClientEvents } from '../lib/socket';

export function useSocketEvent<K extends keyof ServerToClientEvents>(
  event: K,
  handler: ServerToClientEvents[K],
): void {
  const { socket } = useRealtime();
  useEffect(() => {
    const listener = handler as unknown as (payload: unknown) => void;
    socket.on(event as never, listener as never);
    return () => {
      socket.off(event as never, listener as never);
    };
  }, [socket, event, handler]);
}


