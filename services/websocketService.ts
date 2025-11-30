/* eslint-disable no-console */
import { Client, IMessage, StompSubscription } from '@stomp/stompjs';
// @ts-expect-error - sockjs-client doesn't have TypeScript declarations
import SockJS from 'sockjs-client';
import { getAccessToken, getTokenType } from './api';
import { Notification } from '@/types';
import { config } from './config';

// WebSocket URL derived from centralized config
const WS_BASE_URL = config.wsUrl;

/**
 * 🔌 WebSocket Service for Real-time Notifications
 * - STOMP protocol over SockJS
 * - Auto-reconnect with exponential backoff
 * - JWT authentication via connect headers
 */

// Singleton client instance
let stompClient: Client | null = null;
let subscriptions: StompSubscription[] = [];
let reconnectAttempts = 0;
const MAX_RECONNECT_ATTEMPTS = 10;
const INITIAL_RECONNECT_DELAY = 1000; // 1 second
const MAX_RECONNECT_DELAY = 30000; // 30 seconds

// Callbacks
type NotificationCallback = (notification: Notification) => void;
type ConnectionCallback = (connected: boolean) => void;

let onNotificationCallback: NotificationCallback | null = null;
let onConnectionChangeCallback: ConnectionCallback | null = null;

/**
 * Calculate reconnect delay with exponential backoff
 * @param attempt - Current attempt number
 * @returns Delay in milliseconds
 */
function getReconnectDelay(attempt: number): number {
  const delay = Math.min(INITIAL_RECONNECT_DELAY * Math.pow(2, attempt), MAX_RECONNECT_DELAY);
  // Add jitter (±10%)
  const jitter = delay * 0.1 * (Math.random() * 2 - 1);
  return delay + jitter;
}

/**
 * Create and configure STOMP client
 */
async function createStompClient(): Promise<Client> {
  const accessToken = await getAccessToken();
  const tokenType = (await getTokenType()) || 'Bearer';

  const client = new Client({
    // Use SockJS for WebSocket with fallback
    webSocketFactory: () => new SockJS(WS_BASE_URL) as WebSocket,

    // JWT token in connect headers
    connectHeaders: {
      Authorization: `${tokenType} ${accessToken}`,
    },

    // Debug logging (disable in production)
    debug: __DEV__ ? (str) => console.log('[STOMP]', str) : () => {},

    // Heartbeat configuration
    heartbeatIncoming: 10000, // 10 seconds
    heartbeatOutgoing: 10000,

    // Reconnect configuration
    reconnectDelay: INITIAL_RECONNECT_DELAY,

    // Connection handlers
    onConnect: () => {
      console.log('✅ WebSocket connected');
      reconnectAttempts = 0;
      onConnectionChangeCallback?.(true);
      subscribeToNotifications();
    },

    onDisconnect: () => {
      console.log('🔌 WebSocket disconnected');
      onConnectionChangeCallback?.(false);
    },

    onStompError: (frame) => {
      console.error('❌ STOMP error:', frame.headers.message);
      onConnectionChangeCallback?.(false);
    },

    onWebSocketError: (event) => {
      console.error('❌ WebSocket error:', event);
      onConnectionChangeCallback?.(false);
    },

    onWebSocketClose: () => {
      console.log('🔌 WebSocket closed');
      onConnectionChangeCallback?.(false);
      handleReconnect();
    },
  });

  return client;
}

/**
 * Subscribe to notification destinations
 */
function subscribeToNotifications(): void {
  if (!stompClient || !stompClient.connected) {
    console.warn('Cannot subscribe: STOMP client not connected');
    return;
  }

  // Clear existing subscriptions
  subscriptions.forEach((sub) => sub.unsubscribe());
  subscriptions = [];

  // Subscribe to personal notifications
  const personalSub = stompClient.subscribe('/user/queue/notifications', (message: IMessage) => {
    handleNotificationMessage(message);
  });
  subscriptions.push(personalSub);

  // Subscribe to broadcast announcements
  const broadcastSub = stompClient.subscribe('/topic/announcements', (message: IMessage) => {
    handleNotificationMessage(message);
  });
  subscriptions.push(broadcastSub);

  console.log('📬 Subscribed to notification channels');
}

