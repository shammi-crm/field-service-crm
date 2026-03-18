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
import { useAuthStore } from '@/src/store/authStore';
import {
  reportsAPI,
  adminUsersAPI,
  adminTimeTrackingAPI,
  adminRevenueAPI,
  liveTrackingAPI,
  geofencesAPI,
  trucksAPI,
} from '@/src/services/api';

interface DashboardStats {
  totalEmployees: number;
  activeShifts: number;
  pendingApprovals: number;
  trackedEmployees: number;
  clockedIn: number;
  totalTrucks: number;
  totalGeofences: number;
  revenueToday: number;
  pendingRevenue: number;
  totalShifts: number;
}

export default function AdminDashboardScreen() {
  const { user } = useAuthStore();
  const [stats, setStats] = useState<DashboardStats>({
    totalEmployees: 0,
    activeShifts: 0,
    pendingApprovals: 0,
    trackedEmployees: 0,
    clockedIn: 0,
    totalTrucks: 0,
    totalGeofences: 0,
    revenueToday: 0,
    pendingRevenue: 0,
    totalShifts: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchStats = async () => {
    try {
      const [usersRes, shiftsRes, trackingRes, trucksRes, geoRes, revenueRes, overviewRes] =
        await Promise.allSettled([
          adminUsersAPI.getAll(),
          adminTimeTrackingAPI.getAllShifts(),
          liveTrackingAPI.getEmployees(),
          trucksAPI.getAll(),
          geofencesAPI.getAll(),
          adminRevenueAPI.getAllEntries(),
          reportsAPI.getOverview(),
        ]);

      const newStats: DashboardStats = { ...stats };

      if (usersRes.status === 'fulfilled') {
        const users = Array.isArray(usersRes.value.data) ? usersRes.value.data : [];
        newStats.totalEmployees = users.length;
      }
      if (shiftsRes.status === 'fulfilled') {
        const shifts = Array.isArray(shiftsRes.value.data) ? shiftsRes.value.data : [];
        newStats.totalShifts = shifts.length;
        newStats.activeShifts = shifts.filter((s: any) => !s.clock_out).length;
        newStats.pendingApprovals = shifts.filter((s: any) => s.approval_status === 'pending').length;
      }
      if (trackingRes.status === 'fulfilled') {
        const tracked = Array.isArray(trackingRes.value.data) ? trackingRes.value.data : [];
        newStats.trackedEmployees = tracked.length;
        newStats.clockedIn = tracked.filter((e: any) => e.is_clocked_in).length;
      }
      if (trucksRes.status === 'fulfilled') {
        newStats.totalTrucks = Array.isArray(trucksRes.value.data)
          ? trucksRes.value.data.length
          : 0;
      }
      if (geoRes.status === 'fulfilled') {
        newStats.totalGeofences = Array.isArray(geoRes.value.data)
          ? geoRes.value.data.length
          : 0;
      }
      if (revenueRes.status === 'fulfilled') {
        const rev = revenueRes.value.data;
        newStats.revenueToday = rev?.summary?.total_gross || 0;
        newStats.pendingRevenue = rev?.summary?.pending_approvals || 0;
      }

      setStats(newStats);
    } catch (error) {
      console.log('Error fetching admin stats:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const onRefresh = async () => {
    setIsRefreshing(true);
    await fetchStats();
    setIsRefreshing(false);
  };

  const adminMenuItems = [
    {
      icon: 'navigate',
      label: 'Live Tracking',
      description: `${stats.clockedIn} clocked in, ${stats.trackedEmployees} tracked`,
      route: '/tracking',
      color: '#3B82F6',
      badge: stats.clockedIn,
    },
    {
      icon: 'document-text',
      label: 'Timesheets',
      description: `${stats.totalShifts} total shifts`,
      route: '/timesheets',
      color: '#8B5CF6',
    },
    {
      icon: 'checkmark-done-circle',
      label: 'Approvals',
      description: `${stats.pendingApprovals + stats.pendingRevenue} pending`,
      route: '/approvals',
      color: '#F59E0B',
      badge: stats.pendingApprovals + stats.pendingRevenue,
    },
    {
      icon: 'people',
      label: 'Employees',
      description: `${stats.totalEmployees} total members`,
      route: '/employees',
      color: '#10B981',
    },
    {
      icon: 'car',
      label: 'Fleet',
      description: `${stats.totalTrucks} trucks`,
      route: '/fleet',
      color: '#EF4444',
    },
    {
      icon: 'location',
      label: 'Geofences',
      description: `${stats.totalGeofences} work zones`,
      route: '/geofences',
      color: '#06B6D4',
    },
  ];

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
          <View>
            <Text style={styles.headerTitle}>Admin Dashboard</Text>
            <Text style={styles.headerSubtitle}>ServiceFlow Management</Text>
          </View>
        </View>

        {/* Top Stats */}
        <View style={styles.topStats}>
          <View style={[styles.topStatCard, { backgroundColor: '#1E3A5F' }]}>
            <Ionicons name="people" size={28} color="#3B82F6" />
            <Text style={styles.topStatValue}>{stats.totalEmployees}</Text>
            <Text style={styles.topStatLabel}>Employees</Text>
          </View>
          <View style={[styles.topStatCard, { backgroundColor: '#1A3F2A' }]}>
            <Ionicons name="radio-button-on" size={28} color="#10B981" />
            <Text style={styles.topStatValue}>{stats.activeShifts}</Text>
            <Text style={styles.topStatLabel}>Active Shifts</Text>
          </View>
          <View style={[styles.topStatCard, { backgroundColor: '#3D2F00' }]}>
            <Ionicons name="alert-circle" size={28} color="#F59E0B" />
            <Text style={styles.topStatValue}>{stats.pendingApprovals}</Text>
            <Text style={styles.topStatLabel}>Pending</Text>
          </View>
        </View>

        {/* Revenue Stats */}
        <View style={styles.revenueCard}>
          <View style={styles.revenueHeader}>
            <View>
              <Text style={styles.revenueLabel}>Total Revenue</Text>
              <Text style={styles.revenueValue}>${stats.revenueToday.toLocaleString()}</Text>
            </View>
            <Ionicons name="trending-up" size={28} color="#10B981" />
          </View>
        </View>

        {/* Admin Menu */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Management</Text>
          {adminMenuItems.map((item, index) => (
            <TouchableOpacity
              key={index}
              style={styles.menuCard}
              onPress={() => router.push(item.route as any)}
            >
              <View style={[styles.menuIconContainer, { backgroundColor: item.color + '20' }]}>
                <Ionicons name={item.icon as any} size={24} color={item.color} />
              </View>
              <View style={styles.menuContent}>
                <Text style={styles.menuLabel}>{item.label}</Text>
                <Text style={styles.menuDescription}>{item.description}</Text>
              </View>
              <View style={styles.menuRight}>
                {item.badge != null && item.badge > 0 && (
                  <View style={[styles.menuBadge, { backgroundColor: item.color }]}>
                    <Text style={styles.menuBadgeText}>{item.badge}</Text>
                  </View>
                )}
                <Ionicons name="chevron-forward" size={20} color="#64748B" />
              </View>
            </TouchableOpacity>
          ))}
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
    fontSize: 22,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  headerSubtitle: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 2,
  },
  topStats: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 10,
    marginBottom: 16,
  },
  topStatCard: {
    flex: 1,
    borderRadius: 14,
    padding: 16,
    alignItems: 'center',
  },
  topStatValue: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#E2E8F0',
    marginTop: 8,
  },
  topStatLabel: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 4,
  },
  revenueCard: {
    backgroundColor: '#1E293B',
    marginHorizontal: 20,
    borderRadius: 14,
    padding: 20,
    marginBottom: 20,
    borderLeftWidth: 4,
    borderLeftColor: '#10B981',
  },
  revenueHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  revenueLabel: {
    color: '#64748B',
    fontSize: 14,
  },
  revenueValue: {
    color: '#10B981',
    fontSize: 30,
    fontWeight: 'bold',
    marginTop: 4,
  },
  section: {
    paddingHorizontal: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#E2E8F0',
    marginBottom: 16,
  },
  menuCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E293B',
    borderRadius: 14,
    padding: 16,
    marginBottom: 10,
  },
  menuIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuContent: {
    flex: 1,
    marginLeft: 14,
  },
  menuLabel: {
    color: '#E2E8F0',
    fontSize: 16,
    fontWeight: '600',
  },
  menuDescription: {
    color: '#64748B',
    fontSize: 13,
    marginTop: 3,
  },
  menuRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  menuBadge: {
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 3,
    minWidth: 24,
    alignItems: 'center',
  },
  menuBadgeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
});
