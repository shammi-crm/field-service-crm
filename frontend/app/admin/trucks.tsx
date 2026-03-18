import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Stack, router } from 'expo-router';
import api from '@/src/services/api';

export default function TruckManagementScreen() {
  const [trucks, setTrucks] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchTrucks = async () => {
    try {
      const response = await api.get('/trucks');
      setTrucks(response.data?.trucks || response.data || []);
    } catch (error) {
      console.log('Error fetching trucks:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTrucks();
  }, []);

  const onRefresh = async () => {
    setIsRefreshing(true);
    await fetchTrucks();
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
        <Text style={styles.headerTitle}>Fleet Management</Text>
        <TouchableOpacity>
          <Ionicons name="add-circle" size={28} color="#10B981" />
        </TouchableOpacity>
      </View>

      {/* Stats */}
      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Ionicons name="car" size={24} color="#3B82F6" />
          <Text style={styles.statNumber}>{trucks.length}</Text>
          <Text style={styles.statLabel}>Total Vehicles</Text>
        </View>
        <View style={styles.statCard}>
          <Ionicons name="checkmark-circle" size={24} color="#10B981" />
          <Text style={styles.statNumber}>
            {trucks.filter(t => t.status === 'active').length}
          </Text>
          <Text style={styles.statLabel}>Active</Text>
        </View>
        <View style={styles.statCard}>
          <Ionicons name="build" size={24} color="#F59E0B" />
          <Text style={styles.statNumber}>
            {trucks.filter(t => t.status === 'maintenance').length}
          </Text>
          <Text style={styles.statLabel}>Maintenance</Text>
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} tintColor="#10B981" />
        }
      >
        {trucks.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="car-outline" size={64} color="#64748B" />
            <Text style={styles.emptyText}>No vehicles registered</Text>
            <Text style={styles.emptySubtext}>Add vehicles to your fleet</Text>
          </View>
        ) : (
          trucks.map((truck) => (
            <TouchableOpacity key={truck.id} style={styles.truckCard}>
              <View style={styles.truckHeader}>
                <View style={styles.truckIcon}>
                  <Ionicons name="car" size={28} color="#3B82F6" />
                </View>
                <View style={styles.truckInfo}>
                  <Text style={styles.truckName}>{truck.name || truck.number}</Text>
                  <Text style={styles.truckPlate}>{truck.license_plate || 'No plate'}</Text>
                </View>
                <View style={[
                  styles.statusBadge,
                  { backgroundColor: truck.status === 'active' ? '#10B98120' : '#F59E0B20' }
                ]}>
                  <Text style={[
                    styles.statusText,
                    { color: truck.status === 'active' ? '#10B981' : '#F59E0B' }
                  ]}>
                    {truck.status || 'Active'}
                  </Text>
                </View>
              </View>
              
              <View style={styles.truckDetails}>
                {truck.assigned_to && (
                  <View style={styles.detailItem}>
                    <Ionicons name="person" size={16} color="#64748B" />
                    <Text style={styles.detailText}>Assigned: {truck.assigned_to}</Text>
                  </View>
                )}
                {truck.last_location && (
                  <View style={styles.detailItem}>
                    <Ionicons name="location" size={16} color="#64748B" />
                    <Text style={styles.detailText}>Last seen: {truck.last_location}</Text>
                  </View>
                )}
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
  statsRow: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 10,
    marginBottom: 10,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#1E293B',
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  statNumber: { fontSize: 22, fontWeight: 'bold', color: '#FFFFFF', marginTop: 6 },
  statLabel: { fontSize: 11, color: '#64748B', marginTop: 2 },
  emptyState: { alignItems: 'center', paddingTop: 60 },
  emptyText: { color: '#E2E8F0', fontSize: 18, marginTop: 16, fontWeight: '600' },
  emptySubtext: { color: '#64748B', fontSize: 14, marginTop: 4 },
  truckCard: {
    backgroundColor: '#1E293B',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  truckHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  truckIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#3B82F620',
    justifyContent: 'center',
    alignItems: 'center',
  },
  truckInfo: { flex: 1, marginLeft: 12 },
  truckName: { fontSize: 17, fontWeight: '600', color: '#E2E8F0' },
  truckPlate: { fontSize: 14, color: '#64748B', marginTop: 2 },
  statusBadge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 14 },
  statusText: { fontSize: 12, fontWeight: '600', textTransform: 'capitalize' },
  truckDetails: { gap: 8 },
  detailItem: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  detailText: { color: '#94A3B8', fontSize: 14 },
});
