import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import { router } from 'expo-router';
import api from './api';

// Configure notification behavior
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export interface PushNotificationData {
  type?: string;
  route?: string;
  id?: string;
  [key: string]: any;
}

class PushNotificationService {
  private expoPushToken: string | null = null;
  private notificationListener: any = null;
  private responseListener: any = null;

  async initialize(): Promise<string | null> {
    try {
      // Request permissions
      const token = await this.registerForPushNotifications();
      
      if (token) {
        this.expoPushToken = token;
        // Register token with backend
        await this.sendTokenToBackend(token);
      }

      // Set up listeners
      this.setupListeners();

      return token;
    } catch (error) {
      console.log('Push notification initialization error:', error);
      return null;
    }
  }

  private async registerForPushNotifications(): Promise<string | null> {
    let token: string | null = null;

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'default',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#10B981',
      });
    }

    if (Device.isDevice) {
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;

      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }

      if (finalStatus !== 'granted') {
        console.log('Push notification permission not granted');
        return null;
      }

      try {
        const pushToken = await Notifications.getExpoPushTokenAsync({
          projectId: 'your-project-id', // This would be from app.json
        });
        token = pushToken.data;
      } catch (error) {
        // For web or when Expo push token fails, use device push token
        try {
          const deviceToken = await Notifications.getDevicePushTokenAsync();
          token = deviceToken.data as string;
        } catch (e) {
          console.log('Could not get push token:', e);
        }
      }
    } else {
      console.log('Push notifications require a physical device');
    }

    return token;
  }

  private async sendTokenToBackend(token: string): Promise<void> {
    try {
      await api.post('/users/device-token', {
        token,
        platform: Platform.OS,
        device_type: Device.modelName || 'unknown',
      });
      console.log('Push token registered with backend');
    } catch (error) {
      console.log('Failed to register push token with backend:', error);
    }
  }

  private setupListeners(): void {
    // Handle notification received while app is in foreground
    this.notificationListener = Notifications.addNotificationReceivedListener(
      (notification) => {
        console.log('Notification received:', notification);
        // You can update local state or show in-app notification here
      }
    );

    // Handle notification tap (when user taps on notification)
    this.responseListener = Notifications.addNotificationResponseReceivedListener(
      (response) => {
        const data = response.notification.request.content.data as PushNotificationData;
        this.handleNotificationTap(data);
      }
    );
  }

  private handleNotificationTap(data: PushNotificationData): void {
    console.log('Notification tapped:', data);

    // Navigate based on notification type
    switch (data.type) {
      case 'task':
        router.push('/tasks');
        break;
      case 'schedule':
        router.push('/(tabs)/schedule');
        break;
      case 'message':
      case 'chat':
        router.push('/chat');
        break;
      case 'revenue':
        router.push('/(tabs)/revenue');
        break;
      case 'time_off':
        router.push('/timeoff');
        break;
      case 'training':
        router.push('/training');
        break;
      default:
        // Navigate to notifications screen
        router.push('/notifications');
        break;
    }
  }

  // Schedule a local notification
  async scheduleLocalNotification(
    title: string,
    body: string,
    data?: PushNotificationData,
    trigger?: Notifications.NotificationTriggerInput
  ): Promise<string> {
    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        data,
        sound: true,
      },
      trigger: trigger || null, // null = immediate
    });
    return id;
  }

  // Cancel a scheduled notification
  async cancelNotification(id: string): Promise<void> {
    await Notifications.cancelScheduledNotificationAsync(id);
  }

  // Cancel all notifications
  async cancelAllNotifications(): Promise<void> {
    await Notifications.cancelAllScheduledNotificationsAsync();
  }

  // Get badge count
  async getBadgeCount(): Promise<number> {
    return await Notifications.getBadgeCountAsync();
  }

  // Set badge count
  async setBadgeCount(count: number): Promise<void> {
    await Notifications.setBadgeCountAsync(count);
  }

  // Clean up listeners
  cleanup(): void {
    if (this.notificationListener) {
      Notifications.removeNotificationSubscription(this.notificationListener);
    }
    if (this.responseListener) {
      Notifications.removeNotificationSubscription(this.responseListener);
    }
  }

  getToken(): string | null {
    return this.expoPushToken;
  }
}

export const pushNotificationService = new PushNotificationService();
