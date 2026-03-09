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
import { trainingAPI } from '@/src/services/api';

interface TrainingModule {
  id: string;
  title: string;
  description?: string;
  duration?: string;
  progress?: number;
  completed?: boolean;
  category?: string;
}

export default function TrainingScreen() {
  const [modules, setModules] = useState<TrainingModule[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchModules = async () => {
    try {
      const response = await trainingAPI.getModules();
      setModules(response.data?.modules || response.data || []);
    } catch (error) {
      console.log('Error fetching training modules:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchModules();
  }, []);

  const onRefresh = async () => {
    setIsRefreshing(true);
    await fetchModules();
    setIsRefreshing(false);
  };

  const getCategoryColor = (category?: string) => {
    switch (category) {
      case 'safety': return '#EF4444';
      case 'operations': return '#3B82F6';
      case 'customer_service': return '#10B981';
      case 'equipment': return '#F59E0B';
      default: return '#8B5CF6';
    }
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
          <Text style={styles.headerTitle}>Training</Text>
        </View>

        {/* Progress Summary */}
        <View style={styles.progressCard}>
          <View style={styles.progressCircle}>
            <Text style={styles.progressText}>
              {modules.filter(m => m.completed).length}/{modules.length}
            </Text>
          </View>
          <View style={styles.progressInfo}>
            <Text style={styles.progressTitle}>Modules Completed</Text>
            <Text style={styles.progressSubtitle}>Keep up the great work!</Text>
          </View>
        </View>

        {/* Modules List */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>All Modules</Text>
          {modules.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="school-outline" size={64} color="#64748B" />
              <Text style={styles.emptyText}>No training modules</Text>
              <Text style={styles.emptySubtext}>Check back later for new content</Text>
            </View>
          ) : (
            modules.map((module) => (
              <TouchableOpacity key={module.id} style={styles.moduleCard}>
                <View style={styles.moduleHeader}>
                  <View
                    style={[
                      styles.categoryBadge,
                      { backgroundColor: getCategoryColor(module.category) + '20' },
                    ]}
                  >
                    <Text
                      style={[
                        styles.categoryText,
                        { color: getCategoryColor(module.category) },
                      ]}
                    >
                      {module.category?.replace('_', ' ') || 'General'}
                    </Text>
                  </View>
                  {module.completed && (
                    <Ionicons name="checkmark-circle" size={24} color="#10B981" />
                  )}
                </View>
                <Text style={styles.moduleTitle}>{module.title}</Text>
                {module.description && (
                  <Text style={styles.moduleDescription}>{module.description}</Text>
                )}
                <View style={styles.moduleFooter}>
                  {module.duration && (
                    <View style={styles.durationBadge}>
                      <Ionicons name="time-outline" size={14} color="#64748B" />
                      <Text style={styles.durationText}>{module.duration}</Text>
                    </View>
                  )}
                  {module.progress !== undefined && module.progress < 100 && (
                    <View style={styles.progressBar}>
                      <View
                        style={[
                          styles.progressFill,
                          { width: `${module.progress}%` },
                        ]}
                      />
                    </View>
                  )}
                </View>
              </TouchableOpacity>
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
  progressCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E293B',
    margin: 20,
    marginTop: 10,
    padding: 20,
    borderRadius: 16,
  },
  progressCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#10B98120',
    borderWidth: 3,
    borderColor: '#10B981',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  progressText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#10B981',
  },
  progressInfo: {
    flex: 1,
  },
  progressTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#E2E8F0',
  },
  progressSubtitle: {
    fontSize: 14,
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
    padding: 60,
    backgroundColor: '#1E293B',
    borderRadius: 16,
  },
  emptyText: {
    color: '#E2E8F0',
    fontSize: 18,
    fontWeight: '600',
    marginTop: 16,
  },
  emptySubtext: {
    color: '#64748B',
    fontSize: 14,
    marginTop: 4,
  },
  moduleCard: {
    backgroundColor: '#1E293B',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  moduleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  categoryBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  categoryText: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  moduleTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#E2E8F0',
    marginBottom: 6,
  },
  moduleDescription: {
    fontSize: 14,
    color: '#94A3B8',
    marginBottom: 12,
  },
  moduleFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  durationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  durationText: {
    fontSize: 12,
    color: '#64748B',
  },
  progressBar: {
    flex: 1,
    height: 6,
    backgroundColor: '#334155',
    borderRadius: 3,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#10B981',
    borderRadius: 3,
  },
});
