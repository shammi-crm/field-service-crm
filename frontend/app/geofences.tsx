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
import { geofencesAPI } from '@/src/services/api';

interface Geofence {
  id: string;
  name: string;
  description?: string;
  address?: string;
  center_lat: number;
  center_lng: number;
  radius_meters: number;
  geofence_type: string;
  color: string;
  is_active: boolean;
  notify_on_enter: boolean;
  notify_on_exit: boolean;
  label?: string;
  service_area_id?: string;
}

export default function GeofencesScreen() {
  const [geofences, setGeofences] = useState<Geofence[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchGeofences = async () => {
    try {
      const response = await geofencesAPI.getAll();
      const data = Array.isArray(response.data) ? response.data : [];
      setGeofences(data);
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

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'office': return 'business';
      case 'yard': return 'construct';
      case 'client': return 'people';
      case 'job_site': return 'hammer';
      default: return 'location';
    }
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
          <Text style={styles.headerTitle}>Work Zones ({geofences.length})</Text>
          <View style={{ width: 32 }} />
        </View>

        <View style={styles.section}>
          {geofences.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="location-outline" size={48} color="#64748B" />
              <Text style={styles.emptyText}>No geofences configured</Text>
            </View>
          ) : (
            geofences.map((geo) => (
              <View key={geo.id} style={[styles.geoCard, { borderLeftColor: geo.color }]}>
                <View style={styles.geoHeader}>
                  <View style={styles.geoLeft}>
                    <View style={[styles.geoIcon, { backgroundColor: geo.color + '20' }]}>
                      <Ionicons name={getTypeIcon(geo.geofence_type) as any} size={22} color={geo.color} />
                    </View>
                    <View>
                      <Text style={styles.geoName}>{geo.name}</Text>
                      <Text style={styles.geoType}>{geo.geofence_type}{geo.label ? ` • ${geo.label}` : ''}</Text>
                    </View>
                  </View>
                  <View style={[styles.activeIndicator, { backgroundColor: geo.is_active ? '#10B98120' : '#64748B20' }]}>
                    <View style={[styles.activeDot, { backgroundColor: geo.is_active ? '#10B981' : '#64748B' }]} />
                    <Text style={[styles.activeText, { color: geo.is_active ? '#10B981' : '#64748B' }]}>
                      {geo.is_active ? 'Active' : 'Inactive'}
                    </Text>
                  </View>
                </View>

                <View style={styles.geoDetails}>
                  {geo.address && (
                    <View style={styles.detailRow}>
                      <Ionicons name="navigate-outline" size={15} color="#64748B" />
                      <Text style={styles.detailText} numberOfLines={2}>{geo.address}</Text>
                    </View>
                  )}
                  {geo.description && geo.description !== geo.address && (
                    <View style={styles.detailRow}>
                      <Ionicons name="information-circle-outline" size={15} color="#64748B" />
                      <Text style={styles.detailText}>{geo.description}</Text>
                    </View>
                  )}
                  <View style={styles.detailRow}>
                    <Ionicons name="radio-outline" size={15} color="#64748B" />
                    <Text style={styles.detailText}>Radius: {geo.radius_meters}m</Text>
                  </View>
                  <View style={styles.notifyRow}>
                    {geo.notify_on_enter && (
                      <View style={styles.notifyBadge}>
                        <Ionicons name="enter-outline" size={12} color="#3B82F6" />
                        <Text style={styles.notifyText}>Enter Alert</Text>
                      </View>
                    )}
                    {geo.notify_on_exit && (
                      <View style={styles.notifyBadge}>
                        <Ionicons name="exit-outline" size={12} color="#F59E0B" />
                        <Text style={styles.notifyText}>Exit Alert</Text>
                      </View>
                    )}
                  </View>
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
  geoCard: { backgroundColor: '#1E293B', borderRadius: 14, padding: 16, marginBottom: 12, borderLeftWidth: 4 },
  geoHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  geoLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  geoIcon: { width: 44, height: 44, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  geoName: { color: '#E2E8F0', fontSize: 16, fontWeight: '600' },
  geoType: { color: '#64748B', fontSize: 13, textTransform: 'capitalize', marginTop: 2 },
  activeIndicator: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10, gap: 6 },
  activeDot: { width: 8, height: 8, borderRadius: 4 },
  activeText: { fontSize: 12, fontWeight: '600' },
  geoDetails: { backgroundColor: '#0F172A', borderRadius: 10, padding: 12, gap: 8 },
  detailRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  detailText: { color: '#94A3B8', fontSize: 13, flex: 1 },
  notifyRow: { flexDirection: 'row', gap: 8, marginTop: 4 },
  notifyBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#1E293B', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, gap: 4 },
  notifyText: { color: '#94A3B8', fontSize: 11 },
});
