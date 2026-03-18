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
import { reportsAPI, timeTrackingAPI, notificationsAPI } from '@/src/services/api';

interface OverviewData {
  today?: { shifts?: number; active_shifts?: number; scheduled_jobs?: number };
  pending?: { approvals?: number; tasks?: number };
  week?: { total_hours?: number; shifts_approved?: number };
  active?: { trips?: number };
}

export default function DashboardScreen() {
  const { user, logout } = useAuthStore();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [overview, setOverview] = useState<OverviewData>({});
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
        setOverview(overviewRes.value.data || {});
      }
      if (shiftRes.status === 'fulfilled') {
        // v2 API returns shift directly or null
        const shiftData = shiftRes.value.data;
        setActiveShift(shiftData && shiftData !== null ? shiftData : null);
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

  const getUserDisplayName = () => {
    if (user?.name) return user.name.split(' ')[0];
    if (user?.full_name) return user.full_name.split(' ')[0];
    if (user?.username) return user.username;
    return 'User';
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
      field_worker: 'Field Worker',
      supervisor: 'Supervisor',
      field_supervisor: 'Field Supervisor',
      field_manager: 'Field Manager',
      operations_manager: 'Operations Manager',
      admin: 'Administrator',
    };
    return labels[role] || role;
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
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>Hello, {getUserDisplayName()}!</Text>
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
            <TouchableOpacity style={styles.avatarBtn} onPress={() => router.push('/profile')}>
              <View style={styles.avatarCircle}>
                <Text style={styles.avatarText}>
                  {(user?.name || user?.full_name || user?.username || 'U').charAt(0).toUpperCase()}
                </Text>
              </View>
            </TouchableOpacity>
          </View>
        </View>

        {/* Active Shift Banner */}
        {activeShift && (
          <TouchableOpacity style={styles.shiftBanner} onPress={() => router.push('/(tabs)/clock')}>
            <View style={styles.shiftInfo}>
              <View style={styles.shiftDot} />
              <Text style={styles.shiftText}>Currently Clocked In</Text>
            </View>
            <Text style={styles.shiftLink}>View →</Text>
          </TouchableOpacity>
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
                <View style={[styles.quickActionIcon, { backgroundColor: action.color + '15' }]}>
                  <Ionicons name={action.icon as any} size={24} color={action.color} />
                </View>
                <Text style={styles.quickActionLabel}>{action.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Stats Cards - Using v2 API structure */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Today's Overview</Text>
          <View style={styles.statsGrid}>
            <View style={styles.statCard}>
              <Ionicons name="people" size={22} color="#3B82F6" />
              <Text style={styles.statValue}>{overview.today?.active_shifts || 0}</Text>
              <Text style={styles.statLabel}>Active Shifts</Text>
            </View>
            <View style={styles.statCard}>
              <Ionicons name="clipboard" size={22} color="#F59E0B" />
              <Text style={styles.statValue}>{overview.pending?.tasks || 0}</Text>
              <Text style={styles.statLabel}>Pending Tasks</Text>
            </View>
            <View style={styles.statCard}>
              <Ionicons name="checkmark-done" size={22} color="#10B981" />
              <Text style={styles.statValue}>{overview.pending?.approvals || 0}</Text>
              <Text style={styles.statLabel}>Approvals</Text>
            </View>
            <View style={styles.statCard}>
              <Ionicons name="navigate" size={22} color="#8B5CF6" />
              <Text style={styles.statValue}>{overview.active?.trips || 0}</Text>
              <Text style={styles.statLabel}>Active Trips</Text>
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
              { icon: 'person-circle', label: 'Profile', route: '/profile' },
            ].map((item, index) => (
              <TouchableOpacity
                key={index}
                style={[styles.menuItem, index === 4 && { borderBottomWidth: 0 }]}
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
    padding: 2,
  },
  avatarCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#3B82F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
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
    marginTop: 8,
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
    borderRadius: 14,
    padding: 18,
    alignItems: 'center',
  },
  quickActionIcon: {
    width: 50,
    height: 50,
    borderRadius: 14,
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
    borderRadius: 14,
    padding: 18,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 26,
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
    borderRadius: 14,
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
