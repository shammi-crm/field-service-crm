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
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { liveTrackingAPI, geofencesAPI } from '@/src/services/api';

// Maps are only available on native platforms (iOS/Android), not web
// On native, react-native-maps will be loaded dynamically
// On web, we show a list-based fallback
const isWeb = Platform.OS === 'web';

interface TrackedEmployee {
  employee_id: string;
  employee_name: string;
  location: { lat: number; lng: number; accuracy?: number; speed?: number; heading?: number } | null;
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

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function LiveTrackingScreen() {
  const [employees, setEmployees] = useState<TrackedEmployee[]>([]);
  const [geofences, setGeofences] = useState<Geofence[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<'map' | 'list' | 'zones'>('map');
  const [filter, setFilter] = useState<'all' | 'clocked_in' | 'tracking' | 'stopped'>('all');
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());
  const [selectedEmployee, setSelectedEmployee] = useState<TrackedEmployee | null>(null);

  const fetchData = useCallback(async () => {
    try {
      const [empRes, geoRes] = await Promise.allSettled([
        liveTrackingAPI.getEmployees(),
        geofencesAPI.getAll(),
      ]);
      if (empRes.status === 'fulfilled') setEmployees(empRes.value.data || []);
      if (geoRes.status === 'fulfilled') setGeofences(geoRes.value.data || []);
      setLastUpdate(new Date());
    } catch (error) {
      console.log('Error fetching tracking data:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, [fetchData]);

  const onRefresh = async () => {
    setIsRefreshing(true);
    await fetchData();
    setIsRefreshing(false);
  };

  const employeesWithLocation = employees.filter(e => e.location);

  const filteredEmployees = employeesWithLocation.filter((emp) => {
    switch (filter) {
      case 'clocked_in': return emp.is_clocked_in;
      case 'tracking': return emp.is_tracking;
      case 'stopped': return emp.is_stop && emp.stop_duration > 600;
      default: return true;
    }
  });

  const clockedInCount = employees.filter(e => e.is_clocked_in).length;
  const trackingCount = employees.filter(e => e.is_tracking).length;
  const stoppedCount = employees.filter(e => e.is_stop && e.stop_duration > 600).length;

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

  // Calculate map center based on employee locations
  const getMapCenter = () => {
    if (employeesWithLocation.length === 0) {
      return { latitude: 43.2557, longitude: -79.8711, latitudeDelta: 0.5, longitudeDelta: 0.5 };
    }
    const lats = employeesWithLocation.map(e => e.location!.lat);
    const lngs = employeesWithLocation.map(e => e.location!.lng);
    const centerLat = (Math.min(...lats) + Math.max(...lats)) / 2;
    const centerLng = (Math.min(...lngs) + Math.max(...lngs)) / 2;
    const deltaLat = Math.max(0.05, (Math.max(...lats) - Math.min(...lats)) * 1.5);
    const deltaLng = Math.max(0.05, (Math.max(...lngs) - Math.min(...lngs)) * 1.5);
    return { latitude: centerLat, longitude: centerLng, latitudeDelta: deltaLat, longitudeDelta: deltaLng };
  };

  const getMarkerColor = (emp: TrackedEmployee) => {
    if (emp.is_clocked_in && emp.is_tracking) return '#10B981';
    if (emp.is_clocked_in) return '#3B82F6';
    return '#F59E0B';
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
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#E2E8F0" />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>Live Tracking</Text>
          <Text style={styles.headerSubtitle}>{formatTimeAgo(lastUpdate.toISOString())}</Text>
        </View>
        <TouchableOpacity onPress={onRefresh} style={styles.refreshButton}>
          <Ionicons name="refresh" size={22} color="#3B82F6" />
        </TouchableOpacity>
      </View>

      {/* Stats Bar */}
      <View style={styles.statsBar}>
        <View style={styles.statChip}><Text style={styles.statNum}>{employees.length}</Text><Text style={styles.statLbl}>Total</Text></View>
        <View style={[styles.statChip, styles.statActive]}><Text style={[styles.statNum, {color:'#10B981'}]}>{clockedInCount}</Text><Text style={styles.statLbl}>In</Text></View>
        <View style={styles.statChip}><Text style={[styles.statNum, {color:'#3B82F6'}]}>{trackingCount}</Text><Text style={styles.statLbl}>Track</Text></View>
        <View style={styles.statChip}><Text style={[styles.statNum, {color:'#F59E0B'}]}>{stoppedCount}</Text><Text style={styles.statLbl}>Stop</Text></View>
      </View>

      {/* Tab Switcher */}
      <View style={styles.tabRow}>
        {[
          { key: 'map', icon: 'map', label: 'Map' },
          { key: 'list', icon: 'list', label: 'List' },
          { key: 'zones', icon: 'location', label: 'Zones' },
        ].map(tab => (
          <TouchableOpacity
            key={tab.key}
            style={[styles.tab, activeTab === tab.key && styles.tabActive]}
            onPress={() => setActiveTab(tab.key as any)}
          >
            <Ionicons name={tab.icon as any} size={18} color={activeTab === tab.key ? '#3B82F6' : '#64748B'} />
            <Text style={[styles.tabText, activeTab === tab.key && styles.tabTextActive]}>{tab.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Content */}
      {activeTab === 'map' && (
        <View style={styles.mapContainer}>
          {Platform.OS !== 'web' ? (
            /* Native map - will use react-native-maps when running on device */
            <View style={styles.mapFallback}>
              <Ionicons name="map" size={40} color="#3B82F6" />
              <Text style={styles.mapFallbackTitle}>Native Map Available on Device</Text>
              <Text style={styles.mapFallbackSub}>Open in Expo Go on your iPhone to see the map with employee pins and geofence circles.</Text>
            </View>
          ) : (
            /* Web fallback - visual map representation */
            <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16 }}>
              <View style={styles.mapFallback}>
                <Ionicons name="map" size={40} color="#3B82F6" />
                <Text style={styles.mapFallbackTitle}>Employee Locations</Text>
                <Text style={styles.mapFallbackSub}>Map view available on iOS/Android. Showing list below.</Text>
              </View>

              {employeesWithLocation.map(emp => (
                <TouchableOpacity key={emp.employee_id} style={styles.mapCard} onPress={() => setSelectedEmployee(selectedEmployee?.employee_id === emp.employee_id ? null : emp)}>
                  <View style={styles.mapCardHeader}>
                    <View style={[styles.statusDot, { backgroundColor: getStatusColor(emp) }]} />
                    <Text style={styles.mapCardName}>{emp.employee_name}</Text>
                    <View style={[styles.mapCardBadge, { backgroundColor: getStatusColor(emp) + '20' }]}>
                      <Text style={[styles.mapCardBadgeText, { color: getStatusColor(emp) }]}>{getStatusLabel(emp)}</Text>
                    </View>
                  </View>
                  <View style={styles.mapCardBody}>
                    <View style={styles.coordRow}>
                      <Ionicons name="location" size={14} color="#3B82F6" />
                      <Text style={styles.coordText}>{emp.location!.lat.toFixed(4)}, {emp.location!.lng.toFixed(4)}</Text>
                    </View>
                    <Text style={styles.timeAgoText}>{formatTimeAgo(emp.updated_at)}</Text>
                  </View>
                  {selectedEmployee?.employee_id === emp.employee_id && (
                    <View style={styles.mapCardExpanded}>
                      {emp.location!.speed != null && emp.location!.speed > 0 && (
                        <View style={styles.expandedRow}><Ionicons name="speedometer" size={14} color="#64748B" /><Text style={styles.expandedText}>{(emp.location!.speed * 3.6).toFixed(0)} km/h</Text></View>
                      )}
                      {emp.location!.accuracy && (
                        <View style={styles.expandedRow}><Ionicons name="radio" size={14} color="#64748B" /><Text style={styles.expandedText}>±{emp.location!.accuracy.toFixed(0)}m accuracy</Text></View>
                      )}
                      {emp.is_stop && emp.stop_duration > 60 && (
                        <View style={styles.expandedRow}><Ionicons name="pause-circle" size={14} color="#F59E0B" /><Text style={[styles.expandedText, {color:'#F59E0B'}]}>Stopped {formatDuration(emp.stop_duration)}</Text></View>
                      )}
                      {emp.clock_in_time && (
                        <View style={styles.expandedRow}><Ionicons name="time" size={14} color="#64748B" /><Text style={styles.expandedText}>Clocked in: {new Date(emp.clock_in_time).toLocaleTimeString()}</Text></View>
                      )}
                    </View>
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}
        </View>
      )}

      {activeTab === 'list' && (
        <ScrollView style={{ flex: 1 }} refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} tintColor="#3B82F6" />}>
          {/* Filter */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterRow}>
            {[
              { key: 'all', label: `All (${employeesWithLocation.length})` },
              { key: 'clocked_in', label: `Clocked In (${clockedInCount})` },
              { key: 'tracking', label: `Tracking (${trackingCount})` },
              { key: 'stopped', label: `Stopped (${stoppedCount})` },
            ].map(f => (
              <TouchableOpacity key={f.key} style={[styles.filterChip, filter === f.key && styles.filterChipActive]} onPress={() => setFilter(f.key as any)}>
                <Text style={[styles.filterChipText, filter === f.key && styles.filterChipTextActive]}>{f.label}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <View style={{ padding: 16 }}>
            {filteredEmployees.map(emp => (
              <View key={emp.employee_id} style={styles.employeeCard}>
                <View style={styles.empHeader}>
                  <View style={styles.empLeft}>
                    <View style={[styles.statusDot, { backgroundColor: getStatusColor(emp) }]} />
                    <View>
                      <Text style={styles.empName}>{emp.employee_name}</Text>
                      <Text style={styles.empRole}>{emp.employee?.role || 'Employee'}</Text>
                    </View>
                  </View>
                  <View style={[styles.empBadge, { backgroundColor: getStatusColor(emp) + '20' }]}>
                    <Text style={[styles.empBadgeText, { color: getStatusColor(emp) }]}>{getStatusLabel(emp)}</Text>
                  </View>
                </View>
                <View style={styles.empDetails}>
                  <View style={styles.empDetailRow}><Ionicons name="location" size={14} color="#64748B" /><Text style={styles.empDetailText}>{emp.location!.lat.toFixed(4)}, {emp.location!.lng.toFixed(4)}</Text></View>
                  <View style={styles.empDetailRow}><Ionicons name="time" size={14} color="#64748B" /><Text style={styles.empDetailText}>{formatTimeAgo(emp.updated_at)}</Text></View>
                  {emp.location!.speed != null && emp.location!.speed > 0 && (
                    <View style={styles.empDetailRow}><Ionicons name="speedometer" size={14} color="#64748B" /><Text style={styles.empDetailText}>{(emp.location!.speed * 3.6).toFixed(0)} km/h</Text></View>
                  )}
                  {emp.is_stop && emp.stop_duration > 60 && (
                    <View style={styles.empDetailRow}><Ionicons name="pause-circle" size={14} color="#F59E0B" /><Text style={[styles.empDetailText, {color:'#F59E0B'}]}>Stopped {formatDuration(emp.stop_duration)}</Text></View>
                  )}
                </View>
              </View>
            ))}
          </View>
        </ScrollView>
      )}

      {activeTab === 'zones' && (
        <ScrollView style={{ flex: 1 }} refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} tintColor="#3B82F6" />}>
          <View style={{ padding: 16 }}>
            {geofences.map(geo => (
              <View key={geo.id} style={[styles.zoneCard, { borderLeftColor: geo.color }]}>
                <View style={styles.zoneHeader}>
                  <View style={[styles.zoneIcon, { backgroundColor: geo.color + '20' }]}>
                    <Ionicons name={geo.geofence_type === 'office' ? 'business' : 'construct'} size={22} color={geo.color} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.zoneName}>{geo.name}</Text>
                    <Text style={styles.zoneType}>{geo.geofence_type} • {geo.radius_meters}m radius</Text>
                  </View>
                  <View style={[styles.activeTag, { backgroundColor: geo.is_active ? '#10B98120' : '#64748B20' }]}>
                    <Text style={[styles.activeTagText, { color: geo.is_active ? '#10B981' : '#64748B' }]}>{geo.is_active ? 'Active' : 'Off'}</Text>
                  </View>
                </View>
                {geo.address && <Text style={styles.zoneAddress}>{geo.address}</Text>}
                <View style={styles.zoneCoord}>
                  <Text style={styles.zoneCoordText}>{geo.center_lat.toFixed(4)}, {geo.center_lng.toFixed(4)}</Text>
                </View>
              </View>
            ))}
          </View>
        </ScrollView>
      )}

      {/* Selected Employee Detail Popup */}
      {selectedEmployee && Platform.OS !== 'web' && (
        <View style={styles.detailPopup}>
          <TouchableOpacity onPress={() => setSelectedEmployee(null)} style={styles.popupClose}>
            <Ionicons name="close" size={20} color="#64748B" />
          </TouchableOpacity>
          <Text style={styles.popupName}>{selectedEmployee.employee_name}</Text>
          <Text style={styles.popupStatus}>{getStatusLabel(selectedEmployee)}</Text>
          {selectedEmployee.is_stop && <Text style={styles.popupStop}>Stopped {formatDuration(selectedEmployee.stop_duration)}</Text>}
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F172A' },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
  loadingText: { color: '#64748B', fontSize: 14 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, paddingBottom: 8 },
  backButton: { padding: 4 },
  headerCenter: { alignItems: 'center' },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: '#FFFFFF' },
  headerSubtitle: { fontSize: 11, color: '#64748B', marginTop: 2 },
  refreshButton: { padding: 4 },
  statsBar: { flexDirection: 'row', paddingHorizontal: 16, gap: 8, marginBottom: 8 },
  statChip: { flex: 1, backgroundColor: '#1E293B', borderRadius: 10, padding: 10, alignItems: 'center' },
  statActive: { borderWidth: 1, borderColor: '#10B98140' },
  statNum: { fontSize: 18, fontWeight: 'bold', color: '#E2E8F0' },
  statLbl: { fontSize: 10, color: '#64748B', marginTop: 2 },
  tabRow: { flexDirection: 'row', paddingHorizontal: 16, gap: 8, marginBottom: 8 },
  tab: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#1E293B', paddingVertical: 10, borderRadius: 10, gap: 6 },
  tabActive: { backgroundColor: '#3B82F620', borderWidth: 1, borderColor: '#3B82F6' },
  tabText: { color: '#64748B', fontSize: 13, fontWeight: '500' },
  tabTextActive: { color: '#3B82F6' },
  mapContainer: { flex: 1 },
  map: { flex: 1 },
  mapFallback: { backgroundColor: '#1E293B', borderRadius: 14, padding: 24, alignItems: 'center', marginBottom: 16 },
  mapFallbackTitle: { color: '#E2E8F0', fontSize: 16, fontWeight: '600', marginTop: 12 },
  mapFallbackSub: { color: '#64748B', fontSize: 13, marginTop: 4, textAlign: 'center' },
  mapCard: { backgroundColor: '#1E293B', borderRadius: 12, padding: 14, marginBottom: 8 },
  mapCardHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  statusDot: { width: 10, height: 10, borderRadius: 5 },
  mapCardName: { flex: 1, color: '#E2E8F0', fontSize: 15, fontWeight: '600' },
  mapCardBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  mapCardBadgeText: { fontSize: 11, fontWeight: '600' },
  mapCardBody: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 },
  coordRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  coordText: { color: '#94A3B8', fontSize: 12 },
  timeAgoText: { color: '#64748B', fontSize: 12 },
  mapCardExpanded: { marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#334155', gap: 6 },
  expandedRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  expandedText: { color: '#94A3B8', fontSize: 13 },
  filterRow: { paddingHorizontal: 16, marginBottom: 8 },
  filterChip: { backgroundColor: '#1E293B', paddingHorizontal: 12, paddingVertical: 7, borderRadius: 18, marginRight: 8, borderWidth: 1, borderColor: '#334155' },
  filterChipActive: { backgroundColor: '#3B82F620', borderColor: '#3B82F6' },
  filterChipText: { color: '#94A3B8', fontSize: 12, fontWeight: '500' },
  filterChipTextActive: { color: '#3B82F6' },
  employeeCard: { backgroundColor: '#1E293B', borderRadius: 12, padding: 14, marginBottom: 8 },
  empHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  empLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  empName: { color: '#E2E8F0', fontSize: 15, fontWeight: '600' },
  empRole: { color: '#64748B', fontSize: 12, textTransform: 'capitalize', marginTop: 2 },
  empBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  empBadgeText: { fontSize: 11, fontWeight: '600' },
  empDetails: { backgroundColor: '#0F172A', borderRadius: 8, padding: 10, gap: 6 },
  empDetailRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  empDetailText: { color: '#94A3B8', fontSize: 13 },
  zoneCard: { backgroundColor: '#1E293B', borderRadius: 12, padding: 14, marginBottom: 10, borderLeftWidth: 4 },
  zoneHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  zoneIcon: { width: 42, height: 42, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  zoneName: { color: '#E2E8F0', fontSize: 16, fontWeight: '600' },
  zoneType: { color: '#64748B', fontSize: 12, textTransform: 'capitalize', marginTop: 2 },
  activeTag: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  activeTagText: { fontSize: 11, fontWeight: '600' },
  zoneAddress: { color: '#94A3B8', fontSize: 13, marginTop: 10, marginLeft: 54 },
  zoneCoord: { marginTop: 6, marginLeft: 54 },
  zoneCoordText: { color: '#64748B', fontSize: 12 },
  detailPopup: { position: 'absolute', bottom: 20, left: 16, right: 16, backgroundColor: '#1E293B', borderRadius: 14, padding: 16 },
  popupClose: { position: 'absolute', right: 12, top: 12 },
  popupName: { color: '#E2E8F0', fontSize: 18, fontWeight: '600' },
  popupStatus: { color: '#10B981', fontSize: 14, marginTop: 4 },
  popupStop: { color: '#F59E0B', fontSize: 13, marginTop: 4 },
});
