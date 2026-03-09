import { create } from 'zustand';
import { offlineSyncManager, OfflineAction } from '../services/offlineSync';

type SyncStatus = 'online' | 'offline' | 'syncing' | 'synced' | 'error';

interface OfflineState {
  isOnline: boolean;
  syncStatus: SyncStatus;
  pendingCount: number;
  lastSyncTime: number | null;
  setSyncStatus: (status: SyncStatus) => void;
  setIsOnline: (online: boolean) => void;
  setPendingCount: (count: number) => void;
  setLastSyncTime: (time: number | null) => void;
  refreshState: () => Promise<void>;
}

export const useOfflineStore = create<OfflineState>((set, get) => ({
  isOnline: true,
  syncStatus: 'online',
  pendingCount: 0,
  lastSyncTime: null,

  setSyncStatus: (status) => set({ syncStatus: status }),
  setIsOnline: (online) => set({ isOnline: online, syncStatus: online ? 'online' : 'offline' }),
  setPendingCount: (count) => set({ pendingCount: count }),
  setLastSyncTime: (time) => set({ lastSyncTime: time }),

  refreshState: async () => {
    const isOnline = offlineSyncManager.getIsOnline();
    const pendingCount = await offlineSyncManager.getPendingCount();
    const lastSyncTime = await offlineSyncManager.getLastSyncTime();

    set({
      isOnline,
      pendingCount,
      lastSyncTime,
      syncStatus: isOnline ? (pendingCount > 0 ? 'syncing' : 'online') : 'offline',
    });
  },
}));
