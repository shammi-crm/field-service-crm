import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useAuthStore } from '@/src/store/authStore';
import { storage } from '@/src/utils/storage';

interface MenuItem {
  id: string;
  title: string;
  subtitle?: string;
  icon: keyof typeof Ionicons.glyphMap;
  route: string;
  color: string;
  adminOnly?: boolean;
  managerOnly?: boolean;
}

export default function MoreScreen() {
  const { user, logout } = useAuthStore();
  
  const isAdmin = user?.role === 'admin';
  const isManager = ['admin', 'supervisor', 'field_supervisor', 'field_manager', 'operations_manager'].includes(user?.role || '');

  // Menu sections based on role
  const adminMenuItems: MenuItem[] = [
    {
      id: 'users',
      title: 'User Management',
      subtitle: 'Add, edit, manage employees',
      icon: 'people',
      route: '/admin/users',
      color: '#3B82F6',
      adminOnly: true,
    },
    {
      id: 'all-tasks',
      title: 'All Tasks',
      subtitle: 'View & manage all tasks',
      icon: 'clipboard',
      route: '/admin/all-tasks',
      color: '#8B5CF6',
      managerOnly: true,
    },
    {
      id: 'schedules-manage',
      title: 'Schedule Management',
      subtitle: 'Create & assign schedules',
      icon: 'calendar',
      route: '/admin/schedules',
      color: '#10B981',
      managerOnly: true,
    },
    {
      id: 'time-tracking-all',
      title: 'Time Tracking',
      subtitle: 'View all employee hours',
      icon: 'time',
      route: '/admin/time-tracking',
      color: '#F59E0B',
      managerOnly: true,
    },
    {
      id: 'revenue-all',
      title: 'Revenue Reports',
      subtitle: 'All daily revenue entries',
      icon: 'cash',
      route: '/admin/revenue',
      color: '#10B981',
      managerOnly: true,
    },
    {
      id: 'reports',
      title: 'Reports & Analytics',
      subtitle: 'Dashboard & insights',
      icon: 'bar-chart',
      route: '/admin/reports',
      color: '#EC4899',
      managerOnly: true,
    },
    {
      id: 'geofences',
      title: 'Geofence Management',
      subtitle: 'Manage work zones',
      icon: 'location',
      route: '/admin/geofences',
      color: '#6366F1',
      adminOnly: true,
    },
    {
      id: 'trucks',
      title: 'Fleet Management',
      subtitle: 'Manage trucks & vehicles',
      icon: 'car',
      route: '/admin/trucks',
      color: '#14B8A6',
      adminOnly: true,
    },
    {
      id: 'announcements',
      title: 'Announcements',
      subtitle: 'Send notifications to all',
      icon: 'megaphone',
      route: '/admin/announcements',
      color: '#F97316',
      managerOnly: true,
    },
    {
      id: 'time-off-requests',
      title: 'Time Off Requests',
      subtitle: 'Approve/deny requests',
      icon: 'calendar-outline',
      route: '/admin/time-off-requests',
      color: '#EF4444',
      managerOnly: true,
    },
  ];

  const employeeMenuItems: MenuItem[] = [
    {
      id: 'tasks',
      title: 'My Tasks',
      subtitle: 'View assigned tasks',
      icon: 'checkbox',
      route: '/tasks',
      color: '#8B5CF6',
    },
    {
      id: 'tips',
      title: 'Tips Dashboard',
      subtitle: 'View your tips',
      icon: 'wallet',
      route: '/tips',
      color: '#10B981',
    },
    {
      id: 'availability',
      title: 'Availability',
      subtitle: 'Set your availability',
      icon: 'time-outline',
      route: '/availability',
      color: '#3B82F6',
    },
    {
      id: 'timeoff',
      title: 'Time Off',
      subtitle: 'Request time off',
      icon: 'airplane',
      route: '/timeoff',
      color: '#F59E0B',
    },
    {
      id: 'training',
      title: 'Training',
      subtitle: 'Training modules & quizzes',
      icon: 'school',
      route: '/training',
      color: '#EC4899',
    },
    {
      id: 'chat',
      title: 'Messages',
      subtitle: 'Team chat',
      icon: 'chatbubbles',
      route: '/chat',
      color: '#6366F1',
    },
    {
      id: 'notifications',
      title: 'Notifications',
      subtitle: 'View all notifications',
      icon: 'notifications',
      route: '/notifications',
      color: '#EF4444',
    },
  ];

  const settingsMenuItems: MenuItem[] = [
    {
      id: 'profile',
      title: 'Profile',
      subtitle: 'Edit your profile',
      icon: 'person-circle',
      route: '/profile',
      color: '#64748B',
    },
    {
      id: 'settings',
      title: 'Settings',
      subtitle: 'App settings',
      icon: 'settings',
      route: '/settings',
      color: '#64748B',
    },
  ];

  const handleLogout = async () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: async () => {
            await storage.removeItem('auth_token');
            logout();
            router.replace('/');
          },
        },
      ]
    );
  };

  const renderMenuItem = (item: MenuItem) => (
    <TouchableOpacity
      key={item.id}
      style={styles.menuItem}
      onPress={() => router.push(item.route as any)}
    >
      <View style={[styles.menuIconContainer, { backgroundColor: item.color + '20' }]}>
        <Ionicons name={item.icon} size={24} color={item.color} />
      </View>
      <View style={styles.menuTextContainer}>
        <Text style={styles.menuTitle}>{item.title}</Text>
        {item.subtitle && (
          <Text style={styles.menuSubtitle}>{item.subtitle}</Text>
        )}
      </View>
      <Ionicons name="chevron-forward" size={20} color="#64748B" />
    </TouchableOpacity>
  );

  const filteredAdminItems = adminMenuItems.filter(item => {
    if (item.adminOnly) return isAdmin;
    if (item.managerOnly) return isManager;
    return true;
  });

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>More</Text>
        </View>

        {/* User Info Card */}
        <View style={styles.userCard}>
          <View style={styles.userAvatar}>
            <Text style={styles.userAvatarText}>
              {(user?.name || user?.full_name || user?.username || 'U').charAt(0)}
            </Text>
          </View>
          <View style={styles.userInfo}>
            <Text style={styles.userName}>{user?.name || user?.full_name || user?.username}</Text>
            <Text style={styles.userRole}>{user?.role?.replace('_', ' ').toUpperCase()}</Text>
          </View>
        </View>

        {/* Admin/Manager Section */}
        {isManager && filteredAdminItems.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              {isAdmin ? 'Admin Panel' : 'Management'}
            </Text>
            <View style={styles.menuContainer}>
              {filteredAdminItems.map(renderMenuItem)}
            </View>
          </View>
        )}

        {/* Employee Features */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Features</Text>
          <View style={styles.menuContainer}>
            {employeeMenuItems.map(renderMenuItem)}
          </View>
        </View>

        {/* Settings */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Account</Text>
          <View style={styles.menuContainer}>
            {settingsMenuItems.map(renderMenuItem)}
          </View>
        </View>

        {/* Logout Button */}
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={24} color="#EF4444" />
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>

        {/* Version Info */}
        <Text style={styles.versionText}>ServiceFlow v1.0.0</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F172A',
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
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E293B',
    margin: 20,
    marginTop: 10,
    padding: 16,
    borderRadius: 16,
  },
  userAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#10B981',
    justifyContent: 'center',
    alignItems: 'center',
  },
  userAvatarText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  userInfo: {
    marginLeft: 16,
    flex: 1,
  },
  userName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  userRole: {
    fontSize: 13,
    color: '#10B981',
    marginTop: 2,
    fontWeight: '600',
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748B',
    textTransform: 'uppercase',
    letterSpacing: 1,
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  menuContainer: {
    backgroundColor: '#1E293B',
    marginHorizontal: 20,
    borderRadius: 16,
    overflow: 'hidden',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#334155',
  },
  menuIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuTextContainer: {
    flex: 1,
    marginLeft: 14,
  },
  menuTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: '#E2E8F0',
  },
  menuSubtitle: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 2,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1E293B',
    marginHorizontal: 20,
    marginTop: 10,
    padding: 16,
    borderRadius: 16,
    gap: 10,
  },
  logoutText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#EF4444',
  },
  versionText: {
    textAlign: 'center',
    color: '#475569',
    fontSize: 12,
    marginTop: 20,
    marginBottom: 40,
  },
});
