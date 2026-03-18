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

export default function TimeTrackingAdminScreen() {
  const [shifts, setShifts] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date());

  const fetchShifts = async () => {
    try {
      const response = await api.get('/time-tracking/all-shifts');
      setShifts(response.data?.shifts || response.data || []);
    } catch (error) {
      console.log('Error fetching shifts:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchShifts();
  }, []);

  const onRefresh = async () => {
    setIsRefreshing(true);
    await fetchShifts();
    setIsRefreshing(false);
  };

  const formatTime = (dateString?: string) => {
    if (!dateString) return '--:--';
    return new Date(dateString).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}h ${mins}m`;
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
        <Text style={styles.headerTitle}>Time Tracking</Text>
        <TouchableOpacity>
          <Ionicons name="calendar" size={24} color="#10B981" />
        </TouchableOpacity>
      </View>

      {/* Summary Stats */}
      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Ionicons name="people" size={24} color="#3B82F6" />
          <Text style={styles.statNumber}>{shifts.filter(s => s.is_active).length}</Text>
          <Text style={styles.statLabel}>Currently Working</Text>
        </View>
        <View style={styles.statCard}>
          <Ionicons name="time" size={24} color="#10B981" />
          <Text style={styles.statNumber}>
            {shifts.reduce((acc, s) => acc + (s.duration_minutes || 0), 0)}
          </Text>
          <Text style={styles.statLabel}>Total Hours Today</Text>
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} tintColor="#10B981" />
        }
      >
        <Text style={styles.sectionTitle}>Today's Activity</Text>
        
        {shifts.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="time-outline" size={64} color="#64748B" />
            <Text style={styles.emptyText}>No time entries for today</Text>
          </View>
        ) : (
          shifts.map((shift) => (
            <View key={shift.id} style={styles.shiftCard}>
              <View style={styles.shiftHeader}>
                <View style={styles.employeeInfo}>
                  <View style={styles.avatar}>
                    <Text style={styles.avatarText}>
                      {shift.employee_name?.charAt(0) || 'E'}
                    </Text>
                  </View>
                  <View>
                    <Text style={styles.employeeName}>{shift.employee_name || 'Employee'}</Text>
                    <Text style={styles.employeeRole}>{shift.role || 'Field Worker'}</Text>
                  </View>
                </View>
                <View style={[
                  styles.statusIndicator,
                  { backgroundColor: shift.is_active ? '#10B98120' : '#64748B20' }
                ]}>
                  <View style={[
                    styles.statusDot,
                    { backgroundColor: shift.is_active ? '#10B981' : '#64748B' }
                  ]} />
                  <Text style={[
                    styles.statusText,
                    { color: shift.is_active ? '#10B981' : '#64748B' }
                  ]}>
                    {shift.is_active ? 'Working' : 'Clocked Out'}
                  </Text>
                </View>
              </View>
              
              <View style={styles.timeInfo}>
                <View style={styles.timeBlock}>
                  <Text style={styles.timeLabel}>Clock In</Text>
                  <Text style={styles.timeValue}>{formatTime(shift.clock_in)}</Text>
                </View>
                <View style={styles.timeDivider}>
                  <Ionicons name="arrow-forward" size={16} color="#64748B" />
                </View>
                <View style={styles.timeBlock}>
                  <Text style={styles.timeLabel}>Clock Out</Text>
                  <Text style={styles.timeValue}>{formatTime(shift.clock_out)}</Text>
                </View>
                <View style={styles.timeBlock}>
                  <Text style={styles.timeLabel}>Duration</Text>
                  <Text style={[styles.timeValue, { color: '#10B981' }]}>
                    {formatDuration(shift.duration_minutes || 0)}
                  </Text>
                </View>
              </View>
            </View>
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
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  statNumber: { fontSize: 28, fontWeight: 'bold', color: '#FFFFFF', marginTop: 8 },
  statLabel: { fontSize: 12, color: '#64748B', marginTop: 4, textAlign: 'center' },
  sectionTitle: { fontSize: 18, fontWeight: '600', color: '#FFFFFF', marginBottom: 16 },
  emptyState: { alignItems: 'center', paddingTop: 40 },
  emptyText: { color: '#64748B', fontSize: 16, marginTop: 16 },
  shiftCard: {
    backgroundColor: '#1E293B',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  shiftHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  employeeInfo: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#3B82F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: { fontSize: 18, fontWeight: 'bold', color: '#FFFFFF' },
  employeeName: { fontSize: 16, fontWeight: '600', color: '#E2E8F0' },
  employeeRole: { fontSize: 13, color: '#64748B', marginTop: 2 },
  statusIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 6,
  },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  statusText: { fontSize: 12, fontWeight: '600' },
  timeInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0F172A',
    borderRadius: 10,
    padding: 12,
  },
  timeBlock: { flex: 1, alignItems: 'center' },
  timeLabel: { fontSize: 11, color: '#64748B', marginBottom: 4 },
  timeValue: { fontSize: 15, fontWeight: '600', color: '#E2E8F0' },
  timeDivider: { paddingHorizontal: 8 },
});
