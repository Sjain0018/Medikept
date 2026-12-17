import { Expo, ExpoPushMessage } from 'expo-server-sdk';
import { env } from './env';

const expo = new Expo(
  env.EXPO_ACCESS_TOKEN ? { accessToken: env.EXPO_ACCESS_TOKEN } : undefined
);

export interface PushPayload {
  tokens: string[];
  title: string;
  body: string;
  data?: Record<string, unknown>;
  categoryId?: string;
  sound?: 'default' | null;
  priority?: 'default' | 'normal' | 'high';
}

export async function sendPushNotifications(payload: PushPayload): Promise<void> {
  const validTokens = payload.tokens.filter((t) => Expo.isExpoPushToken(t));
  if (validTokens.length === 0) return;

  const messages: ExpoPushMessage[] = validTokens.map((to) => ({
    to,
    sound: payload.sound ?? 'default',
    title: payload.title,
    body: payload.body,
    data: payload.data ?? {},
    categoryId: payload.categoryId,
    priority: payload.priority ?? 'high',
  }));

  const chunks = expo.chunkPushNotifications(messages);
  for (const chunk of chunks) {
    try {
      const tickets = await expo.sendPushNotificationsAsync(chunk);
      for (const ticket of tickets) {
        if (ticket.status === 'error') {
          console.warn('[Push] Ticket error:', ticket.message, ticket.details);
        }
      }
    } catch (err) {
      console.error('[Push] Failed to send chunk:', err);
    }
  }
}
