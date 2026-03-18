import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { trucksAPI } from '@/src/services/api';

interface Truck {
  id: string;
  name: string;
  license_plate?: string;
  color?: string;
  type?: string;
  status?: string;
  assigned_to?: string;
  assigned_to_name?: string;
  service_area_id?: string;
  service_area_name?: string;
  last_location?: { lat: number; lng: number; speed?: number; heading?: number; ignition?: boolean };
  last_location_time?: string;
}

export default function FleetScreen() {
  const [trucks, setTrucks] = useState<Truck[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchTrucks = async () => {
    try {
      const response = await trucksAPI.getAll();
      const data = Array.isArray(response.data) ? response.data : [];
      setTrucks(data);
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

  const getStatusColor = (truck: Truck) => {
    if (truck.last_location?.ignition) return '#10B981';
    if (truck.last_location) return '#F59E0B';
    return '#64748B';
  };

  const getStatusLabel = (truck: Truck) => {
    if (truck.last_location?.ignition) return 'Running';
    if (truck.last_location) return 'Parked';
    return 'No Data';
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#3B82F6" />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} tintColor="#3B82F6" />
        }
      >
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#E2E8F0" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Fleet ({trucks.length})</Text>
          <View style={{ width: 32 }} />
        </View>

        <View style={styles.section}>
          {trucks.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="car-outline" size={48} color="#64748B" />
              <Text style={styles.emptyText}>No trucks found</Text>
            </View>
          ) : (
            trucks.map((truck) => (
              <View key={truck.id} style={styles.truckCard}>
                <View style={styles.truckHeader}>
                  <View style={styles.truckLeft}>
                    <View style={[styles.truckIcon, { backgroundColor: getStatusColor(truck) + '20' }]}>
                      <Ionicons name="car" size={24} color={getStatusColor(truck)} />
                    </View>
                    <View>
                      <Text style={styles.truckName}>{truck.name}</Text>
                      {truck.license_plate && (
                        <Text style={styles.truckPlate}>{truck.license_plate}</Text>
                      )}
                    </View>
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: getStatusColor(truck) + '20' }]}>
                    <View style={[styles.statusDot, { backgroundColor: getStatusColor(truck) }]} />
                    <Text style={[styles.statusText, { color: getStatusColor(truck) }]}>
                      {getStatusLabel(truck)}
                    </Text>
                  </View>
                </View>

                <View style={styles.truckDetails}>
                  {truck.service_area_name && (
                    <View style={styles.detailRow}>
                      <Ionicons name="map-outline" size={15} color="#64748B" />
                      <Text style={styles.detailText}>Area: {truck.service_area_name}</Text>
                    </View>
                  )}
                  {truck.assigned_to_name && (
                    <View style={styles.detailRow}>
                      <Ionicons name="person-outline" size={15} color="#64748B" />
                      <Text style={styles.detailText}>Driver: {truck.assigned_to_name}</Text>
                    </View>
                  )}
                  {truck.last_location && (
                    <View style={styles.detailRow}>
                      <Ionicons name="location-outline" size={15} color="#64748B" />
                      <Text style={styles.detailText}>
                        {truck.last_location.lat.toFixed(4)}, {truck.last_location.lng.toFixed(4)}
                      </Text>
                    </View>
                  )}
                  {truck.last_location?.speed != null && (
                    <View style={styles.detailRow}>
                      <Ionicons name="speedometer-outline" size={15} color="#64748B" />
                      <Text style={styles.detailText}>{truck.last_location.speed} km/h</Text>
                    </View>
                  )}
                  {truck.color && (
                    <View style={styles.detailRow}>
                      <Ionicons name="color-palette-outline" size={15} color="#64748B" />
                      <Text style={styles.detailText}>Color: {truck.color}</Text>
                    </View>
                  )}
                </View>
              </View>
            ))
          )}
        </View>
        <View style={{ height: 20 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F172A' },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scrollView: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 20, paddingBottom: 10 },
  backButton: { padding: 4 },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: '#FFFFFF' },
  section: { paddingHorizontal: 20 },
  emptyState: { alignItems: 'center', padding: 40, backgroundColor: '#1E293B', borderRadius: 12 },
  emptyText: { color: '#64748B', marginTop: 12, fontSize: 14 },
  truckCard: { backgroundColor: '#1E293B', borderRadius: 14, padding: 16, marginBottom: 12 },
  truckHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  truckLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  truckIcon: { width: 44, height: 44, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  truckName: { color: '#E2E8F0', fontSize: 16, fontWeight: '600' },
  truckPlate: { color: '#64748B', fontSize: 13, marginTop: 2 },
  statusBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10, gap: 6 },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  statusText: { fontSize: 12, fontWeight: '600' },
  truckDetails: { backgroundColor: '#0F172A', borderRadius: 10, padding: 12, gap: 8 },
  detailRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  detailText: { color: '#94A3B8', fontSize: 13 },
});
