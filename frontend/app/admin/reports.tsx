import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Stack, router } from 'expo-router';
import api from '@/src/services/api';

const { width } = Dimensions.get('window');

export default function ReportsScreen() {
  const [stats, setStats] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchStats = async () => {
    try {
      const response = await api.get('/reports/dashboard');
      setStats(response.data);
    } catch (error) {
      console.log('Error fetching stats:', error);
      // Set mock data for demo
      setStats({
        total_revenue: 45230,
        total_jobs: 156,
        active_employees: 24,
        pending_tasks: 12,
        completed_tasks: 89,
        hours_worked: 1240,
      });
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
        <Text style={styles.headerTitle}>Reports & Analytics</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} tintColor="#10B981" />
        }
      >
        {/* Main Stats */}
        <View style={styles.statsGrid}>
          <View style={[styles.statCard, { backgroundColor: '#10B98120' }]}>
            <Ionicons name="cash" size={32} color="#10B981" />
            <Text style={styles.statValue}>${stats?.total_revenue?.toLocaleString() || 0}</Text>
            <Text style={styles.statLabel}>Total Revenue</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: '#3B82F620' }]}>
            <Ionicons name="briefcase" size={32} color="#3B82F6" />
            <Text style={styles.statValue}>{stats?.total_jobs || 0}</Text>
            <Text style={styles.statLabel}>Total Jobs</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: '#8B5CF620' }]}>
            <Ionicons name="people" size={32} color="#8B5CF6" />
            <Text style={styles.statValue}>{stats?.active_employees || 0}</Text>
            <Text style={styles.statLabel}>Active Employees</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: '#F59E0B20' }]}>
            <Ionicons name="time" size={32} color="#F59E0B" />
            <Text style={styles.statValue}>{stats?.hours_worked || 0}</Text>
            <Text style={styles.statLabel}>Hours Worked</Text>
          </View>
        </View>

        {/* Tasks Overview */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Tasks Overview</Text>
          <View style={styles.taskStats}>
            <View style={styles.taskStatItem}>
              <View style={[styles.taskIndicator, { backgroundColor: '#F59E0B' }]} />
              <Text style={styles.taskStatLabel}>Pending</Text>
              <Text style={styles.taskStatValue}>{stats?.pending_tasks || 0}</Text>
            </View>
            <View style={styles.taskStatItem}>
              <View style={[styles.taskIndicator, { backgroundColor: '#10B981' }]} />
              <Text style={styles.taskStatLabel}>Completed</Text>
              <Text style={styles.taskStatValue}>{stats?.completed_tasks || 0}</Text>
            </View>
          </View>
        </View>

        {/* Quick Actions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quick Reports</Text>
          <TouchableOpacity style={styles.reportButton}>
            <Ionicons name="document-text" size={24} color="#3B82F6" />
            <View style={styles.reportButtonText}>
              <Text style={styles.reportButtonTitle}>Daily Revenue Report</Text>
              <Text style={styles.reportButtonSubtitle}>View today's earnings</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#64748B" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.reportButton}>
            <Ionicons name="time" size={24} color="#10B981" />
            <View style={styles.reportButtonText}>
              <Text style={styles.reportButtonTitle}>Time Tracking Report</Text>
              <Text style={styles.reportButtonSubtitle}>Employee hours summary</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#64748B" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.reportButton}>
            <Ionicons name="checkbox" size={24} color="#8B5CF6" />
            <View style={styles.reportButtonText}>
              <Text style={styles.reportButtonTitle}>Task Completion Report</Text>
              <Text style={styles.reportButtonSubtitle}>Task status by employee</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#64748B" />
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F172A' },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scrollView: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    paddingBottom: 10,
  },
  backButton: { padding: 4 },
  headerTitle: { fontSize: 20, fontWeight: 'bold', color: '#FFFFFF' },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 10,
    gap: 10,
  },
  statCard: {
    width: (width - 50) / 2,
    padding: 20,
    borderRadius: 16,
    alignItems: 'center',
  },
  statValue: { fontSize: 24, fontWeight: 'bold', color: '#FFFFFF', marginTop: 12 },
  statLabel: { fontSize: 13, color: '#94A3B8', marginTop: 4 },
  section: { padding: 20 },
  sectionTitle: { fontSize: 18, fontWeight: '600', color: '#FFFFFF', marginBottom: 16 },
  taskStats: {
    flexDirection: 'row',
    backgroundColor: '#1E293B',
    borderRadius: 16,
    padding: 20,
    gap: 40,
  },
  taskStatItem: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  taskIndicator: { width: 12, height: 12, borderRadius: 6 },
  taskStatLabel: { color: '#94A3B8', fontSize: 14 },
  taskStatValue: { color: '#FFFFFF', fontSize: 18, fontWeight: 'bold' },
  reportButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E293B',
    padding: 16,
    borderRadius: 12,
    marginBottom: 10,
  },
  reportButtonText: { flex: 1, marginLeft: 14 },
  reportButtonTitle: { color: '#E2E8F0', fontSize: 16, fontWeight: '500' },
  reportButtonSubtitle: { color: '#64748B', fontSize: 13, marginTop: 2 },
});
