import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { adminTimeTrackingAPI, adminRevenueAPI } from '@/src/services/api';

interface PendingShift {
  id: string;
  employee_name: string;
  clock_in: string;
  clock_out?: string;
  total_hours?: number;
  approval_status?: string;
  clock_in_inside_geofence?: boolean;
  clock_out_inside_geofence?: boolean;
  date?: string;
}

interface PendingRevenue {
  id: string;
  employee_name: string;
  date: string;
  status: string;
  net_revenue?: number;
  gross_revenue?: number;
  total_tips?: number;
  truck_name?: string;
}

export default function ApprovalsScreen() {
  const [pendingShifts, setPendingShifts] = useState<PendingShift[]>([]);
  const [pendingRevenue, setPendingRevenue] = useState<PendingRevenue[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<'shifts' | 'revenue'>('shifts');

  const fetchData = async () => {
    try {
      const [shiftsRes, revenueRes] = await Promise.allSettled([
        adminTimeTrackingAPI.getAllShifts('pending'),
        adminRevenueAPI.getAllEntries('submitted'),
      ]);

      if (shiftsRes.status === 'fulfilled') {
        const data = Array.isArray(shiftsRes.value.data)
          ? shiftsRes.value.data.filter((s: any) => s.approval_status === 'pending')
          : [];
        setPendingShifts(data);
      }
      if (revenueRes.status === 'fulfilled') {
        const entries = revenueRes.value.data?.entries || [];
        setPendingRevenue(entries);
      }
    } catch (error) {
      console.log('Error fetching approvals:', error);
    } finally {
      setIsLoading(false);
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

  const handleApproveRevenue = async (id: string) => {
    try {
      await adminRevenueAPI.approve(id);
      Alert.alert('Success', 'Revenue entry approved');
      fetchData();
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.detail || 'Failed to approve');
    }
  };

  const handleRejectRevenue = async (id: string) => {
    Alert.alert(
      'Reject Entry',
      'Are you sure you want to reject this revenue entry?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reject',
          style: 'destructive',
          onPress: async () => {
            try {
              await adminRevenueAPI.reject(id);
              Alert.alert('Done', 'Revenue entry rejected');
              fetchData();
            } catch (error: any) {
              Alert.alert('Error', error.response?.data?.detail || 'Failed to reject');
            }
          },
        },
      ]
    );
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr + (dateStr.includes('T') ? '' : 'T12:00:00')).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const formatTime = (dateString: string) => {
    return new Date(dateString).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const totalPending = pendingShifts.length + pendingRevenue.length;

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
          <Text style={styles.headerTitle}>Approvals</Text>
          {totalPending > 0 && (
            <View style={styles.pendingBadge}>
              <Text style={styles.pendingBadgeText}>{totalPending}</Text>
            </View>
          )}
        </View>

        {/* Summary */}
        <View style={styles.summaryRow}>
          <TouchableOpacity
            style={[styles.summaryCard, activeTab === 'shifts' && styles.summaryCardActive]}
            onPress={() => setActiveTab('shifts')}
          >
            <Ionicons name="time-outline" size={22} color={activeTab === 'shifts' ? '#3B82F6' : '#64748B'} />
            <Text style={[styles.summaryValue, activeTab === 'shifts' && { color: '#3B82F6' }]}>
              {pendingShifts.length}
            </Text>
            <Text style={styles.summaryLabel}>Shift Approvals</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.summaryCard, activeTab === 'revenue' && styles.summaryCardActive]}
            onPress={() => setActiveTab('revenue')}
          >
            <Ionicons name="cash-outline" size={22} color={activeTab === 'revenue' ? '#10B981' : '#64748B'} />
            <Text style={[styles.summaryValue, activeTab === 'revenue' && { color: '#10B981' }]}>
              {pendingRevenue.length}
            </Text>
            <Text style={styles.summaryLabel}>Revenue Approvals</Text>
          </TouchableOpacity>
        </View>

        {/* Tab Content */}
        <View style={styles.section}>
          {activeTab === 'shifts' ? (
            <>
              <Text style={styles.sectionTitle}>Pending Shift Approvals</Text>
              {pendingShifts.length === 0 ? (
                <View style={styles.emptyState}>
                  <Ionicons name="checkmark-circle" size={48} color="#10B981" />
                  <Text style={styles.emptyTitle}>All caught up!</Text>
                  <Text style={styles.emptyText}>No pending shift approvals</Text>
                </View>
              ) : (
                pendingShifts.map((shift) => (
                  <View key={shift.id} style={styles.approvalCard}>
                    <View style={styles.cardHeader}>
                      <View style={styles.employeeInfo}>
                        <View style={styles.avatarSmall}>
                          <Text style={styles.avatarSmallText}>
                            {shift.employee_name.charAt(0)}
                          </Text>
                        </View>
                        <View>
                          <Text style={styles.employeeName}>{shift.employee_name}</Text>
                          <Text style={styles.dateText}>
                            {formatDate(shift.date || shift.clock_in)}
                          </Text>
                        </View>
                      </View>
                      <View style={styles.pendingTag}>
                        <Text style={styles.pendingTagText}>Pending</Text>
                      </View>
                    </View>

                    <View style={styles.shiftDetails}>
                      <View style={styles.detailRow}>
                        <Ionicons name="enter-outline" size={16} color="#64748B" />
                        <Text style={styles.detailText}>In: {formatTime(shift.clock_in)}</Text>
                        {shift.clock_in_inside_geofence !== undefined && (
                          <Ionicons
                            name={shift.clock_in_inside_geofence ? 'checkmark-circle' : 'close-circle'}
                            size={14}
                            color={shift.clock_in_inside_geofence ? '#10B981' : '#EF4444'}
                          />
                        )}
                      </View>
                      <View style={styles.detailRow}>
                        <Ionicons name="exit-outline" size={16} color="#64748B" />
                        <Text style={styles.detailText}>
                          Out: {shift.clock_out ? formatTime(shift.clock_out) : '—'}
                        </Text>
                      </View>
                      {shift.total_hours != null && (
                        <View style={styles.detailRow}>
                          <Ionicons name="hourglass-outline" size={16} color="#64748B" />
                          <Text style={styles.detailText}>
                            {shift.total_hours.toFixed(1)} hours
                          </Text>
                        </View>
                      )}
                    </View>
                  </View>
                ))
              )}
            </>
          ) : (
            <>
              <Text style={styles.sectionTitle}>Pending Revenue Approvals</Text>
              {pendingRevenue.length === 0 ? (
                <View style={styles.emptyState}>
                  <Ionicons name="checkmark-circle" size={48} color="#10B981" />
                  <Text style={styles.emptyTitle}>All caught up!</Text>
                  <Text style={styles.emptyText}>No pending revenue approvals</Text>
                </View>
              ) : (
                pendingRevenue.map((entry) => (
                  <View key={entry.id} style={styles.approvalCard}>
                    <View style={styles.cardHeader}>
                      <View style={styles.employeeInfo}>
                        <View style={[styles.avatarSmall, { backgroundColor: '#10B981' }]}>
                          <Text style={styles.avatarSmallText}>
                            {entry.employee_name.charAt(0)}
                          </Text>
                        </View>
                        <View>
                          <Text style={styles.employeeName}>{entry.employee_name}</Text>
                          <Text style={styles.dateText}>{formatDate(entry.date)}</Text>
                        </View>
                      </View>
                      <Text style={styles.revenueAmount}>
                        ${(entry.net_revenue || entry.gross_revenue || 0).toFixed(0)}
                      </Text>
                    </View>

                    <View style={styles.shiftDetails}>
                      {entry.truck_name && (
                        <View style={styles.detailRow}>
                          <Ionicons name="car-outline" size={16} color="#64748B" />
                          <Text style={styles.detailText}>Truck: {entry.truck_name}</Text>
                        </View>
                      )}
                      {entry.total_tips != null && entry.total_tips > 0 && (
                        <View style={styles.detailRow}>
                          <Ionicons name="cash-outline" size={16} color="#64748B" />
                          <Text style={styles.detailText}>
                            Tips: ${entry.total_tips.toFixed(0)}
                          </Text>
                        </View>
                      )}
                    </View>

                    <View style={styles.actionRow}>
                      <TouchableOpacity
                        style={styles.rejectButton}
                        onPress={() => handleRejectRevenue(entry.id)}
                      >
                        <Ionicons name="close" size={18} color="#EF4444" />
                        <Text style={styles.rejectButtonText}>Reject</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.approveButton}
                        onPress={() => handleApproveRevenue(entry.id)}
                      >
                        <Ionicons name="checkmark" size={18} color="#FFFFFF" />
                        <Text style={styles.approveButtonText}>Approve</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ))
              )}
            </>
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
    padding: 20,
    paddingBottom: 10,
    gap: 12,
  },
  backButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
    flex: 1,
  },
  pendingBadge: {
    backgroundColor: '#EF4444',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  pendingBadgeText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: 'bold',
  },
  summaryRow: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 12,
    marginBottom: 20,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: '#1E293B',
    borderRadius: 14,
    padding: 18,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  summaryCardActive: {
    borderColor: '#3B82F630',
    backgroundColor: '#1E293B',
  },
  summaryValue: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#E2E8F0',
    marginTop: 8,
  },
  summaryLabel: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 4,
    textAlign: 'center',
  },
  section: {
    paddingHorizontal: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#E2E8F0',
    marginBottom: 16,
  },
  emptyState: {
    alignItems: 'center',
    padding: 40,
    backgroundColor: '#1E293B',
    borderRadius: 16,
  },
  emptyTitle: {
    color: '#E2E8F0',
    fontSize: 18,
    fontWeight: '600',
    marginTop: 12,
  },
  emptyText: {
    color: '#64748B',
    marginTop: 4,
    fontSize: 14,
  },
  approvalCard: {
    backgroundColor: '#1E293B',
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  employeeInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatarSmall: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#3B82F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarSmallText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  employeeName: {
    color: '#E2E8F0',
    fontSize: 16,
    fontWeight: '600',
  },
  dateText: {
    color: '#64748B',
    fontSize: 13,
    marginTop: 2,
  },
  pendingTag: {
    backgroundColor: '#F59E0B20',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  pendingTagText: {
    color: '#F59E0B',
    fontSize: 12,
    fontWeight: '600',
  },
  revenueAmount: {
    color: '#10B981',
    fontSize: 20,
    fontWeight: '700',
  },
  shiftDetails: {
    backgroundColor: '#0F172A',
    borderRadius: 10,
    padding: 12,
    gap: 8,
    marginBottom: 12,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  detailText: {
    color: '#94A3B8',
    fontSize: 14,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
  },
  rejectButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderRadius: 10,
    backgroundColor: '#EF444420',
    borderWidth: 1,
    borderColor: '#EF4444',
    gap: 6,
  },
  rejectButtonText: {
    color: '#EF4444',
    fontSize: 14,
    fontWeight: '600',
  },
  approveButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderRadius: 10,
    backgroundColor: '#10B981',
    gap: 6,
  },
  approveButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
});
