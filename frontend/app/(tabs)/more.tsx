import React from 'react';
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

export default function MoreScreen() {
  const { user, logout } = useAuthStore();

  const handleLogout = () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: async () => {
            await logout();
            router.replace('/');
          },
        },
      ]
    );
  };

  const menuSections = [
    {
      title: 'Work',
      items: [
        { icon: 'checkmark-circle', label: 'Tasks', route: '/tasks', color: '#F59E0B' },
        { icon: 'receipt', label: 'My Tips', route: '/tips', color: '#10B981' },
        { icon: 'chatbubbles', label: 'Messages', route: '/chat', color: '#3B82F6' },
      ],
    },
    {
      title: 'Learning',
      items: [
        { icon: 'school', label: 'Training', route: '/training', color: '#8B5CF6' },
      ],
    },
    {
      title: 'Time Management',
      items: [
        { icon: 'calendar', label: 'Availability', route: '/availability', color: '#EC4899' },
        { icon: 'airplane', label: 'Time Off', route: '/timeoff', color: '#06B6D4' },
      ],
    },
    {
      title: 'Account',
      items: [
        { icon: 'person', label: 'Profile', route: '/profile', color: '#64748B' },
        { icon: 'notifications', label: 'Notifications', route: '/notifications', color: '#EF4444' },
        { icon: 'settings', label: 'Settings', route: '/settings', color: '#94A3B8' },
      ],
    },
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

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView style={styles.scrollView}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>More</Text>
        </View>

        {/* User Card */}
        <TouchableOpacity
          style={styles.userCard}
          onPress={() => router.push('/profile')}
        >
          <View style={styles.avatarContainer}>
            <Ionicons name="person-circle" size={56} color="#10B981" />
          </View>
          <View style={styles.userInfo}>
            <Text style={styles.userName}>
              {user?.full_name || user?.first_name || user?.username || 'User'}
            </Text>
            <Text style={styles.userRole}>{getRoleLabel(user?.role || '')}</Text>
            <Text style={styles.userEmail}>{user?.email}</Text>
          </View>
          <Ionicons name="chevron-forward" size={24} color="#64748B" />
        </TouchableOpacity>

        {/* Menu Sections */}
        {menuSections.map((section, sectionIndex) => (
          <View key={sectionIndex} style={styles.section}>
            <Text style={styles.sectionTitle}>{section.title}</Text>
            <View style={styles.menuList}>
              {section.items.map((item, itemIndex) => (
                <TouchableOpacity
                  key={itemIndex}
                  style={[
                    styles.menuItem,
                    itemIndex === section.items.length - 1 && styles.menuItemLast,
                  ]}
                  onPress={() => router.push(item.route as any)}
                >
                  <View style={styles.menuItemLeft}>
                    <View
                      style={[styles.iconContainer, { backgroundColor: item.color + '20' }]}
                    >
                      <Ionicons name={item.icon as any} size={20} color={item.color} />
                    </View>
                    <Text style={styles.menuItemLabel}>{item.label}</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={20} color="#64748B" />
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ))}

        {/* Logout Button */}
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={22} color="#EF4444" />
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>

        <View style={styles.footer}>
          <Text style={styles.version}>Junk Professionals CRM v1.0.0</Text>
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
    marginHorizontal: 20,
    padding: 16,
    borderRadius: 16,
    marginBottom: 20,
  },
  avatarContainer: {
    marginRight: 12,
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
  },
  userRole: {
    color: '#10B981',
    fontSize: 13,
    marginTop: 2,
  },
  userEmail: {
    color: '#64748B',
    fontSize: 13,
    marginTop: 2,
  },
  section: {
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  sectionTitle: {
    color: '#64748B',
    fontSize: 13,
    fontWeight: '600',
    textTransform: 'uppercase',
    marginBottom: 10,
    marginLeft: 4,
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
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#334155',
  },
  menuItemLast: {
    borderBottomWidth: 0,
  },
  menuItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconContainer: {
    width: 36,
    height: 36,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  menuItemLabel: {
    color: '#E2E8F0',
    fontSize: 16,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#7F1D1D',
    marginHorizontal: 20,
    padding: 16,
    borderRadius: 12,
    gap: 8,
  },
  logoutText: {
    color: '#FCA5A5',
    fontSize: 16,
    fontWeight: '600',
  },
  footer: {
    alignItems: 'center',
    padding: 30,
  },
  version: {
    color: '#475569',
    fontSize: 12,
  },
});
