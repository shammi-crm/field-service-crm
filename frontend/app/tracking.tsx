import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { liveTrackingAPI, geofencesAPI } from '@/src/services/api';

interface TrackedEmployee {
  employee_id: string;
  employee_name: string;
  location: { lat: number; lng: number; accuracy?: number; speed?: number; heading?: number };
  updated_at: string;
  is_stop: boolean;
  stop_duration: number;
  stop_started_at?: string;
  employee?: { id: string; email: string; name: string; role: string };
  is_clocked_in: boolean;
  clock_in_time?: string;
  is_tracking: boolean;
  is_recent: boolean;
}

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
}

export default function LiveTrackingScreen() {
  const [employees, setEmployees] = useState<TrackedEmployee[]>([]);
  const [geofences, setGeofences] = useState<Geofence[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [filter, setFilter] = useState<'all' | 'clocked_in' | 'tracking' | 'stopped'>('all');
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());

  const fetchData = useCallback(async () => {
    try {
      const [empRes, geoRes] = await Promise.allSettled([
        liveTrackingAPI.getEmployees(),
        geofencesAPI.getAll(),
      ]);

      if (empRes.status === 'fulfilled') {
        setEmployees(empRes.value.data || []);
      }
      if (geoRes.status === 'fulfilled') {
        setGeofences(geoRes.value.data || []);
      }
      setLastUpdate(new Date());
    } catch (error) {
      console.log('Error fetching tracking data:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    // Auto-refresh every 30 seconds
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, [fetchData]);

  const onRefresh = async () => {
    setIsRefreshing(true);
    await fetchData();
    setIsRefreshing(false);
  };

  const filteredEmployees = employees.filter((emp) => {
    if (!emp.location) return false; // Skip employees without location
    switch (filter) {
      case 'clocked_in': return emp.is_clocked_in;
      case 'tracking': return emp.is_tracking;
      case 'stopped': return emp.is_stop && emp.stop_duration > 600; // stopped > 10 min
      default: return true;
    }
  });

  const clockedInCount = employees.filter((e) => e.is_clocked_in).length;
  const trackingCount = employees.filter((e) => e.is_tracking).length;
  const stoppedCount = employees.filter((e) => e.is_stop && e.stop_duration > 600).length;
  const withLocationCount = employees.filter((e) => e.location).length;

  const formatDuration = (seconds: number) => {
    if (seconds < 60) return `${Math.floor(seconds)}s`;
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m`;
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    return `${h}h ${m}m`;
  };

  const formatTimeAgo = (dateString: string) => {
    const diff = (new Date().getTime() - new Date(dateString).getTime()) / 1000;
    if (diff < 60) return 'Just now';
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return `${Math.floor(diff / 86400)}d ago`;
  };

  const getStatusColor = (emp: TrackedEmployee) => {
    if (emp.is_clocked_in && emp.is_tracking) return '#10B981';
    if (emp.is_clocked_in) return '#3B82F6';
    if (emp.is_tracking) return '#F59E0B';
    return '#64748B';
  };

  const getStatusLabel = (emp: TrackedEmployee) => {
    if (emp.is_clocked_in && emp.is_tracking) return 'Active';
    if (emp.is_clocked_in) return 'Clocked In';
    if (emp.is_tracking) return 'Tracking';
    return 'Offline';
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#3B82F6" />
          <Text style={styles.loadingText}>Loading tracking data...</Text>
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
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#E2E8F0" />
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>Live Tracking</Text>
            <Text style={styles.headerSubtitle}>
              Updated {formatTimeAgo(lastUpdate.toISOString())}
            </Text>
          </View>
          <TouchableOpacity onPress={onRefresh} style={styles.refreshButton}>
            <Ionicons name="refresh" size={22} color="#3B82F6" />
          </TouchableOpacity>
        </View>

        {/* Stats Summary */}
        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statNumber}>{employees.length}</Text>
            <Text style={styles.statLabel}>Total</Text>
          </View>
          <View style={[styles.statBox, styles.statBoxActive]}>
            <Text style={[styles.statNumber, { color: '#10B981' }]}>{clockedInCount}</Text>
            <Text style={styles.statLabel}>Clocked In</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={[styles.statNumber, { color: '#3B82F6' }]}>{trackingCount}</Text>
            <Text style={styles.statLabel}>Tracking</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={[styles.statNumber, { color: '#F59E0B' }]}>{stoppedCount}</Text>
            <Text style={styles.statLabel}>Stopped</Text>
          </View>
        </View>

        {/* Geofence Zones */}
        {geofences.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Work Zones</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {geofences.filter(g => g.is_active).map((geo) => (
                <View key={geo.id} style={[styles.geofenceChip, { borderLeftColor: geo.color }]}>
                  <Ionicons
                    name={geo.geofence_type === 'office' ? 'business' : geo.geofence_type === 'yard' ? 'construct' : 'location'}
                    size={16}
                    color={geo.color}
                  />
                  <View style={styles.geofenceInfo}>
                    <Text style={styles.geofenceName}>{geo.name}</Text>
                    <Text style={styles.geofenceType}>{geo.geofence_type} • {geo.radius_meters}m</Text>
                  </View>
                </View>
              ))}
            </ScrollView>
          </View>
        )}

        {/* Filter Tabs */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterRow}>
          {[
            { key: 'all', label: `All (${employees.length})` },
            { key: 'clocked_in', label: `Clocked In (${clockedInCount})` },
            { key: 'tracking', label: `Tracking (${trackingCount})` },
            { key: 'stopped', label: `Stopped (${stoppedCount})` },
          ].map((f) => (
            <TouchableOpacity
              key={f.key}
              style={[styles.filterChip, filter === f.key && styles.filterChipActive]}
              onPress={() => setFilter(f.key as any)}
            >
              <Text style={[styles.filterChipText, filter === f.key && styles.filterChipTextActive]}>
                {f.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Employee List */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Employees ({filteredEmployees.length})
          </Text>
          {filteredEmployees.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="navigate-outline" size={48} color="#64748B" />
              <Text style={styles.emptyText}>No employees in this category</Text>
            </View>
          ) : (
            filteredEmployees.map((emp) => (
              <View key={emp.employee_id} style={styles.employeeCard}>
                <View style={styles.employeeHeader}>
                  <View style={styles.employeeLeft}>
                    <View style={[styles.statusDot, { backgroundColor: getStatusColor(emp) }]} />
                    <View>
                      <Text style={styles.employeeName}>{emp.employee_name}</Text>
                      <Text style={styles.employeeRole}>
                        {emp.employee?.role || 'Employee'}
                      </Text>
                    </View>
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: getStatusColor(emp) + '20' }]}>
                    <Text style={[styles.statusBadgeText, { color: getStatusColor(emp) }]}>
                      {getStatusLabel(emp)}
                    </Text>
                  </View>
                </View>

                <View style={styles.employeeDetails}>
                  {/* Location */}
                  <View style={styles.detailRow}>
                    <Ionicons name="location-outline" size={16} color="#64748B" />
                    <Text style={styles.detailText}>
                      {emp.location.lat.toFixed(4)}, {emp.location.lng.toFixed(4)}
                    </Text>
                  </View>

                  {/* Last Updated */}
                  <View style={styles.detailRow}>
                    <Ionicons name="time-outline" size={16} color="#64748B" />
                    <Text style={styles.detailText}>
                      {formatTimeAgo(emp.updated_at)}
                    </Text>
                  </View>

                  {/* Speed */}
                  {emp.location.speed != null && emp.location.speed > 0 && (
                    <View style={styles.detailRow}>
                      <Ionicons name="speedometer-outline" size={16} color="#64748B" />
                      <Text style={styles.detailText}>
                        {(emp.location.speed * 3.6).toFixed(0)} km/h
                      </Text>
                    </View>
                  )}

                  {/* Stop Duration */}
                  {emp.is_stop && emp.stop_duration > 60 && (
                    <View style={styles.detailRow}>
                      <Ionicons name="pause-circle-outline" size={16} color="#F59E0B" />
                      <Text style={[styles.detailText, { color: '#F59E0B' }]}>
                        Stopped for {formatDuration(emp.stop_duration)}
                      </Text>
                    </View>
                  )}

                  {/* Accuracy */}
                  {emp.location.accuracy && (
                    <View style={styles.detailRow}>
                      <Ionicons name="radio-outline" size={16} color="#64748B" />
                      <Text style={styles.detailText}>
                        Accuracy: ±{emp.location.accuracy.toFixed(0)}m
                      </Text>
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
  container: {
    flex: 1,
    backgroundColor: '#0F172A',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    color: '#64748B',
    fontSize: 14,
  },
  scrollView: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    paddingBottom: 10,
  },
  backButton: {
    padding: 4,
  },
  headerCenter: {
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  refreshButton: {
    padding: 4,
  },
  statsRow: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 10,
    marginBottom: 16,
  },
  statBox: {
    flex: 1,
    backgroundColor: '#1E293B',
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
  },
  statBoxActive: {
    borderWidth: 1,
    borderColor: '#10B98140',
  },
  statNumber: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#E2E8F0',
  },
  statLabel: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 4,
  },
  section: {
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#E2E8F0',
    marginBottom: 12,
  },
  geofenceChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E293B',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    marginRight: 10,
    borderLeftWidth: 3,
    gap: 10,
  },
  geofenceInfo: {},
  geofenceName: {
    color: '#E2E8F0',
    fontSize: 13,
    fontWeight: '600',
  },
  geofenceType: {
    color: '#64748B',
    fontSize: 11,
    textTransform: 'capitalize',
  },
  filterRow: {
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  filterChip: {
    backgroundColor: '#1E293B',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#334155',
  },
  filterChipActive: {
    backgroundColor: '#3B82F620',
    borderColor: '#3B82F6',
  },
  filterChipText: {
    color: '#94A3B8',
    fontSize: 13,
    fontWeight: '500',
  },
  filterChipTextActive: {
    color: '#3B82F6',
  },
  emptyState: {
    alignItems: 'center',
    padding: 40,
    backgroundColor: '#1E293B',
    borderRadius: 12,
  },
  emptyText: {
    color: '#64748B',
    marginTop: 12,
    fontSize: 14,
  },
  employeeCard: {
    backgroundColor: '#1E293B',
    borderRadius: 14,
    padding: 16,
    marginBottom: 10,
  },
  employeeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  employeeLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  employeeName: {
    color: '#E2E8F0',
    fontSize: 16,
    fontWeight: '600',
  },
  employeeRole: {
    color: '#64748B',
    fontSize: 12,
    textTransform: 'capitalize',
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  statusBadgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  employeeDetails: {
    backgroundColor: '#0F172A',
    borderRadius: 10,
    padding: 12,
    gap: 8,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  detailText: {
    color: '#94A3B8',
    fontSize: 13,
  },
});
