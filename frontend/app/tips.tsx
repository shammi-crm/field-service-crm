import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Stack, router } from 'expo-router';
import { tipsAPI } from '@/src/services/api';

interface TipsDashboard {
  total_tips: number;
  this_week: number;
  this_month: number;
  average_per_job: number;
  recent_tips: TipEntry[];
}

interface TipEntry {
  id: string;
  amount: number;
  date: string;
  job_id?: string;
}

export default function TipsScreen() {
  const [dashboard, setDashboard] = useState<TipsDashboard | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchTips = async () => {
    try {
      const response = await tipsAPI.getMyDashboard();
      setDashboard(response.data);
    } catch (error) {
      console.log('Error fetching tips:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTips();
  }, []);

  const onRefresh = async () => {
    setIsRefreshing(true);
    await fetchTips();
    setIsRefreshing(false);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });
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
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#E2E8F0" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>My Tips</Text>
        </View>

        {/* Summary Cards */}
        <View style={styles.summaryGrid}>
          <View style={styles.summaryCard}>
            <Ionicons name="wallet" size={28} color="#10B981" />
            <Text style={styles.summaryValue}>${dashboard?.total_tips || 0}</Text>
            <Text style={styles.summaryLabel}>Total Tips</Text>
          </View>
          <View style={styles.summaryCard}>
            <Ionicons name="calendar" size={28} color="#3B82F6" />
            <Text style={styles.summaryValue}>${dashboard?.this_week || 0}</Text>
            <Text style={styles.summaryLabel}>This Week</Text>
          </View>
          <View style={styles.summaryCard}>
            <Ionicons name="trending-up" size={28} color="#8B5CF6" />
            <Text style={styles.summaryValue}>${dashboard?.this_month || 0}</Text>
            <Text style={styles.summaryLabel}>This Month</Text>
          </View>
          <View style={styles.summaryCard}>
            <Ionicons name="analytics" size={28} color="#F59E0B" />
            <Text style={styles.summaryValue}>${dashboard?.average_per_job || 0}</Text>
            <Text style={styles.summaryLabel}>Avg per Job</Text>
          </View>
        </View>

        {/* Recent Tips */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Recent Tips</Text>
          {(!dashboard?.recent_tips || dashboard.recent_tips.length === 0) ? (
            <View style={styles.emptyState}>
              <Ionicons name="cash-outline" size={48} color="#64748B" />
              <Text style={styles.emptyText}>No tips recorded yet</Text>
            </View>
          ) : (
            dashboard.recent_tips.map((tip, index) => (
              <View key={tip.id || index} style={styles.tipItem}>
                <View style={styles.tipLeft}>
                  <View style={styles.tipIcon}>
                    <Ionicons name="cash" size={20} color="#10B981" />
                  </View>
                  <View>
                    <Text style={styles.tipAmount}>${tip.amount}</Text>
                    <Text style={styles.tipDate}>{formatDate(tip.date)}</Text>
                  </View>
                </View>
                {tip.job_id && (
                  <Text style={styles.tipJob}>Job #{tip.job_id.slice(-6)}</Text>
                )}
              </View>
            ))
          )}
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
    alignItems: 'center',
    padding: 20,
    paddingBottom: 10,
  },
  backButton: {
    marginRight: 16,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 20,
    paddingTop: 10,
    gap: 12,
  },
  summaryCard: {
    width: '48%',
    backgroundColor: '#1E293B',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
  },
  summaryValue: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginTop: 12,
  },
  summaryLabel: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 4,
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
  tipItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#1E293B',
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
  },
  tipLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  tipIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#10B98120',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  tipAmount: {
    color: '#E2E8F0',
    fontSize: 18,
    fontWeight: '600',
  },
  tipDate: {
    color: '#64748B',
    fontSize: 13,
    marginTop: 2,
  },
  tipJob: {
    color: '#64748B',
    fontSize: 12,
  },
});
