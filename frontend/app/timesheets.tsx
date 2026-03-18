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
import { adminTimeTrackingAPI } from '@/src/services/api';

interface Shift {
  id: string;
  employee_id: string;
  employee_name: string;
  clock_in: string;
  clock_out?: string;
  clock_in_location?: { lat: number; lng: number };
  clock_out_location?: { lat: number; lng: number };
  total_hours?: number;
  approval_status?: string;
  clock_in_inside_geofence?: boolean;
  clock_out_inside_geofence?: boolean;
  date?: string;
}

export default function TimesheetsScreen() {
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [filter, setFilter] = useState<string>('all');

  const fetchShifts = async () => {
    try {
      const response = await adminTimeTrackingAPI.getAllShifts();
      const data = Array.isArray(response.data) ? response.data : [];
      setShifts(data);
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

  const filteredShifts = shifts.filter((s) => {
    if (filter === 'all') return true;
    if (filter === 'active') return !s.clock_out;
    if (filter === 'completed') return !!s.clock_out;
    if (filter === 'pending') return s.approval_status === 'pending';
    if (filter === 'approved') return s.approval_status === 'approved';
    if (filter === 'rejected') return s.approval_status === 'rejected';
    return true;
  });

  // Group shifts by date
  const groupedShifts = filteredShifts.reduce<Record<string, Shift[]>>((acc, shift) => {
    const date = shift.date || shift.clock_in.split('T')[0];
    if (!acc[date]) acc[date] = [];
    acc[date].push(shift);
    return acc;
  }, {});

  const sortedDates = Object.keys(groupedShifts).sort((a, b) => b.localeCompare(a));

  const totalHours = filteredShifts.reduce((sum, s) => sum + (s.total_hours || 0), 0);
  const activeCount = shifts.filter((s) => !s.clock_out).length;
  const completedCount = shifts.filter((s) => !!s.clock_out).length;

  const formatTime = (dateString: string) => {
    return new Date(dateString).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatDateHeader = (dateStr: string) => {
    const date = new Date(dateStr + 'T12:00:00');
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (dateStr === today.toISOString().split('T')[0]) return 'Today';
    if (dateStr === yesterday.toISOString().split('T')[0]) return 'Yesterday';

    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
    });
  };

  const getApprovalColor = (status?: string) => {
    switch (status) {
      case 'approved': return '#10B981';
      case 'auto_approved': return '#10B981';
      case 'rejected': return '#EF4444';
      case 'pending': return '#F59E0B';
      default: return '#64748B';
    }
  };

  const getGeofenceIcon = (inside?: boolean) => {
    if (inside === true) return { icon: 'checkmark-circle' as const, color: '#10B981' };
    if (inside === false) return { icon: 'close-circle' as const, color: '#EF4444' };
    return { icon: 'help-circle' as const, color: '#64748B' };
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
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#E2E8F0" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Timesheets</Text>
          <View style={{ width: 32 }} />
        </View>

        {/* Summary Cards */}
        <View style={styles.summaryRow}>
          <View style={styles.summaryCard}>
            <Ionicons name="time" size={20} color="#3B82F6" />
            <Text style={styles.summaryValue}>{totalHours.toFixed(1)}h</Text>
            <Text style={styles.summaryLabel}>Total Hours</Text>
          </View>
          <View style={styles.summaryCard}>
            <Ionicons name="radio-button-on" size={20} color="#10B981" />
            <Text style={styles.summaryValue}>{activeCount}</Text>
            <Text style={styles.summaryLabel}>Active</Text>
          </View>
          <View style={styles.summaryCard}>
            <Ionicons name="checkmark-done" size={20} color="#8B5CF6" />
            <Text style={styles.summaryValue}>{completedCount}</Text>
            <Text style={styles.summaryLabel}>Completed</Text>
          </View>
        </View>

        {/* Filter */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterRow}>
          {[
            { key: 'all', label: `All (${shifts.length})` },
            { key: 'active', label: `Active (${activeCount})` },
            { key: 'completed', label: 'Completed' },
            { key: 'approved', label: 'Approved' },
            { key: 'rejected', label: 'Rejected' },
          ].map((f) => (
            <TouchableOpacity
              key={f.key}
              style={[styles.filterChip, filter === f.key && styles.filterChipActive]}
              onPress={() => setFilter(f.key)}
            >
              <Text style={[styles.filterChipText, filter === f.key && styles.filterChipTextActive]}>
                {f.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Shifts grouped by date */}
        <View style={styles.section}>
          {sortedDates.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="document-text-outline" size={48} color="#64748B" />
              <Text style={styles.emptyText}>No shifts found</Text>
            </View>
          ) : (
            sortedDates.map((date) => (
              <View key={date} style={styles.dateGroup}>
                <View style={styles.dateHeader}>
                  <Text style={styles.dateHeaderText}>{formatDateHeader(date)}</Text>
                  <Text style={styles.dateShiftCount}>
                    {groupedShifts[date].length} shift{groupedShifts[date].length !== 1 ? 's' : ''}
                  </Text>
                </View>

                {groupedShifts[date].map((shift) => (
                  <View key={shift.id} style={styles.shiftCard}>
                    <View style={styles.shiftTop}>
                      <View style={styles.shiftEmployee}>
                        <View style={styles.avatarSmall}>
                          <Text style={styles.avatarSmallText}>
                            {shift.employee_name.charAt(0)}
                          </Text>
                        </View>
                        <Text style={styles.shiftName}>{shift.employee_name}</Text>
                      </View>
                      <View
                        style={[
                          styles.approvalBadge,
                          { backgroundColor: getApprovalColor(shift.approval_status) + '20' },
                        ]}
                      >
                        <Text
                          style={[
                            styles.approvalText,
                            { color: getApprovalColor(shift.approval_status) },
                          ]}
                        >
                          {(shift.approval_status || 'N/A').replace('_', ' ')}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.shiftTimes}>
                      <View style={styles.timeBlock}>
                        <Text style={styles.timeLabel}>Clock In</Text>
                        <Text style={styles.timeValue}>{formatTime(shift.clock_in)}</Text>
                        {shift.clock_in_inside_geofence !== undefined && (
                          <View style={styles.geofenceRow}>
                            <Ionicons
                              name={getGeofenceIcon(shift.clock_in_inside_geofence).icon}
                              size={14}
                              color={getGeofenceIcon(shift.clock_in_inside_geofence).color}
                            />
                            <Text style={[styles.geofenceText, { color: getGeofenceIcon(shift.clock_in_inside_geofence).color }]}>
                              {shift.clock_in_inside_geofence ? 'In zone' : 'Outside'}
                            </Text>
                          </View>
                        )}
                      </View>

                      <View style={styles.timeDivider}>
                        <Ionicons name="arrow-forward" size={18} color="#64748B" />
                      </View>

                      <View style={styles.timeBlock}>
                        <Text style={styles.timeLabel}>Clock Out</Text>
                        <Text style={styles.timeValue}>
                          {shift.clock_out ? formatTime(shift.clock_out) : '—'}
                        </Text>
                        {shift.clock_out && shift.clock_out_inside_geofence !== undefined && (
                          <View style={styles.geofenceRow}>
                            <Ionicons
                              name={getGeofenceIcon(shift.clock_out_inside_geofence).icon}
                              size={14}
                              color={getGeofenceIcon(shift.clock_out_inside_geofence).color}
                            />
                            <Text style={[styles.geofenceText, { color: getGeofenceIcon(shift.clock_out_inside_geofence).color }]}>
                              {shift.clock_out_inside_geofence ? 'In zone' : 'Outside'}
                            </Text>
                          </View>
                        )}
                      </View>

                      <View style={styles.hoursBlock}>
                        <Text style={styles.timeLabel}>Hours</Text>
                        <Text style={styles.hoursValue}>
                          {shift.total_hours != null ? `${shift.total_hours.toFixed(1)}h` : '—'}
                        </Text>
                      </View>
                    </View>
                  </View>
                ))}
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
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  summaryRow: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 10,
    marginBottom: 16,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: '#1E293B',
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
  },
  summaryValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#E2E8F0',
    marginTop: 6,
  },
  summaryLabel: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 4,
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
  section: {
    paddingHorizontal: 20,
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
  dateGroup: {
    marginBottom: 20,
  },
  dateHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  dateHeaderText: {
    color: '#E2E8F0',
    fontSize: 16,
    fontWeight: '600',
  },
  dateShiftCount: {
    color: '#64748B',
    fontSize: 13,
  },
  shiftCard: {
    backgroundColor: '#1E293B',
    borderRadius: 14,
    padding: 16,
    marginBottom: 8,
  },
  shiftTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  shiftEmployee: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  avatarSmall: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#3B82F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarSmallText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  shiftName: {
    color: '#E2E8F0',
    fontSize: 15,
    fontWeight: '500',
  },
  approvalBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  approvalText: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  shiftTimes: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#0F172A',
    borderRadius: 10,
    padding: 12,
  },
  timeBlock: {
    flex: 1,
  },
  timeDivider: {
    paddingHorizontal: 6,
    paddingTop: 18,
  },
  timeLabel: {
    color: '#64748B',
    fontSize: 11,
    marginBottom: 4,
  },
  timeValue: {
    color: '#E2E8F0',
    fontSize: 14,
    fontWeight: '600',
  },
  hoursBlock: {
    alignItems: 'flex-end',
  },
  hoursValue: {
    color: '#3B82F6',
    fontSize: 16,
    fontWeight: '700',
  },
  geofenceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  geofenceText: {
    fontSize: 11,
  },
});
