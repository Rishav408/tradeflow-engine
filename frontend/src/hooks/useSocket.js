import { useEffect, useRef, useState, useCallback } from 'react';
import { io } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:4000';

export default function useSocket() {
  const socketRef = useRef(null);
  const [connected, setConnected] = useState(false);
  const [events, setEvents] = useState([]);
  const [metrics, setMetrics] = useState({ connectedClients: 0, uptime: 0, totalEvents: 0 });
  const [marketTicks, setMarketTicks] = useState([]);
  const [orderEvent, setOrderEvent] = useState(null);

  useEffect(() => {
    const socket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
    });
    socketRef.current = socket;

    socket.on('connect', () => setConnected(true));
    socket.on('disconnect', () => setConnected(false));

    socket.on('order_event', (payload) => {
      setOrderEvent(payload);
      setEvents((prev) => {
        const entry = {
          id: Date.now() + Math.random(),
          operation: payload.operation,
          data: payload.data,
          timestamp: new Date(),
        };
        return [entry, ...prev].slice(0, 100);
      });
    });

    socket.on('metrics_update', (data) => setMetrics(data));
    socket.on('market_tick', (data) => setMarketTicks(data.ticks || []));

    return () => { socket.disconnect(); };
  }, []);

  const clearOrderEvent = useCallback(() => setOrderEvent(null), []);

  return { socket: socketRef.current, connected, events, metrics, marketTicks, orderEvent, clearOrderEvent };
}
