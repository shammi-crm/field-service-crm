import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { timeTrackingAPI, geofenceAPI } from '@/src/services/api';

interface Shift {
  id: string;
  clock_in: string;
  clock_out?: string;
  clock_in_location?: { lat: number; lng: number };
  clock_out_location?: { lat: number; lng: number };
  total_hours?: number;
  approval_status?: string;
  clock_in_inside_geofence?: boolean;
  clock_out_inside_geofence?: boolean;
  employee_name?: string;
}

export default function ClockScreen() {
  const [activeShift, setActiveShift] = useState<Shift | null>(null);
  const [recentShifts, setRecentShifts] = useState<Shift[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isClocking, setIsClocking] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [locationStatus, setLocationStatus] = useState<string>('');
  const [isInGeofence, setIsInGeofence] = useState<boolean | null>(null);

  const fetchData = async () => {
    try {
      const [shiftRes, shiftsRes] = await Promise.allSettled([
        timeTrackingAPI.getActiveShift(),
        timeTrackingAPI.getMyShifts(),
      ]);

      if (shiftRes.status === 'fulfilled') {
        // v2 returns shift directly or null
        const data = shiftRes.value.data;
        setActiveShift(data && data !== null && data.id ? data : null);
      }
      if (shiftsRes.status === 'fulfilled') {
        // v2 returns array directly
        const shifts = Array.isArray(shiftsRes.value.data)
          ? shiftsRes.value.data
          : shiftsRes.value.data?.shifts || [];
        setRecentShifts(shifts);
      }
    } catch (error) {
      console.log('Error fetching shift data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const checkGeofence = async (lat: number, lng: number) => {
    try {
      const response = await geofenceAPI.checkLocation(lat, lng);
      setIsInGeofence(response.data?.inside || false);
    } catch (error) {
      console.log('Geofence check failed:', error);
      setIsInGeofence(null);
    }
  };

  const getLocation = async (): Promise<{ lat: number; lng: number } | null> => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setLocationStatus('Location permission denied');
        Alert.alert('Permission Required', 'Location permission is required to clock in/out.');
        return null;
      }

      setLocationStatus('Getting location...');
      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

      const coords = {
        lat: location.coords.latitude,
        lng: location.coords.longitude,
      };

      await checkGeofence(coords.lat, coords.lng);
      setLocationStatus('Location obtained');
      return coords;
    } catch (error) {
      setLocationStatus('Failed to get location');
      Alert.alert('Error', 'Failed to get your location. Please try again.');
      return null;
    }
  };

  const handleClockIn = async () => {
    setIsClocking(true);
    const location = await getLocation();

    if (!location) {
      setIsClocking(false);
      return;
    }

    try {
      const response = await timeTrackingAPI.clockIn(location);
      setActiveShift(response.data?.shift || response.data);
      Alert.alert('Success', 'You have clocked in successfully!');
      fetchData();
    } catch (error: any) {
      const message = error.response?.data?.detail || 'Failed to clock in';
      Alert.alert('Error', message);
    } finally {
      setIsClocking(false);
    }
  };

  const handleClockOut = async () => {
    setIsClocking(true);
    const location = await getLocation();

    if (!location) {
      setIsClocking(false);
      return;
    }

    try {
      await timeTrackingAPI.clockOut(location);
      setActiveShift(null);
      Alert.alert('Success', 'You have clocked out successfully!');
      fetchData();
    } catch (error: any) {
      const message = error.response?.data?.detail || 'Failed to clock out';
      Alert.alert('Error', message);
    } finally {
      setIsClocking(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const onRefresh = async () => {
    setIsRefreshing(true);
    await fetchData();
    setIsRefreshing(false);
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });
  };

  const calculateDuration = (start: string, end?: string) => {
    const startDate = new Date(start);
    const endDate = end ? new Date(end) : new Date();
    const diff = Math.floor((endDate.getTime() - startDate.getTime()) / 1000);

    const hours = Math.floor(diff / 3600);
    const minutes = Math.floor((diff % 3600) / 60);

    return `${hours}h ${minutes}m`;
  };

  const getApprovalBadge = (status?: string) => {
    if (!status) return null;
    const colors: Record<string, { bg: string; text: string }> = {
      approved: { bg: '#065F4620', text: '#10B981' },
      pending: { bg: '#F59E0B20', text: '#F59E0B' },
      rejected: { bg: '#EF444420', text: '#EF4444' },
    };
    const c = colors[status] || colors.pending;
    return (
      <View style={[styles.approvalBadge, { backgroundColor: c.bg }]}>
        <Text style={[styles.approvalText, { color: c.text }]}>{status}</Text>
      </View>
    );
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
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefresh}
            tintColor="#3B82F6"
          />
        }
      >
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Time Clock</Text>
          <Text style={styles.headerSubtitle}>Track your work hours</Text>
        </View>

        {/* Clock In/Out Card */}
        <View style={styles.clockCard}>
          <View style={styles.clockStatusContainer}>
            <View
              style={[
                styles.statusIndicator,
                { backgroundColor: activeShift ? '#10B981' : '#64748B' },
              ]}
            />
            <Text style={styles.statusText}>
              {activeShift ? 'Currently Clocked In' : 'Not Clocked In'}
            </Text>
          </View>

          {activeShift && (
            <View style={styles.shiftDetails}>
              <View style={styles.shiftDetailRow}>
                <Ionicons name="time-outline" size={20} color="#64748B" />
                <Text style={styles.shiftDetailText}>
                  Started: {formatTime(activeShift.clock_in)}
                </Text>
              </View>
              <View style={styles.shiftDetailRow}>
                <Ionicons name="hourglass-outline" size={20} color="#64748B" />
                <Text style={styles.shiftDetailText}>
                  Duration: {calculateDuration(activeShift.clock_in)}
                </Text>
              </View>
            </View>
          )}

          {/* Geofence Status */}
          {isInGeofence !== null && (
            <View
              style={[
                styles.geofenceStatus,
                { backgroundColor: isInGeofence ? '#065F4620' : '#7F1D1D20' },
              ]}
            >
              <Ionicons
                name={isInGeofence ? 'checkmark-circle' : 'warning'}
                size={20}
                color={isInGeofence ? '#10B981' : '#EF4444'}
              />
              <Text
                style={[
                  styles.geofenceText,
                  { color: isInGeofence ? '#10B981' : '#EF4444' },
                ]}
              >
                {isInGeofence ? 'Within work zone' : 'Outside work zone'}
              </Text>
            </View>
          )}

          <TouchableOpacity
            style={[
              styles.clockButton,
              { backgroundColor: activeShift ? '#EF4444' : '#3B82F6' },
            ]}
            onPress={activeShift ? handleClockOut : handleClockIn}
            disabled={isClocking}
          >
            {isClocking ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <Ionicons
                  name={activeShift ? 'exit-outline' : 'enter-outline'}
                  size={24}
                  color="#FFFFFF"
                />
                <Text style={styles.clockButtonText}>
                  {activeShift ? 'Clock Out' : 'Clock In'}
                </Text>
              </>
            )}
          </TouchableOpacity>

          {locationStatus ? (
            <Text style={styles.locationStatus}>{locationStatus}</Text>
          ) : null}
        </View>

        {/* Recent Shifts */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Recent Shifts</Text>
          {recentShifts.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="calendar-outline" size={48} color="#64748B" />
              <Text style={styles.emptyText}>No recent shifts</Text>
            </View>
          ) : (
            recentShifts.slice(0, 15).map((shift, index) => (
              <View key={shift.id || index} style={styles.shiftItem}>
                <View style={styles.shiftItemLeft}>
                  <Text style={styles.shiftDate}>{formatDate(shift.clock_in)}</Text>
                  <Text style={styles.shiftTime}>
                    {formatTime(shift.clock_in)} -{' '}
                    {shift.clock_out ? formatTime(shift.clock_out) : 'Active'}
                  </Text>
                </View>
                <View style={styles.shiftItemRight}>
                  {getApprovalBadge(shift.approval_status)}
                  <Text style={styles.shiftDuration}>
                    {shift.total_hours != null
                      ? `${shift.total_hours.toFixed(1)}h`
                      : calculateDuration(shift.clock_in, shift.clock_out)}
                  </Text>
                </View>
              </View>
            ))
          )}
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollView: {
    flex: 1,
  },
  header: {
    padding: 20,
    paddingBottom: 10,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#64748B',
    marginTop: 4,
  },
  clockCard: {
    margin: 20,
    marginTop: 10,
    backgroundColor: '#1E293B',
    borderRadius: 16,
    padding: 24,
  },
  clockStatusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  statusIndicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 10,
  },
  statusText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#E2E8F0',
  },
  shiftDetails: {
    backgroundColor: '#0F172A',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
  },
  shiftDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  shiftDetailText: {
    color: '#94A3B8',
    marginLeft: 10,
    fontSize: 14,
  },
  geofenceStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    marginBottom: 20,
  },
  geofenceText: {
    marginLeft: 8,
    fontSize: 14,
    fontWeight: '500',
  },
  clockButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 18,
    borderRadius: 12,
    gap: 10,
  },
  clockButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
  },
  locationStatus: {
    color: '#64748B',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 12,
  },
  section: {
    padding: 20,
    paddingTop: 0,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#E2E8F0',
    marginBottom: 16,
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
  shiftItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#1E293B',
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
  },
  shiftItemLeft: {
    flex: 1,
  },
  shiftDate: {
    color: '#E2E8F0',
    fontSize: 16,
    fontWeight: '500',
  },
  shiftTime: {
    color: '#64748B',
    fontSize: 13,
    marginTop: 4,
  },
  shiftItemRight: {
    alignItems: 'flex-end',
    gap: 4,
  },
  shiftDuration: {
    color: '#3B82F6',
    fontSize: 16,
    fontWeight: '600',
  },
  approvalBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  approvalText: {
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
});
