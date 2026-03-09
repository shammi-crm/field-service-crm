import React, { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useAuthStore } from '@/src/store/authStore';
import { useOfflineStore } from '@/src/store/offlineStore';
import { LoadingScreen } from '@/src/components/LoadingScreen';
import { pushNotificationService } from '@/src/services/pushNotifications';
import { offlineSyncManager } from '@/src/services/offlineSync';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2,
      staleTime: 1000 * 60 * 5, // 5 minutes
    },
  },
});

function RootLayoutNav() {
  const { isLoading, loadUser, isAuthenticated } = useAuthStore();
  const { refreshState, setSyncStatus, setIsOnline } = useOfflineStore();

  useEffect(() => {
    loadUser();
  }, []);

  // Initialize push notifications and offline sync when authenticated
  useEffect(() => {
    if (isAuthenticated) {
      // Initialize push notifications
      pushNotificationService.initialize().then((token) => {
        if (token) {
          console.log('Push notifications initialized');
        }
      });

      // Initialize offline sync
      offlineSyncManager.initialize().then(() => {
        console.log('Offline sync initialized');
        refreshState();
      });

      // Listen for sync status changes
      const unsubscribe = offlineSyncManager.addSyncListener((status) => {
        setSyncStatus(status);
        if (status === 'offline') {
          setIsOnline(false);
        } else if (status !== 'error') {
          setIsOnline(true);
        }
      });

      // Download offline data bundle
      offlineSyncManager.downloadOfflineData();

      return () => {
        unsubscribe();
        pushNotificationService.cleanup();
        offlineSyncManager.cleanup();
      };
    }
  }, [isAuthenticated]);

  if (isLoading) {
    return <LoadingScreen message="Loading..." />;
  }

  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: '#0F172A' },
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="(tabs)" />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <QueryClientProvider client={queryClient}>
        <RootLayoutNav />
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}