/**
 * Handle incoming notification message
 */
function handleNotificationMessage(message: IMessage): void {
  try {
    const notification: Notification = JSON.parse(message.body);
    console.log('📩 Received notification:', notification.type, notification.title);
    onNotificationCallback?.(notification);
  } catch (error) {
    console.error('Failed to parse notification:', error);
  }
}

/**
 * Handle reconnection with exponential backoff
 */
function handleReconnect(): void {
  if (reconnectAttempts >= MAX_RECONNECT_ATTEMPTS) {
    console.warn('🛑 Max reconnect attempts reached, giving up');
    return;
  }

  const delay = getReconnectDelay(reconnectAttempts);
  reconnectAttempts++;

  console.log(
    `🔄 Reconnecting in ${Math.round(delay / 1000)}s (attempt ${reconnectAttempts}/${MAX_RECONNECT_ATTEMPTS})`
  );

  setTimeout(async () => {
    try {
      const token = await getAccessToken();
      if (!token) {
        console.log('No token available, skipping reconnect');
        return;
      }
      if (onNotificationCallback) {
        await connect(onNotificationCallback, onConnectionChangeCallback ?? undefined);
      }
    } catch (error) {
      console.error('Reconnect failed:', error);
    }
  }, delay);
}

/**
 * Connect to WebSocket server
 * @param onNotification - Callback for incoming notifications
 * @param onConnectionChange - Callback for connection status changes
 */
export async function connect(
  onNotification: NotificationCallback,
  onConnectionChange?: ConnectionCallback
): Promise<void> {
  // Store callbacks
  onNotificationCallback = onNotification;
  if (onConnectionChange) {
    onConnectionChangeCallback = onConnectionChange;
  }

  // Check for existing connection
  if (stompClient?.connected) {
    console.log('WebSocket already connected');
    return;
  }

  // Disconnect any existing client
  if (stompClient) {
    try {
      stompClient.deactivate();
    } catch {
      // Ignore errors during cleanup
    }
  }

  // Create new client
  stompClient = await createStompClient();

  // Activate connection
  stompClient.activate();
}

/**
 * Disconnect from WebSocket server
 */
export function disconnect(): void {
  console.log('🔌 Disconnecting WebSocket...');

  // Clear callbacks
  onNotificationCallback = null;
  onConnectionChangeCallback = null;

  // Unsubscribe from all channels
  subscriptions.forEach((sub) => {
    try {
      sub.unsubscribe();
    } catch {
      // Ignore errors during cleanup
    }
  });
  subscriptions = [];

  // Deactivate client
  if (stompClient) {
    try {
      stompClient.deactivate();
    } catch {
      // Ignore errors during cleanup
    }
    stompClient = null;
  }

  // Reset reconnect counter
  reconnectAttempts = 0;
}

/**
 * Check if WebSocket is currently connected
 */
export function isConnected(): boolean {
  return stompClient?.connected ?? false;
}

/**
 * Manually trigger reconnection
 * Useful when app comes back to foreground
 */
export async function reconnect(): Promise<void> {
  if (stompClient?.connected) {
    console.log('WebSocket already connected, skipping reconnect');
    return;
  }

  // Reset reconnect counter for manual reconnect
  reconnectAttempts = 0;

  if (onNotificationCallback) {
    await connect(onNotificationCallback, onConnectionChangeCallback ?? undefined);
  } else {
    console.warn('Cannot reconnect: no notification callback registered');
  }
}

/**
 * Update authentication token (call after token refresh)
 */
export async function updateToken(): Promise<void> {
  if (!stompClient) {
    return;
  }

  const accessToken = await getAccessToken();
  const tokenType = (await getTokenType()) || 'Bearer';

  if (accessToken && stompClient.connectHeaders) {
    stompClient.connectHeaders.Authorization = `${tokenType} ${accessToken}`;
  }
}

// Export singleton methods
export const websocketService = {
  connect,
  disconnect,
  isConnected,
  reconnect,
  updateToken,
};
