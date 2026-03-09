import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useOfflineStore } from '../store/offlineStore';
import { offlineSyncManager } from '../services/offlineSync';

export const OfflineStatusBar: React.FC = () => {
  const { isOnline, syncStatus, pendingCount } = useOfflineStore();

  // Don't show anything if online and fully synced
  if (isOnline && pendingCount === 0 && syncStatus !== 'syncing') {
    return null;
  }

  const getStatusConfig = () => {
    if (!isOnline) {
      return {
        icon: 'cloud-offline',
        text: `Offline - ${pendingCount} pending`,
        backgroundColor: '#7F1D1D',
        textColor: '#FCA5A5',
      };
    }
    if (syncStatus === 'syncing') {
      return {
        icon: 'sync',
        text: 'Syncing...',
        backgroundColor: '#1E3A5F',
        textColor: '#93C5FD',
      };
    }
    if (pendingCount > 0) {
      return {
        icon: 'cloud-upload',
        text: `${pendingCount} pending changes`,
        backgroundColor: '#422006',
        textColor: '#FCD34D',
      };
    }
    return null;
  };

  const config = getStatusConfig();
  if (!config) return null;

  const handlePress = async () => {
    if (isOnline && pendingCount > 0) {
      await offlineSyncManager.syncPendingActions();
    }
  };

  return (
    <TouchableOpacity 
      style={[styles.container, { backgroundColor: config.backgroundColor }]}
      onPress={handlePress}
      disabled={!isOnline || syncStatus === 'syncing'}
    >
      <Ionicons name={config.icon as any} size={16} color={config.textColor} />
      <Text style={[styles.text, { color: config.textColor }]}>{config.text}</Text>
      {isOnline && pendingCount > 0 && syncStatus !== 'syncing' && (
        <Ionicons name="refresh" size={14} color={config.textColor} />
      )}
    </TouchableOpacity>
  );
};

export const OfflineBadge: React.FC<{ style?: any }> = ({ style }) => {
  const { isOnline, pendingCount } = useOfflineStore();

  if (isOnline && pendingCount === 0) {
    return null;
  }

  return (
    <View style={[styles.badge, style]}>
      <Ionicons 
        name={isOnline ? 'cloud-upload' : 'cloud-offline'} 
        size={12} 
        color={isOnline ? '#FCD34D' : '#FCA5A5'} 
      />
      {pendingCount > 0 && (
        <Text style={styles.badgeText}>{pendingCount}</Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 16,
    gap: 8,
  },
  text: {
    fontSize: 13,
    fontWeight: '500',
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#422006',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  badgeText: {
    color: '#FCD34D',
    fontSize: 11,
    fontWeight: '600',
  },
});
