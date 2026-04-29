import { create } from 'zustand';
import { io, Socket } from 'socket.io-client';

interface Notification {
  id: string;
  type: 'info' | 'warning' | 'error' | 'success' | 'ai_alert';
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
}

interface RealtimeAgent {
  userId: string;
  firstName: string;
  lastName: string;
  status: 'AVAILABLE' | 'ON_CALL' | 'BREAK' | 'AFTER_CALL' | 'OFFLINE';
  currentCallId?: string;
  callDuration?: number;
  sentiment?: number;
}

interface QueueItem {
  callId: string;
  phoneNumber: string;
  waitTime: number;
  queue: string;
}

interface SocketState {
  socket: Socket | null;
  connected: boolean;
  notifications: Notification[];
  realtimeAgents: RealtimeAgent[];
  queueItems: QueueItem[];
  connect: (token: string) => void;
  disconnect: () => void;
  addNotification: (n: Omit<Notification, 'id' | 'timestamp' | 'read'>) => void;
  markNotificationRead: (id: string) => void;
  clearNotifications: () => void;
}

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export const useSocketStore = create<SocketState>((set, get) => ({
  socket: null,
  connected: false,
  notifications: [],
  realtimeAgents: [],
  queueItems: [],

  connect: (token: string) => {
    const existing = get().socket;
    if (existing?.connected) return;

    const socket = io(API_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 2000,
    });

    socket.on('connect', () => {
      set({ connected: true });
    });

    socket.on('disconnect', () => {
      set({ connected: false });
    });

    socket.on('agent:status_update', (data: RealtimeAgent) => {
      set(state => ({
        realtimeAgents: state.realtimeAgents.some(a => a.userId === data.userId)
          ? state.realtimeAgents.map(a => a.userId === data.userId ? data : a)
          : [...state.realtimeAgents, data],
      }));
    });

    socket.on('queue:update', (data: QueueItem[]) => {
      set({ queueItems: data });
    });

    socket.on('ai:alert', (data: { title: string; message: string }) => {
      get().addNotification({ type: 'ai_alert', title: data.title, message: data.message });
    });

    socket.on('call:sentiment_update', (data: { callId: string; sentiment: number; agentId: string }) => {
      set(state => ({
        realtimeAgents: state.realtimeAgents.map(a =>
          a.userId === data.agentId ? { ...a, sentiment: data.sentiment } : a
        ),
      }));
    });

    socket.on('notification', (data: { type: Notification['type']; title: string; message: string }) => {
      get().addNotification(data);
    });

    set({ socket });
  },

  disconnect: () => {
    const { socket } = get();
    if (socket) {
      socket.disconnect();
      set({ socket: null, connected: false });
    }
  },

  addNotification: (n) => {
    const notification: Notification = {
      ...n,
      id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp: new Date().toISOString(),
      read: false,
    };
    set(state => ({
      notifications: [notification, ...state.notifications].slice(0, 50),
    }));
  },

  markNotificationRead: (id) => {
    set(state => ({
      notifications: state.notifications.map(n =>
        n.id === id ? { ...n, read: true } : n
      ),
    }));
  },

  clearNotifications: () => {
    set({ notifications: [] });
  },
}));
