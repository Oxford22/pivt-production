/**
 * PIVT Notification Service - Stubbed implementation
 */

export type NotificationType = 'info' | 'success' | 'warning' | 'error';
export type NotificationChannel = 'in_app' | 'email' | 'sms' | 'slack' | 'webhook';
export type NotificationPriority = 'low' | 'normal' | 'high' | 'urgent';

export interface NotificationConfig {
  type: NotificationType;
  title: string;
  message: string;
  priority?: NotificationPriority;
  channels?: NotificationChannel[];
  dealId?: string;
  recipientId?: string;
  actionUrl?: string;
  actionLabel?: string;
  metadata?: Record<string, any>;
}

export interface NotificationTemplate {
  id: string;
  name: string;
  type: NotificationType;
  titleTemplate: string;
  messageTemplate: string;
  channels: NotificationChannel[];
  variables: string[];
}

export interface NotificationPreference {
  userId: string;
  channel: NotificationChannel;
  enabled: boolean;
  eventTypes: string[];
}

export interface SystemEvent {
  id: string;
  type: string;
  dealId?: string;
  recipientId?: string;
  data: Record<string, any>;
  createdAt: string;
}

export interface Notification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  priority: NotificationPriority;
  read: boolean;
  dealId?: string;
  actionUrl?: string;
  createdAt: string;
  readAt?: string;
}

// Stubbed Notification Service
class NotificationService {
  private subscriptions: Map<string, (event: SystemEvent) => void> = new Map();

  async send(config: NotificationConfig, userIds: string[]): Promise<{ success: boolean; notificationIds: string[] }> {
    const ids = userIds.map((_, i) => `notif-${Date.now()}-${i}`);
    return { success: true, notificationIds: ids };
  }

  async sendToAll(config: NotificationConfig): Promise<{ success: boolean; count: number }> {
    return { success: true, count: 0 };
  }

  async getNotifications(userId: string, limit = 50): Promise<Notification[]> {
    return [];
  }

  async getUnreadCount(userId: string): Promise<number> {
    return 0;
  }

  async markAsRead(notificationId: string): Promise<boolean> {
    return true;
  }

  async markAllAsRead(userId: string): Promise<boolean> {
    return true;
  }

  async getPreferences(userId: string): Promise<NotificationPreference[]> {
    return [];
  }

  async updatePreferences(userId: string, preferences: Partial<NotificationPreference>[]): Promise<boolean> {
    return true;
  }

  subscribe(eventType: string, callback: (event: SystemEvent) => void): () => void {
    const id = `sub-${Date.now()}`;
    this.subscriptions.set(id, callback);
    return () => this.subscriptions.delete(id);
  }

  async publishEvent(event: Omit<SystemEvent, 'id' | 'createdAt'>): Promise<void> {
    const fullEvent: SystemEvent = {
      ...event,
      id: `event-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    this.subscriptions.forEach(callback => callback(fullEvent));
  }
}

export const notificationService = new NotificationService();
export default notificationService;
