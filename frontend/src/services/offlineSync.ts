import AsyncStorage from '@react-native-async-storage/async-storage';
import NetInfo, { NetInfoState } from '@react-native-community/netinfo';
import { offlineAPI, dailyRevenueAPI, tasksAPI, timeTrackingAPI } from './api';

// Storage keys
const STORAGE_KEYS = {
  OFFLINE_QUEUE: '@junk_pro_offline_queue',
  CACHED_DATA: '@junk_pro_cached_data',
  LAST_SYNC: '@junk_pro_last_sync',
  USER_DATA: '@junk_pro_user_data',
  REVENUE_ENTRIES: '@junk_pro_revenue_entries',
  TASKS: '@junk_pro_tasks',
  SCHEDULE: '@junk_pro_schedule',
};

export interface OfflineAction {
  id: string;
  type: 'clock_in' | 'clock_out' | 'revenue_create' | 'revenue_update' | 'task_update' | 'task_acknowledge';
  endpoint: string;
  method: 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  data: any;
  timestamp: number;
  retryCount: number;
}

export interface CachedData {
  revenueEntries?: any[];
  tasks?: any[];
  schedule?: any[];
  trucks?: any[];
  users?: any[];
  lastUpdated: number;
}

class OfflineSyncManager {
  private isOnline: boolean = true;
  private isSyncing: boolean = false;
  private syncListeners: ((status: 'syncing' | 'synced' | 'offline' | 'error') => void)[] = [];
  private unsubscribeNetInfo: (() => void) | null = null;

  async initialize(): Promise<void> {
    // Check initial network state
    const state = await NetInfo.fetch();
    this.isOnline = state.isConnected === true;

    // Subscribe to network changes
    this.unsubscribeNetInfo = NetInfo.addEventListener((state: NetInfoState) => {
      const wasOffline = !this.isOnline;
      this.isOnline = state.isConnected === true;

      console.log('Network state changed:', this.isOnline ? 'Online' : 'Offline');

      // If we just came back online, sync pending actions
      if (wasOffline && this.isOnline) {
        this.syncPendingActions();
      }
    });

    // Initial sync if online
    if (this.isOnline) {
      await this.syncPendingActions();
    }
  }

  // Add listener for sync status changes
  addSyncListener(listener: (status: 'syncing' | 'synced' | 'offline' | 'error') => void): () => void {
    this.syncListeners.push(listener);
    return () => {
      this.syncListeners = this.syncListeners.filter(l => l !== listener);
    };
  }

  private notifyListeners(status: 'syncing' | 'synced' | 'offline' | 'error'): void {
    this.syncListeners.forEach(listener => listener(status));
  }

  // Check if device is online
  getIsOnline(): boolean {
    return this.isOnline;
  }

