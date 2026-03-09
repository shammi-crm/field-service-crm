import React, { useEffect, useState } from 'react';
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
import { useOfflineStore } from '@/src/store/offlineStore';
import { reportsAPI, timeTrackingAPI, notificationsAPI } from '@/src/services/api';
import { OfflineStatusBar } from '@/src/components/OfflineStatus';
import { offlineSyncManager } from '@/src/services/offlineSync';

interface DashboardData {
  todayJobs?: number;
  weeklyRevenue?: number;
  activeTrucks?: number;
  completedTasks?: number;
}

export default function DashboardScreen() {
  const { user, logout } = useAuthStore();
  const { refreshState } = useOfflineStore();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [dashboardData, setDashboardData] = useState<DashboardData>({});
  const [activeShift, setActiveShift] = useState<any>(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  const fetchData = async () => {
    try {
      const [overviewRes, shiftRes, notifRes] = await Promise.allSettled([
        reportsAPI.getOverview(),
        timeTrackingAPI.getActiveShift(),
        notificationsAPI.getUnreadCount(),
      ]);

      if (overviewRes.status === 'fulfilled') {
        setDashboardData(overviewRes.value.data || {});
      }
      if (shiftRes.status === 'fulfilled') {
        setActiveShift(shiftRes.value.data);
      }
      if (notifRes.status === 'fulfilled') {
        setUnreadCount(notifRes.value.data?.count || 0);
      }
    } catch (error) {
      console.log('Error fetching dashboard data:', error);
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

  const handleLogout = async () => {
    await logout();
    router.replace('/');
  };

  const quickActions = [
    { icon: 'time', label: 'Clock In/Out', route: '/(tabs)/clock', color: '#3B82F6' },
    { icon: 'cash', label: 'Daily Revenue', route: '/(tabs)/revenue', color: '#10B981' },
    { icon: 'calendar', label: 'My Schedule', route: '/(tabs)/schedule', color: '#8B5CF6' },
    { icon: 'checkmark-circle', label: 'Tasks', route: '/tasks', color: '#F59E0B' },
  ];

  const getRoleLabel = (role: string) => {
    const labels: Record<string, string> = {
      employee: 'Field Worker',
      supervisor: 'Supervisor',
      field_supervisor: 'Field Supervisor',
      field_manager: 'Field Manager',
      admin: 'Administrator',
    };
    return labels[role] || role;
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
      <OfflineStatusBar />
      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefresh}
            tintColor="#10B981"
          />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>Hello, {user?.first_name || (user as any)?.name?.split(' ')[0] || user?.username || 'User'}!</Text>
            <Text style={styles.roleText}>{getRoleLabel(user?.role || '')}</Text>
          </View>
          <View style={styles.headerRight}>
            <TouchableOpacity
              style={styles.notificationBtn}
              onPress={() => router.push('/notifications')}
            >
              <Ionicons name="notifications-outline" size={24} color="#E2E8F0" />
              {unreadCount > 0 && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{unreadCount > 9 ? '9+' : unreadCount}</Text>
                </View>
              )}
            </TouchableOpacity>
            <TouchableOpacity style={styles.avatarBtn} onPress={handleLogout}>
              <Ionicons name="person-circle" size={36} color="#10B981" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Active Shift Banner */}
        {activeShift && (
          <View style={styles.shiftBanner}>
            <View style={styles.shiftInfo}>
              <View style={styles.shiftDot} />
              <Text style={styles.shiftText}>Currently Clocked In</Text>
            </View>
            <TouchableOpacity onPress={() => router.push('/(tabs)/clock')}>
              <Text style={styles.shiftLink}>View</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Quick Actions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.quickActionsGrid}>
            {quickActions.map((action, index) => (
              <TouchableOpacity
                key={index}
                style={styles.quickActionCard}
                onPress={() => router.push(action.route as any)}
              >
                <View style={[styles.quickActionIcon, { backgroundColor: action.color + '20' }]}>
                  <Ionicons name={action.icon as any} size={24} color={action.color} />
                </View>
                <Text style={styles.quickActionLabel}>{action.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Stats Cards */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Today's Overview</Text>
          <View style={styles.statsGrid}>
            <View style={styles.statCard}>
              <Ionicons name="briefcase" size={24} color="#3B82F6" />
              <Text style={styles.statValue}>{dashboardData.todayJobs || 0}</Text>
              <Text style={styles.statLabel}>Jobs Today</Text>
            </View>
            <View style={styles.statCard}>
              <Ionicons name="wallet" size={24} color="#10B981" />
              <Text style={styles.statValue}>${dashboardData.weeklyRevenue || 0}</Text>
              <Text style={styles.statLabel}>Weekly Revenue</Text>
            </View>
            <View style={styles.statCard}>
              <Ionicons name="car" size={24} color="#F59E0B" />
              <Text style={styles.statValue}>{dashboardData.activeTrucks || 0}</Text>
              <Text style={styles.statLabel}>Active Trucks</Text>
            </View>
            <View style={styles.statCard}>
              <Ionicons name="checkmark-done" size={24} color="#8B5CF6" />
              <Text style={styles.statValue}>{dashboardData.completedTasks || 0}</Text>
              <Text style={styles.statLabel}>Tasks Done</Text>
            </View>
          </View>
        </View>

        {/* More Options */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>More Options</Text>
          <View style={styles.menuList}>
            {[
              { icon: 'receipt', label: 'My Tips', route: '/tips' },
              { icon: 'school', label: 'Training', route: '/training' },
              { icon: 'chatbubbles', label: 'Messages', route: '/chat' },
              { icon: 'airplane', label: 'Time Off', route: '/timeoff' },
              { icon: 'settings', label: 'Settings', route: '/profile' },
            ].map((item, index) => (
              <TouchableOpacity
                key={index}
                style={styles.menuItem}
                onPress={() => router.push(item.route as any)}
              >
                <View style={styles.menuItemLeft}>
                  <Ionicons name={item.icon as any} size={22} color="#64748B" />
                  <Text style={styles.menuItemLabel}>{item.label}</Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color="#64748B" />
              </TouchableOpacity>
            ))}
          </View>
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    paddingTop: 10,
  },
  greeting: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  roleText: {
    fontSize: 14,
    color: '#64748B',
    marginTop: 4,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  notificationBtn: {
    position: 'relative',
    padding: 4,
  },
  badge: {
    position: 'absolute',
    top: 0,
    right: 0,
    backgroundColor: '#EF4444',
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: 'bold',
  },
  avatarBtn: {
    padding: 4,
  },
  shiftBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#065F46',
    marginHorizontal: 20,
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  shiftInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  shiftDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#10B981',
    marginRight: 10,
  },
  shiftText: {
    color: '#A7F3D0',
    fontSize: 14,
    fontWeight: '500',
  },
  shiftLink: {
    color: '#10B981',
    fontWeight: '600',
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
  quickActionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  quickActionCard: {
    width: '48%',
    backgroundColor: '#1E293B',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  quickActionIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  quickActionLabel: {
    color: '#E2E8F0',
    fontSize: 14,
    fontWeight: '500',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  statCard: {
    width: '48%',
    backgroundColor: '#1E293B',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginTop: 8,
  },
  statLabel: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 4,
  },
  menuList: {
    backgroundColor: '#1E293B',
    borderRadius: 12,
    overflow: 'hidden',
  },
  menuItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#334155',
  },
  menuItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  menuItemLabel: {
    color: '#E2E8F0',
    fontSize: 16,
  },
});
