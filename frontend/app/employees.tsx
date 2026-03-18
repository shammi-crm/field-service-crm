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
import { adminUsersAPI } from '@/src/services/api';

interface Employee {
  id: string;
  name: string;
  email: string;
  username?: string;
  role: string;
  phone?: string;
  is_active?: boolean;
  service_area_ids?: string[];
}

export default function EmployeesScreen() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [filter, setFilter] = useState<string>('all');

  const fetchEmployees = async () => {
    try {
      const response = await adminUsersAPI.getAll();
      const data = Array.isArray(response.data) ? response.data : [];
      setEmployees(data);
    } catch (error) {
      console.log('Error fetching employees:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchEmployees();
  }, []);

  const onRefresh = async () => {
    setIsRefreshing(true);
    await fetchEmployees();
    setIsRefreshing(false);
  };

  const filteredEmployees = employees.filter((emp) => {
    if (filter === 'all') return true;
    if (filter === 'active') return emp.is_active !== false;
    if (filter === 'admin') return emp.role === 'admin';
    if (filter === 'employee') return emp.role === 'employee' || emp.role === 'field_worker';
    return true;
  });

  const getRoleColor = (role: string) => {
    switch (role) {
      case 'admin': return '#EF4444';
      case 'supervisor': case 'field_supervisor': return '#F59E0B';
      case 'operations_manager': case 'field_manager': return '#8B5CF6';
      default: return '#3B82F6';
    }
  };

  const getRoleLabel = (role: string) => {
    const labels: Record<string, string> = {
      admin: 'Admin',
      employee: 'Employee',
      field_worker: 'Field Worker',
      supervisor: 'Supervisor',
      field_supervisor: 'Field Supervisor',
      field_manager: 'Field Manager',
      operations_manager: 'Ops Manager',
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
          <RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} tintColor="#3B82F6" />
        }
      >
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#E2E8F0" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Employees ({employees.length})</Text>
          <View style={{ width: 32 }} />
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterRow}>
          {['all', 'active', 'admin', 'employee'].map((f) => (
            <TouchableOpacity
              key={f}
              style={[styles.filterChip, filter === f && styles.filterChipActive]}
              onPress={() => setFilter(f)}
            >
              <Text style={[styles.filterChipText, filter === f && styles.filterChipTextActive]}>
                {f.charAt(0).toUpperCase() + f.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <View style={styles.section}>
          {filteredEmployees.map((emp) => (
            <View key={emp.id} style={styles.employeeCard}>
              <View style={styles.cardLeft}>
                <View style={[styles.avatar, { backgroundColor: getRoleColor(emp.role) }]}>
                  <Text style={styles.avatarText}>{emp.name.charAt(0)}</Text>
                </View>
                <View style={styles.cardInfo}>
                  <Text style={styles.empName}>{emp.name}</Text>
                  <Text style={styles.empEmail}>{emp.email}</Text>
                  {emp.phone && <Text style={styles.empPhone}>{emp.phone}</Text>}
                </View>
              </View>
              <View style={styles.cardRight}>
                <View style={[styles.roleBadge, { backgroundColor: getRoleColor(emp.role) + '20' }]}>
                  <Text style={[styles.roleText, { color: getRoleColor(emp.role) }]}>
                    {getRoleLabel(emp.role)}
                  </Text>
                </View>
                <View style={[styles.statusDot, { backgroundColor: emp.is_active !== false ? '#10B981' : '#64748B' }]} />
              </View>
            </View>
          ))}
        </View>
        <View style={{ height: 20 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F172A' },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scrollView: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 20, paddingBottom: 10 },
  backButton: { padding: 4 },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: '#FFFFFF' },
  filterRow: { paddingHorizontal: 20, marginBottom: 16 },
  filterChip: { backgroundColor: '#1E293B', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, marginRight: 8, borderWidth: 1, borderColor: '#334155' },
  filterChipActive: { backgroundColor: '#3B82F620', borderColor: '#3B82F6' },
  filterChipText: { color: '#94A3B8', fontSize: 13, fontWeight: '500' },
  filterChipTextActive: { color: '#3B82F6' },
  section: { paddingHorizontal: 20 },
  employeeCard: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#1E293B', borderRadius: 14, padding: 16, marginBottom: 10 },
  cardLeft: { flexDirection: 'row', alignItems: 'center', flex: 1, gap: 12 },
  avatar: { width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center' },
  avatarText: { color: '#FFFFFF', fontSize: 18, fontWeight: '700' },
  cardInfo: { flex: 1 },
  empName: { color: '#E2E8F0', fontSize: 16, fontWeight: '600' },
  empEmail: { color: '#64748B', fontSize: 13, marginTop: 2 },
  empPhone: { color: '#64748B', fontSize: 12, marginTop: 2 },
  cardRight: { alignItems: 'flex-end', gap: 8 },
  roleBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  roleText: { fontSize: 12, fontWeight: '600' },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
});