  // Queue an action for offline sync
  async queueAction(action: Omit<OfflineAction, 'id' | 'timestamp' | 'retryCount'>): Promise<void> {
    const offlineAction: OfflineAction = {
      ...action,
      id: `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      timestamp: Date.now(),
      retryCount: 0,
    };

    const queue = await this.getOfflineQueue();
    queue.push(offlineAction);
    await AsyncStorage.setItem(STORAGE_KEYS.OFFLINE_QUEUE, JSON.stringify(queue));

    console.log('Action queued for offline sync:', offlineAction.type);

    // Try to sync immediately if online
    if (this.isOnline) {
      this.syncPendingActions();
    }
  }

  // Get pending offline actions
  async getOfflineQueue(): Promise<OfflineAction[]> {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.OFFLINE_QUEUE);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('Error getting offline queue:', error);
      return [];
    }
  }

  // Sync all pending actions
  async syncPendingActions(): Promise<void> {
    if (!this.isOnline || this.isSyncing) {
      return;
    }

    this.isSyncing = true;
    this.notifyListeners('syncing');

    try {
      const queue = await this.getOfflineQueue();
      
      if (queue.length === 0) {
        this.isSyncing = false;
        this.notifyListeners('synced');
        return;
      }

      console.log(`Syncing ${queue.length} pending actions...`);

      const successfulIds: string[] = [];
      const failedActions: OfflineAction[] = [];

      for (const action of queue) {
        try {
          await this.executeAction(action);
          successfulIds.push(action.id);
          console.log(`Action synced: ${action.type}`);
        } catch (error) {
          console.error(`Failed to sync action: ${action.type}`, error);
          action.retryCount++;
          
          // Keep action if retry count is below 5
          if (action.retryCount < 5) {
            failedActions.push(action);
          } else {
            console.log(`Action dropped after 5 retries: ${action.type}`);
          }
        }
      }

      // Update queue with only failed actions
      await AsyncStorage.setItem(STORAGE_KEYS.OFFLINE_QUEUE, JSON.stringify(failedActions));

      if (failedActions.length === 0) {
        this.notifyListeners('synced');
        await this.updateLastSyncTime();
      } else {
        this.notifyListeners('error');
      }

      console.log(`Sync complete. Success: ${successfulIds.length}, Failed: ${failedActions.length}`);
    } catch (error) {
      console.error('Sync error:', error);
      this.notifyListeners('error');
    } finally {
      this.isSyncing = false;
    }
  }

  // Execute a single offline action
  private async executeAction(action: OfflineAction): Promise<void> {
    switch (action.type) {
      case 'clock_in':
        await timeTrackingAPI.clockIn(action.data.location);
        break;
      case 'clock_out':
        await timeTrackingAPI.clockOut(action.data.location);
        break;
      case 'revenue_create':
        await dailyRevenueAPI.create(action.data);
        break;
      case 'revenue_update':
        await dailyRevenueAPI.update(action.data.id, action.data);
        break;
      case 'task_update':
        await tasksAPI.update(action.data.id, action.data);
        break;
      case 'task_acknowledge':
        await tasksAPI.acknowledge(action.data.id);
        break;
      default:
        throw new Error(`Unknown action type: ${action.type}`);
    }
  }

  // Download and cache data for offline use
  async downloadOfflineData(): Promise<CachedData | null> {
    if (!this.isOnline) {
      console.log('Cannot download offline data - device is offline');
      return null;
    }

    try {
      const response = await offlineAPI.getDataBundle();
      const data = response.data;

      const cachedData: CachedData = {
        revenueEntries: data.revenue_entries || [],
        tasks: data.tasks || [],
        schedule: data.schedule || [],
        trucks: data.trucks || [],
        users: data.users || [],
        lastUpdated: Date.now(),
      };

      await AsyncStorage.setItem(STORAGE_KEYS.CACHED_DATA, JSON.stringify(cachedData));
      console.log('Offline data cached successfully');

      return cachedData;
    } catch (error) {
      console.error('Failed to download offline data:', error);
      return null;
    }
  }

  // Get cached data
  async getCachedData(): Promise<CachedData | null> {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.CACHED_DATA);
      return data ? JSON.parse(data) : null;
    } catch (error) {
      console.error('Error getting cached data:', error);
      return null;
    }
  }

  // Cache specific data type
  async cacheData(key: string, data: any): Promise<void> {
    try {
      await AsyncStorage.setItem(key, JSON.stringify(data));
    } catch (error) {
      console.error(`Error caching ${key}:`, error);
    }
  }

  // Get specific cached data
  async getCached<T>(key: string): Promise<T | null> {
    try {
      const data = await AsyncStorage.getItem(key);
      return data ? JSON.parse(data) : null;
    } catch (error) {
      console.error(`Error getting cached ${key}:`, error);
      return null;
    }
  }

  // Update last sync timestamp
  private async updateLastSyncTime(): Promise<void> {
    await AsyncStorage.setItem(STORAGE_KEYS.LAST_SYNC, Date.now().toString());
  }

  // Get last sync time
  async getLastSyncTime(): Promise<number | null> {
    try {
      const time = await AsyncStorage.getItem(STORAGE_KEYS.LAST_SYNC);
      return time ? parseInt(time, 10) : null;
    } catch (error) {
      return null;
    }
  }

  // Get pending action count
  async getPendingCount(): Promise<number> {
    const queue = await this.getOfflineQueue();
    return queue.length;
  }

  // Clear all cached data
  async clearCache(): Promise<void> {
    try {
      await AsyncStorage.multiRemove([
        STORAGE_KEYS.CACHED_DATA,
        STORAGE_KEYS.REVENUE_ENTRIES,
        STORAGE_KEYS.TASKS,
        STORAGE_KEYS.SCHEDULE,
      ]);
      console.log('Cache cleared');
    } catch (error) {
      console.error('Error clearing cache:', error);
    }
  }

  // Clean up
  cleanup(): void {
    if (this.unsubscribeNetInfo) {
      this.unsubscribeNetInfo();
    }
  }
}

export const offlineSyncManager = new OfflineSyncManager();
