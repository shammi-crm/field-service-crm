import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Stack, router } from 'expo-router';
import api from '@/src/services/api';

export default function GeofenceManagementScreen() {
  const [geofences, setGeofences] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchGeofences = async () => {
    try {
      const response = await api.get('/geofences');
      setGeofences(response.data?.geofences || response.data || []);
    } catch (error) {
      console.log('Error fetching geofences:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchGeofences();
  }, []);

  const onRefresh = async () => {
    setIsRefreshing(true);
    await fetchGeofences();
    setIsRefreshing(false);
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#10B981" />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Stack.Screen options={{ headerShown: false }} />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#E2E8F0" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Geofence Management</Text>
        <TouchableOpacity>
          <Ionicons name="add-circle" size={28} color="#10B981" />
        </TouchableOpacity>
      </View>

      {/* Info Card */}
      <View style={styles.infoCard}>
        <Ionicons name="information-circle" size={24} color="#3B82F6" />
        <Text style={styles.infoText}>
          Geofences define work zones where employees can clock in/out. 
          Employees must be within the geofence radius to track time.
        </Text>
      </View>

      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} tintColor="#10B981" />
        }
      >
        {geofences.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="location-outline" size={64} color="#64748B" />
            <Text style={styles.emptyText}>No geofences configured</Text>
            <Text style={styles.emptySubtext}>Add a geofence to enable location-based clock in/out</Text>
            <TouchableOpacity style={styles.addButton}>
              <Ionicons name="add" size={20} color="#FFFFFF" />
              <Text style={styles.addButtonText}>Add Geofence</Text>
            </TouchableOpacity>
          </View>
        ) : (
          geofences.map((geofence) => (
            <TouchableOpacity key={geofence.id} style={styles.geofenceCard}>
              <View style={styles.geofenceHeader}>
                <View style={styles.geofenceIcon}>
                  <Ionicons name="location" size={24} color="#10B981" />
                </View>
                <View style={styles.geofenceInfo}>
                  <Text style={styles.geofenceName}>{geofence.name}</Text>
                  <Text style={styles.geofenceAddress}>{geofence.address || 'No address'}</Text>
                </View>
                <View style={[
                  styles.statusBadge,
                  { backgroundColor: geofence.is_active ? '#10B98120' : '#EF444420' }
                ]}>
                  <Text style={[
                    styles.statusText,
                    { color: geofence.is_active ? '#10B981' : '#EF4444' }
                  ]}>
                    {geofence.is_active ? 'Active' : 'Inactive'}
                  </Text>
                </View>
              </View>
              
              <View style={styles.geofenceDetails}>
                <View style={styles.detailItem}>
                  <Ionicons name="radio-button-on" size={16} color="#64748B" />
                  <Text style={styles.detailText}>Radius: {geofence.radius || 100}m</Text>
                </View>
                <View style={styles.detailItem}>
                  <Ionicons name="navigate" size={16} color="#64748B" />
                  <Text style={styles.detailText}>
                    {geofence.latitude?.toFixed(4)}, {geofence.longitude?.toFixed(4)}
                  </Text>
                </View>
              </View>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F172A' },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scrollView: { flex: 1, padding: 20 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    paddingBottom: 10,
  },
  backButton: { padding: 4 },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: '#FFFFFF' },
  infoCard: {
    flexDirection: 'row',
    backgroundColor: '#1E3A5F',
    marginHorizontal: 20,
    padding: 14,
    borderRadius: 12,
    gap: 12,
    marginBottom: 10,
  },
  infoText: { flex: 1, color: '#94A3B8', fontSize: 13, lineHeight: 18 },
  emptyState: { alignItems: 'center', paddingTop: 60 },
  emptyText: { color: '#E2E8F0', fontSize: 18, marginTop: 16, fontWeight: '600' },
  emptySubtext: { color: '#64748B', fontSize: 14, marginTop: 4, textAlign: 'center', paddingHorizontal: 40 },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#10B981',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 10,
    marginTop: 20,
    gap: 8,
  },
  addButtonText: { color: '#FFFFFF', fontSize: 15, fontWeight: '600' },
  geofenceCard: {
    backgroundColor: '#1E293B',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  geofenceHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
  geofenceIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#10B98120',
    justifyContent: 'center',
    alignItems: 'center',
  },
  geofenceInfo: { flex: 1, marginLeft: 12 },
  geofenceName: { fontSize: 16, fontWeight: '600', color: '#E2E8F0' },
  geofenceAddress: { fontSize: 13, color: '#64748B', marginTop: 2 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  statusText: { fontSize: 12, fontWeight: '600' },
  geofenceDetails: {
    flexDirection: 'row',
    gap: 20,
    backgroundColor: '#0F172A',
    padding: 12,
    borderRadius: 10,
  },
  detailItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  detailText: { color: '#94A3B8', fontSize: 13 },
});
