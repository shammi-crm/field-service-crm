import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { tasksAPI } from '@/src/services/api';
import { useAuthStore } from '@/src/store/authStore';

interface Task {
  id: string;
  batch_id?: string;
  title: string;
  description?: string;
  priority: string;
  status: string;
  due_date?: string;
  assigned_to?: string;
  assigned_to_name?: string;
  assigned_by?: string;
  assigned_by_name?: string;
  assign_type?: string;
  requires_video_watch?: boolean;
  video_watched?: boolean;
  acknowledged_at?: string;
  completed_at?: string;
  created_at: string;
  total_assigned?: number;
}

export default function TasksScreen() {
  const { user } = useAuthStore();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [filter, setFilter] = useState<string>('all');

  const fetchTasks = async () => {
    try {
      const response = await tasksAPI.getAll();
      // v2 returns array directly
      const taskData = Array.isArray(response.data) ? response.data : response.data?.tasks || [];
      setTasks(taskData);
    } catch (error) {
      console.log('Error fetching tasks:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, []);

  const onRefresh = async () => {
    setIsRefreshing(true);
    await fetchTasks();
    setIsRefreshing(false);
  };

  const handleAcknowledge = async (taskId: string) => {
    try {
      await tasksAPI.acknowledge(taskId);
      Alert.alert('Success', 'Task acknowledged');
      fetchTasks();
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.detail || 'Failed to acknowledge');
    }
  };

  const handleComplete = async (taskId: string) => {
    try {
      await tasksAPI.complete(taskId);
      Alert.alert('Success', 'Task completed');
      fetchTasks();
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.detail || 'Failed to complete');
    }
  };

  const filteredTasks = tasks.filter(task => {
    if (filter === 'all') return true;
    if (filter === 'pending') return task.status === 'todo' || task.status === 'pending';
    if (filter === 'completed') return task.status === 'completed' || task.completed_at;
    if (filter === 'acknowledged') return task.acknowledged_at && !task.completed_at;
    return true;
  });

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return '#EF4444';
      case 'medium': return '#F59E0B';
      case 'low': return '#10B981';
      default: return '#64748B';
    }
  };

  const getStatusColor = (task: Task) => {
    if (task.completed_at) return '#10B981';
    if (task.acknowledged_at) return '#3B82F6';
    return '#F59E0B';
  };

  const getStatusLabel = (task: Task) => {
    if (task.completed_at) return 'Completed';
    if (task.acknowledged_at) return 'Acknowledged';
    return task.status === 'todo' ? 'To Do' : task.status;
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return '';
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });
  };

  const isOverdue = (task: Task) => {
    if (!task.due_date || task.completed_at) return false;
    return new Date(task.due_date) < new Date();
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
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#E2E8F0" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>My Tasks</Text>
          <View style={{ width: 32 }} />
        </View>

        {/* Filter Tabs */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterRow}>
          {['all', 'pending', 'acknowledged', 'completed'].map((f) => (
            <TouchableOpacity
              key={f}
              style={[styles.filterChip, filter === f && styles.filterChipActive]}
              onPress={() => setFilter(f)}
            >
              <Text style={[styles.filterChipText, filter === f && styles.filterChipTextActive]}>
                {f.charAt(0).toUpperCase() + f.slice(1)}
                {f === 'all' ? ` (${tasks.length})` : ''}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Tasks List */}
        <View style={styles.section}>
          {filteredTasks.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="checkbox-outline" size={48} color="#64748B" />
              <Text style={styles.emptyText}>No tasks found</Text>
            </View>
          ) : (
            filteredTasks.map((task) => (
              <View key={task.id} style={styles.taskCard}>
                <View style={styles.taskHeader}>
                  <View style={styles.taskHeaderLeft}>
                    <View style={[styles.priorityDot, { backgroundColor: getPriorityColor(task.priority) }]} />
                    <Text style={styles.taskTitle} numberOfLines={2}>{task.title}</Text>
                  </View>
                  {isOverdue(task) && (
                    <View style={styles.overdueBadge}>
                      <Text style={styles.overdueText}>Overdue</Text>
                    </View>
                  )}
                </View>

                {task.description && (
                  <Text style={styles.taskDescription} numberOfLines={2}>{task.description}</Text>
                )}

                <View style={styles.taskMeta}>
                  {task.assigned_by_name && (
                    <View style={styles.metaItem}>
                      <Ionicons name="person-outline" size={14} color="#64748B" />
                      <Text style={styles.metaText}>From: {task.assigned_by_name}</Text>
                    </View>
                  )}
                  {task.due_date && (
                    <View style={styles.metaItem}>
                      <Ionicons name="calendar-outline" size={14} color={isOverdue(task) ? '#EF4444' : '#64748B'} />
                      <Text style={[styles.metaText, isOverdue(task) && { color: '#EF4444' }]}>
                        Due: {formatDate(task.due_date)}
                      </Text>
                    </View>
                  )}
                </View>

                <View style={styles.taskFooter}>
                  <View style={[styles.statusBadge, { backgroundColor: getStatusColor(task) + '20' }]}>
                    <Text style={[styles.statusText, { color: getStatusColor(task) }]}>
                      {getStatusLabel(task)}
                    </Text>
                  </View>

                  <View style={styles.taskActions}>
                    {!task.acknowledged_at && !task.completed_at && (
                      <TouchableOpacity
                        style={styles.actionButton}
                        onPress={() => handleAcknowledge(task.id)}
                      >
                        <Text style={styles.actionButtonText}>Acknowledge</Text>
                      </TouchableOpacity>
                    )}
                    {task.acknowledged_at && !task.completed_at && (
                      <TouchableOpacity
                        style={[styles.actionButton, styles.completeButton]}
                        onPress={() => handleComplete(task.id)}
                      >
                        <Text style={[styles.actionButtonText, { color: '#FFFFFF' }]}>Complete</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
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
    justifyContent: 'space-between',
    padding: 20,
    paddingBottom: 10,
  },
  backButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  filterRow: {
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  filterChip: {
    backgroundColor: '#1E293B',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#334155',
  },
  filterChipActive: {
    backgroundColor: '#3B82F620',
    borderColor: '#3B82F6',
  },
  filterChipText: {
    color: '#94A3B8',
    fontSize: 14,
    fontWeight: '500',
  },
  filterChipTextActive: {
    color: '#3B82F6',
  },
  section: {
    padding: 20,
    paddingTop: 0,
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
  taskCard: {
    backgroundColor: '#1E293B',
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
  },
  taskHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  taskHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    flex: 1,
    gap: 10,
  },
  priorityDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginTop: 5,
  },
  taskTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#E2E8F0',
    flex: 1,
  },
  overdueBadge: {
    backgroundColor: '#EF444420',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    marginLeft: 8,
  },
  overdueText: {
    color: '#EF4444',
    fontSize: 11,
    fontWeight: '600',
  },
  taskDescription: {
    color: '#94A3B8',
    fontSize: 14,
    marginBottom: 12,
    marginLeft: 20,
  },
  taskMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
    marginBottom: 12,
    marginLeft: 20,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    color: '#64748B',
    fontSize: 13,
  },
  taskFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginLeft: 20,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  taskActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    backgroundColor: '#3B82F620',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#3B82F6',
  },
  completeButton: {
    backgroundColor: '#10B981',
    borderColor: '#10B981',
  },
  actionButtonText: {
    color: '#3B82F6',
    fontSize: 13,
    fontWeight: '600',
  },
});
