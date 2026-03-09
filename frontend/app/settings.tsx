import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Stack, router } from 'expo-router';
import { pushNotificationService } from '@/src/services/pushNotifications';
import { offlineSyncManager } from '@/src/services/offlineSync';
import { useOfflineStore } from '@/src/store/offlineStore';

export default function SettingsScreen() {
  const [pushNotifications, setPushNotifications] = useState(true);
  const [locationTracking, setLocationTracking] = useState(true);
  const [darkMode, setDarkMode] = useState(true);
  const [isDownloading, setIsDownloading] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  
  const { isOnline, pendingCount, lastSyncTime, refreshState } = useOfflineStore();

  useEffect(() => {
    refreshState();
  }, []);

  const handleDownloadOfflineData = async () => {
    if (!isOnline) {
      Alert.alert('Offline', 'You need to be online to download data');
      return;
    }
    
    setIsDownloading(true);
    try {
      const data = await offlineSyncManager.downloadOfflineData();
      if (data) {
        Alert.alert('Success', 'Offline data downloaded successfully');
      } else {
        Alert.alert('Error', 'Failed to download offline data');
      }
    } catch (error) {
      Alert.alert('Error', 'An error occurred while downloading');
    } finally {
      setIsDownloading(false);
    }
  };

  const handleSyncNow = async () => {
    if (!isOnline) {
      Alert.alert('Offline', 'You need to be online to sync');
      return;
    }
    
    if (pendingCount === 0) {
      Alert.alert('Info', 'No pending changes to sync');
      return;
    }

    setIsSyncing(true);
    try {
      await offlineSyncManager.syncPendingActions();
      await refreshState();
      Alert.alert('Success', 'All changes synced successfully');
    } catch (error) {
      Alert.alert('Error', 'Failed to sync some changes');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleClearCache = () => {
    Alert.alert(
      'Clear Cache',
      'This will remove all cached offline data. You will need to download it again.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: async () => {
            await offlineSyncManager.clearCache();
            Alert.alert('Success', 'Cache cleared');
          },
        },
      ]
    );
  };

  const handleTestNotification = async () => {
    try {
      await pushNotificationService.scheduleLocalNotification(
        'Test Notification',
        'This is a test push notification from Junk Professionals CRM',
        { type: 'test' }
      );
      Alert.alert('Success', 'Test notification scheduled');
    } catch (error) {
      Alert.alert('Error', 'Failed to schedule notification');
    }
  };

  const formatLastSync = (timestamp: number | null) => {
    if (!timestamp) return 'Never';
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins} minutes ago`;
    if (diffMins < 1440) return `${Math.floor(diffMins / 60)} hours ago`;
    return date.toLocaleDateString();
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Stack.Screen options={{ headerShown: false }} />
      <ScrollView style={styles.scrollView}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#E2E8F0" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Settings</Text>
        </View>

        {/* Connection Status */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Connection Status</Text>
          <View style={styles.statusCard}>
            <View style={styles.statusRow}>
              <View style={styles.statusInfo}>
                <View style={[styles.statusDot, { backgroundColor: isOnline ? '#10B981' : '#EF4444' }]} />
                <Text style={styles.statusText}>{isOnline ? 'Online' : 'Offline'}</Text>
              </View>
              <Text style={styles.statusDetail}>
                {pendingCount > 0 ? `${pendingCount} pending` : 'All synced'}
              </Text>
            </View>
            <View style={styles.statusRow}>
              <Text style={styles.statusLabel}>Last Sync</Text>
              <Text style={styles.statusDetail}>{formatLastSync(lastSyncTime)}</Text>
            </View>
          </View>
        </View>

        {/* Offline & Sync */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Offline & Sync</Text>
          <View style={styles.settingsList}>
            <TouchableOpacity 
              style={styles.settingItem} 
              onPress={handleDownloadOfflineData}
              disabled={isDownloading || !isOnline}
            >
              <View style={styles.settingInfo}>
                <Ionicons name="cloud-download" size={22} color={isOnline ? '#3B82F6' : '#64748B'} />
                <View>
                  <Text style={styles.settingLabel}>Download Offline Data</Text>
                  <Text style={styles.settingDescription}>Cache data for offline use</Text>
                </View>
              </View>
              {isDownloading ? (
                <ActivityIndicator size="small" color="#3B82F6" />
              ) : (
                <Ionicons name="chevron-forward" size={20} color="#64748B" />
              )}
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={styles.settingItem}
              onPress={handleSyncNow}
              disabled={isSyncing || !isOnline || pendingCount === 0}
            >
              <View style={styles.settingInfo}>
                <Ionicons name="sync" size={22} color={isOnline && pendingCount > 0 ? '#10B981' : '#64748B'} />
                <View>
                  <Text style={styles.settingLabel}>Sync Now</Text>
                  <Text style={styles.settingDescription}>
                    {pendingCount > 0 ? `${pendingCount} changes pending` : 'All changes synced'}
                  </Text>
                </View>
              </View>
              {isSyncing ? (
                <ActivityIndicator size="small" color="#10B981" />
              ) : (
                <Ionicons name="chevron-forward" size={20} color="#64748B" />
              )}
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.settingItem} onPress={handleClearCache}>
              <View style={styles.settingInfo}>
                <Ionicons name="trash" size={22} color="#EF4444" />
                <View>
                  <Text style={styles.settingLabel}>Clear Cache</Text>
                  <Text style={styles.settingDescription}>Remove all cached data</Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#64748B" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Notifications */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Notifications</Text>
          <View style={styles.settingsList}>
            <View style={styles.settingItem}>
              <View style={styles.settingInfo}>
                <Ionicons name="notifications" size={22} color="#64748B" />
                <Text style={styles.settingLabel}>Push Notifications</Text>
              </View>
              <Switch
                value={pushNotifications}
                onValueChange={setPushNotifications}
                trackColor={{ false: '#334155', true: '#10B98150' }}
                thumbColor={pushNotifications ? '#10B981' : '#64748B'}
              />
            </View>
            <TouchableOpacity style={styles.settingItem} onPress={handleTestNotification}>
              <View style={styles.settingInfo}>
                <Ionicons name="paper-plane" size={22} color="#8B5CF6" />
                <View>
                  <Text style={styles.settingLabel}>Test Notification</Text>
                  <Text style={styles.settingDescription}>Send a test push notification</Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#64748B" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Location */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Location</Text>
          <View style={styles.settingsList}>
            <View style={styles.settingItem}>
              <View style={styles.settingInfo}>
                <Ionicons name="location" size={22} color="#64748B" />
                <Text style={styles.settingLabel}>Background Tracking</Text>
              </View>
              <Switch
                value={locationTracking}
                onValueChange={setLocationTracking}
                trackColor={{ false: '#334155', true: '#10B98150' }}
                thumbColor={locationTracking ? '#10B981' : '#64748B'}
              />
            </View>
          </View>
          <Text style={styles.settingNote}>
            Required for clock in/out geofence verification
          </Text>
        </View>

        {/* Appearance */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Appearance</Text>
          <View style={styles.settingsList}>
            <View style={styles.settingItem}>
              <View style={styles.settingInfo}>
                <Ionicons name="moon" size={22} color="#64748B" />
                <Text style={styles.settingLabel}>Dark Mode</Text>
              </View>
              <Switch
                value={darkMode}
                onValueChange={setDarkMode}
                trackColor={{ false: '#334155', true: '#10B98150' }}
                thumbColor={darkMode ? '#10B981' : '#64748B'}
              />
            </View>
          </View>
        </View>

        {/* About */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>About</Text>
          <View style={styles.settingsList}>
            <View style={styles.settingItem}>
              <View style={styles.settingInfo}>
                <Ionicons name="information-circle" size={22} color="#64748B" />
                <Text style={styles.settingLabel}>Version</Text>
              </View>
              <Text style={styles.settingValue}>1.0.0</Text>
            </View>
            <TouchableOpacity style={styles.settingItem}>
              <View style={styles.settingInfo}>
                <Ionicons name="document-text" size={22} color="#64748B" />
                <Text style={styles.settingLabel}>Terms of Service</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#64748B" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.settingItem}>
              <View style={styles.settingInfo}>
                <Ionicons name="shield-checkmark" size={22} color="#64748B" />
                <Text style={styles.settingLabel}>Privacy Policy</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#64748B" />
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F172A',
  },
  scrollView: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    paddingBottom: 10,
  },
  backButton: {
    marginRight: 16,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  section: {
    padding: 20,
    paddingTop: 10,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748B',
    textTransform: 'uppercase',
    marginBottom: 12,
    marginLeft: 4,
  },
  statusCard: {
    backgroundColor: '#1E293B',
    borderRadius: 12,
    padding: 16,
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  statusInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 8,
  },
  statusText: {
    color: '#E2E8F0',
    fontSize: 16,
    fontWeight: '500',
  },
  statusLabel: {
    color: '#94A3B8',
    fontSize: 14,
  },
  statusDetail: {
    color: '#64748B',
    fontSize: 14,
  },
  settingsList: {
    backgroundColor: '#1E293B',
    borderRadius: 12,
    overflow: 'hidden',
  },
  settingItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#334155',
  },
  settingInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  settingLabel: {
    color: '#E2E8F0',
    fontSize: 16,
  },
  settingDescription: {
    color: '#64748B',
    fontSize: 12,
    marginTop: 2,
  },
  settingValue: {
    color: '#64748B',
    fontSize: 14,
  },
  settingNote: {
    color: '#64748B',
    fontSize: 12,
    marginTop: 8,
    marginLeft: 4,
  },
});
