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

export default function RevenueAdminScreen() {
  const [entries, setEntries] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [totals, setTotals] = useState({ revenue: 0, expenses: 0, tips: 0, net: 0 });

  const fetchEntries = async () => {
    try {
      const response = await api.get('/daily-revenue');
      const data = response.data?.entries || response.data || [];
      setEntries(data);
      
      // Calculate totals
      const revenue = data.reduce((acc: number, e: any) => acc + (e.total_collected || 0), 0);
      const expenses = data.reduce((acc: number, e: any) => acc + (e.total_expenses || 0), 0);
      const tips = data.reduce((acc: number, e: any) => acc + (e.tips || 0), 0);
      setTotals({ revenue, expenses, tips, net: revenue - expenses });
    } catch (error) {
      console.log('Error fetching entries:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchEntries();
  }, []);

  const onRefresh = async () => {
    setIsRefreshing(true);
    await fetchEntries();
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
        <Text style={styles.headerTitle}>Revenue Reports</Text>
        <TouchableOpacity>
          <Ionicons name="download-outline" size={24} color="#10B981" />
        </TouchableOpacity>
      </View>

      {/* Summary Cards */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.summaryScroll}>
        <View style={[styles.summaryCard, { backgroundColor: '#10B98120' }]}>
          <Ionicons name="cash" size={24} color="#10B981" />
          <Text style={[styles.summaryValue, { color: '#10B981' }]}>
            ${totals.revenue.toLocaleString()}
          </Text>
          <Text style={styles.summaryLabel}>Total Revenue</Text>
        </View>
        <View style={[styles.summaryCard, { backgroundColor: '#EF444420' }]}>
          <Ionicons name="card" size={24} color="#EF4444" />
          <Text style={[styles.summaryValue, { color: '#EF4444' }]}>
            ${totals.expenses.toLocaleString()}
          </Text>
          <Text style={styles.summaryLabel}>Total Expenses</Text>
        </View>
        <View style={[styles.summaryCard, { backgroundColor: '#F59E0B20' }]}>
          <Ionicons name="wallet" size={24} color="#F59E0B" />
          <Text style={[styles.summaryValue, { color: '#F59E0B' }]}>
            ${totals.tips.toLocaleString()}
          </Text>
          <Text style={styles.summaryLabel}>Total Tips</Text>
        </View>
        <View style={[styles.summaryCard, { backgroundColor: '#3B82F620' }]}>
          <Ionicons name="trending-up" size={24} color="#3B82F6" />
          <Text style={[styles.summaryValue, { color: '#3B82F6' }]}>
            ${totals.net.toLocaleString()}
          </Text>
          <Text style={styles.summaryLabel}>Net Revenue</Text>
        </View>
      </ScrollView>

      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} tintColor="#10B981" />
        }
      >
        <Text style={styles.sectionTitle}>Recent Entries</Text>
        
        {entries.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="receipt-outline" size={64} color="#64748B" />
            <Text style={styles.emptyText}>No revenue entries yet</Text>
          </View>
        ) : (
          entries.map((entry) => (
            <TouchableOpacity key={entry.id} style={styles.entryCard}>
              <View style={styles.entryHeader}>
                <View>
                  <Text style={styles.entryDate}>
                    {new Date(entry.date || entry.created_at).toLocaleDateString()}
                  </Text>
                  <Text style={styles.entryEmployee}>
                    {entry.employee_name || entry.truck_name || 'Unknown'}
                  </Text>
                </View>
                <View style={[
                  styles.statusBadge,
                  { backgroundColor: entry.status === 'submitted' ? '#10B98120' : '#F59E0B20' }
                ]}>
                  <Text style={[
                    styles.statusText,
                    { color: entry.status === 'submitted' ? '#10B981' : '#F59E0B' }
                  ]}>
                    {entry.status || 'Draft'}
                  </Text>
                </View>
              </View>
              
              <View style={styles.entryDetails}>
                <View style={styles.detailItem}>
                  <Text style={styles.detailLabel}>Collected</Text>
                  <Text style={[styles.detailValue, { color: '#10B981' }]}>
                    ${entry.total_collected?.toLocaleString() || 0}
                  </Text>
                </View>
                <View style={styles.detailItem}>
                  <Text style={styles.detailLabel}>Expenses</Text>
                  <Text style={[styles.detailValue, { color: '#EF4444' }]}>
                    ${entry.total_expenses?.toLocaleString() || 0}
                  </Text>
                </View>
                <View style={styles.detailItem}>
                  <Text style={styles.detailLabel}>Tips</Text>
                  <Text style={[styles.detailValue, { color: '#F59E0B' }]}>
                    ${entry.tips?.toLocaleString() || 0}
                  </Text>
                </View>
              </View>
            </TouchableOpacity>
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
  summaryScroll: { paddingLeft: 20, marginBottom: 10 },
  summaryCard: {
    width: 140,
    padding: 16,
    borderRadius: 12,
    marginRight: 10,
    alignItems: 'center',
  },
  summaryValue: { fontSize: 20, fontWeight: 'bold', marginTop: 10 },
  summaryLabel: { fontSize: 12, color: '#94A3B8', marginTop: 4 },
  sectionTitle: { fontSize: 18, fontWeight: '600', color: '#FFFFFF', marginBottom: 16 },
  emptyState: { alignItems: 'center', paddingTop: 40 },
  emptyText: { color: '#64748B', fontSize: 16, marginTop: 16 },
  entryCard: {
    backgroundColor: '#1E293B',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  entryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  entryDate: { fontSize: 16, fontWeight: '600', color: '#E2E8F0' },
  entryEmployee: { fontSize: 13, color: '#64748B', marginTop: 4 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  statusText: { fontSize: 12, fontWeight: '600', textTransform: 'capitalize' },
  entryDetails: {
    flexDirection: 'row',
    backgroundColor: '#0F172A',
    borderRadius: 10,
    padding: 12,
  },
  detailItem: { flex: 1, alignItems: 'center' },
  detailLabel: { fontSize: 11, color: '#64748B', marginBottom: 4 },
  detailValue: { fontSize: 16, fontWeight: '600' },
});
