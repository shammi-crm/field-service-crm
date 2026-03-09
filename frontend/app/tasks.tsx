import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Modal,
  TextInput,
  FlatList,
  Image,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Stack, router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { Video, ResizeMode } from 'expo-av';
import { tasksAPI, usersAPI, mediaAPI } from '@/src/services/api';
import { useAuthStore } from '@/src/store/authStore';

interface Task {
  id: string;
  title: string;
  description?: string;
  status: string;
  priority: string;
  due_date?: string;
  assigned_by?: string;
  assigned_by_name?: string;
  assigned_to: string[];
  assign_to_all: boolean;
  media_urls: string[];
  requires_acknowledgment: boolean;
  requires_signature: boolean;
  acknowledged: boolean;
  acknowledged_at?: string;
  signature_confirmed: boolean;
  completed: boolean;
  completed_at?: string;
  created_at: string;
  acknowledgment_status?: any[];
}

interface Employee {
  id: string;
  username: string;
  full_name: string;
  role: string;
}

export default function TasksScreen() {
  const { user } = useAuthStore();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showTaskDetail, setShowTaskDetail] = useState<Task | null>(null);
  const [selectedTab, setSelectedTab] = useState<'pending' | 'completed'>('pending');

  const isManagerOrAdmin = ['admin', 'supervisor', 'field_supervisor', 'field_manager', 'operations_manager'].includes(user?.role || '');

  const fetchTasks = async () => {
    try {
      const response = await tasksAPI.getAll();
      setTasks(response.data?.tasks || response.data || []);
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
    Alert.alert(
      'Acknowledge Task',
      'By acknowledging, you confirm that you have read and understood this task.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'I Understand & Acknowledge',
          onPress: async () => {
            try {
              await tasksAPI.acknowledge(taskId, { signature_confirmed: true });
              Alert.alert('Success', 'Task acknowledged successfully');
              fetchTasks();
              setShowTaskDetail(null);
            } catch (error: any) {
              Alert.alert('Error', error.response?.data?.detail || 'Failed to acknowledge task');
            }
          },
        },
      ]
    );
  };

  const handleComplete = async (taskId: string) => {
    try {
      await tasksAPI.complete(taskId);
      Alert.alert('Success', 'Task marked as complete');
      fetchTasks();
      setShowTaskDetail(null);
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.detail || 'Failed to complete task');
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return '#EF4444';
      case 'medium': return '#F59E0B';
      case 'low': return '#10B981';
      default: return '#64748B';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return '#10B981';
      case 'in_progress': return '#3B82F6';
      case 'pending': return '#F59E0B';
      default: return '#64748B';
    }
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return '';
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const pendingTasks = tasks.filter(t => !t.completed);
  const completedTasks = tasks.filter(t => t.completed);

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
        <Text style={styles.headerTitle}>Tasks</Text>
        {isManagerOrAdmin && (
          <TouchableOpacity 
            style={styles.addButton}
            onPress={() => setShowCreateModal(true)}
          >
            <Ionicons name="add-circle" size={28} color="#10B981" />
          </TouchableOpacity>
        )}
      </View>

      {/* Tabs */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tab, selectedTab === 'pending' && styles.tabActive]}
          onPress={() => setSelectedTab('pending')}
        >
          <Text style={[styles.tabText, selectedTab === 'pending' && styles.tabTextActive]}>
            Pending ({pendingTasks.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, selectedTab === 'completed' && styles.tabActive]}
          onPress={() => setSelectedTab('completed')}
        >
          <Text style={[styles.tabText, selectedTab === 'completed' && styles.tabTextActive]}>
            Completed ({completedTasks.length})
          </Text>
        </TouchableOpacity>
      </View>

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
        <View style={styles.section}>
          {(selectedTab === 'pending' ? pendingTasks : completedTasks).length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons 
                name={selectedTab === 'pending' ? "checkmark-done-circle-outline" : "archive-outline"} 
                size={64} 
                color="#64748B" 
              />
              <Text style={styles.emptyText}>
                {selectedTab === 'pending' ? 'No pending tasks' : 'No completed tasks'}
              </Text>
              <Text style={styles.emptySubtext}>
                {selectedTab === 'pending' ? "You're all caught up!" : 'Complete some tasks to see them here'}
              </Text>
            </View>
          ) : (
            (selectedTab === 'pending' ? pendingTasks : completedTasks).map((task) => (
              <TouchableOpacity 
                key={task.id} 
                style={styles.taskCard}
                onPress={() => setShowTaskDetail(task)}
              >
                <View style={styles.taskHeader}>
                  <View style={[
                    styles.priorityBadge,
                    { backgroundColor: getPriorityColor(task.priority) + '20' }
                  ]}>
                    <Text style={[
                      styles.priorityText,
                      { color: getPriorityColor(task.priority) }
                    ]}>
                      {task.priority}
                    </Text>
                  </View>
                  {!task.acknowledged && !task.completed && (
                    <View style={styles.newBadge}>
                      <Text style={styles.newBadgeText}>NEW</Text>
                    </View>
                  )}
                  {task.media_urls?.length > 0 && (
                    <View style={styles.mediaBadge}>
                      <Ionicons name="attach" size={14} color="#64748B" />
                      <Text style={styles.mediaBadgeText}>{task.media_urls.length}</Text>
                    </View>
                  )}
                </View>

                <Text style={styles.taskTitle}>{task.title}</Text>
                {task.description && (
                  <Text style={styles.taskDescription} numberOfLines={2}>
                    {task.description}
                  </Text>
                )}

                <View style={styles.taskMeta}>
                  {task.due_date && (
                    <View style={styles.metaItem}>
                      <Ionicons name="calendar-outline" size={14} color="#64748B" />
                      <Text style={styles.metaText}>Due: {formatDate(task.due_date)}</Text>
                    </View>
                  )}
                  {task.assigned_by_name && (
                    <View style={styles.metaItem}>
                      <Ionicons name="person-outline" size={14} color="#64748B" />
                      <Text style={styles.metaText}>By: {task.assigned_by_name}</Text>
                    </View>
                  )}
                </View>

                {/* Status indicators */}
                <View style={styles.statusRow}>
                  {task.acknowledged && (
                    <View style={styles.statusIndicator}>
                      <Ionicons name="checkmark-circle" size={16} color="#10B981" />
                      <Text style={styles.statusIndicatorText}>Acknowledged</Text>
                    </View>
                  )}
                  {task.completed && (
                    <View style={styles.statusIndicator}>
                      <Ionicons name="checkmark-done-circle" size={16} color="#3B82F6" />
                      <Text style={styles.statusIndicatorText}>Completed</Text>
                    </View>
                  )}
                </View>
              </TouchableOpacity>
            ))
          )}
        </View>
      </ScrollView>

      {/* Create Task Modal */}
      <CreateTaskModal
        visible={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSuccess={() => {
          setShowCreateModal(false);
          fetchTasks();
        }}
      />

      {/* Task Detail Modal */}
      <TaskDetailModal
        task={showTaskDetail}
        onClose={() => setShowTaskDetail(null)}
        onAcknowledge={handleAcknowledge}
        onComplete={handleComplete}
        isManagerOrAdmin={isManagerOrAdmin}
      />
    </SafeAreaView>
  );
}

// ==================== CREATE TASK MODAL ====================

function CreateTaskModal({ 
  visible, 
  onClose, 
  onSuccess 
}: { 
  visible: boolean; 
  onClose: () => void; 
  onSuccess: () => void;
}) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [dueDate, setDueDate] = useState('');
  const [assignToAll, setAssignToAll] = useState(true);
  const [selectedEmployees, setSelectedEmployees] = useState<string[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [mediaUrls, setMediaUrls] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showEmployeeSelector, setShowEmployeeSelector] = useState(false);

  useEffect(() => {
    if (visible) {
      loadEmployees();
    }
  }, [visible]);

  const loadEmployees = async () => {
    try {
      const response = await usersAPI.getAllForSelection();
      setEmployees(response.data || []);
    } catch (error) {
      console.log('Error loading employees:', error);
    }
  };

  const pickMedia = async (type: 'image' | 'video') => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Permission required', 'Please grant media library access');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: type === 'image' 
          ? ImagePicker.MediaTypeOptions.Images 
          : ImagePicker.MediaTypeOptions.Videos,
        allowsEditing: true,
        quality: 0.8,
        base64: true,
      });

      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];
        // Upload media
        try {
          const response = await mediaAPI.upload({
            filename: asset.fileName || `${type}_${Date.now()}`,
            content_type: type === 'image' ? 'image/jpeg' : 'video/mp4',
            data: asset.base64 || '',
          });
          setMediaUrls([...mediaUrls, response.data.url]);
        } catch (error) {
          Alert.alert('Error', 'Failed to upload media');
        }
      }
    } catch (error) {
      console.log('Error picking media:', error);
    }
  };

  const recordVideo = async () => {
    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Permission required', 'Please grant camera access');
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Videos,
        allowsEditing: true,
        quality: 0.8,
        base64: true,
        videoMaxDuration: 60,
      });

      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];
        try {
          const response = await mediaAPI.upload({
            filename: `video_${Date.now()}.mp4`,
            content_type: 'video/mp4',
            data: asset.base64 || '',
          });
          setMediaUrls([...mediaUrls, response.data.url]);
        } catch (error) {
          Alert.alert('Error', 'Failed to upload video');
        }
      }
    } catch (error) {
      console.log('Error recording video:', error);
    }
  };

  const handleCreate = async () => {
    if (!title.trim()) {
      Alert.alert('Error', 'Please enter a task title');
      return;
    }

    setIsLoading(true);
    try {
      await tasksAPI.create({
        title,
        description,
        priority,
        due_date: dueDate || undefined,
        assigned_to: assignToAll ? [] : selectedEmployees,
        assign_to_all: assignToAll,
        media_urls: mediaUrls,
        requires_acknowledgment: true,
        requires_signature: true,
      });
      
      Alert.alert('Success', 'Task created successfully');
      resetForm();
      onSuccess();
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.detail || 'Failed to create task');
    } finally {
      setIsLoading(false);
    }
  };

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setPriority('medium');
    setDueDate('');
    setAssignToAll(true);
    setSelectedEmployees([]);
    setMediaUrls([]);
  };

  const removeMedia = (index: number) => {
    setMediaUrls(mediaUrls.filter((_, i) => i !== index));
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <SafeAreaView style={modalStyles.container}>
        <View style={modalStyles.header}>
          <TouchableOpacity onPress={onClose}>
            <Ionicons name="close" size={24} color="#E2E8F0" />
          </TouchableOpacity>
          <Text style={modalStyles.headerTitle}>Create Task</Text>
          <TouchableOpacity onPress={handleCreate} disabled={isLoading}>
            {isLoading ? (
              <ActivityIndicator size="small" color="#10B981" />
            ) : (
              <Text style={modalStyles.saveButton}>Create</Text>
            )}
          </TouchableOpacity>
        </View>

        <ScrollView style={modalStyles.content}>
          {/* Title */}
          <Text style={modalStyles.label}>Title *</Text>
          <TextInput
            style={modalStyles.input}
            value={title}
            onChangeText={setTitle}
            placeholder="Enter task title"
            placeholderTextColor="#64748B"
          />

          {/* Description */}
          <Text style={modalStyles.label}>Description</Text>
          <TextInput
            style={[modalStyles.input, modalStyles.textArea]}
            value={description}
            onChangeText={setDescription}
            placeholder="Enter task description"
            placeholderTextColor="#64748B"
            multiline
            numberOfLines={4}
          />

          {/* Priority */}
          <Text style={modalStyles.label}>Priority</Text>
          <View style={modalStyles.priorityRow}>
            {(['low', 'medium', 'high'] as const).map((p) => (
              <TouchableOpacity
                key={p}
                style={[
                  modalStyles.priorityButton,
                  priority === p && { backgroundColor: getPriorityColor(p) + '30' }
                ]}
                onPress={() => setPriority(p)}
              >
                <Text style={[
                  modalStyles.priorityButtonText,
                  priority === p && { color: getPriorityColor(p) }
                ]}>
                  {p.charAt(0).toUpperCase() + p.slice(1)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Due Date */}
          <Text style={modalStyles.label}>Due Date (Optional)</Text>
          <TextInput
            style={modalStyles.input}
            value={dueDate}
            onChangeText={setDueDate}
            placeholder="YYYY-MM-DD"
            placeholderTextColor="#64748B"
          />

          {/* Assign To */}
          <Text style={modalStyles.label}>Assign To</Text>
          <TouchableOpacity
            style={[modalStyles.assignButton, assignToAll && modalStyles.assignButtonActive]}
            onPress={() => setAssignToAll(true)}
          >
            <Ionicons 
              name={assignToAll ? "checkbox" : "square-outline"} 
              size={20} 
              color={assignToAll ? "#10B981" : "#64748B"} 
            />
            <Text style={[modalStyles.assignButtonText, assignToAll && { color: "#10B981" }]}>
              All Employees
            </Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[modalStyles.assignButton, !assignToAll && modalStyles.assignButtonActive]}
            onPress={() => {
              setAssignToAll(false);
              setShowEmployeeSelector(true);
            }}
          >
            <Ionicons 
              name={!assignToAll ? "checkbox" : "square-outline"} 
              size={20} 
              color={!assignToAll ? "#10B981" : "#64748B"} 
            />
            <Text style={[modalStyles.assignButtonText, !assignToAll && { color: "#10B981" }]}>
              Select Specific Employees ({selectedEmployees.length} selected)
            </Text>
          </TouchableOpacity>

          {/* Media */}
          <Text style={modalStyles.label}>Attachments (Images/Videos)</Text>
          <View style={modalStyles.mediaButtons}>
            <TouchableOpacity style={modalStyles.mediaButton} onPress={() => pickMedia('image')}>
              <Ionicons name="image" size={24} color="#3B82F6" />
              <Text style={modalStyles.mediaButtonText}>Add Image</Text>
            </TouchableOpacity>
            <TouchableOpacity style={modalStyles.mediaButton} onPress={() => pickMedia('video')}>
              <Ionicons name="videocam" size={24} color="#8B5CF6" />
              <Text style={modalStyles.mediaButtonText}>Add Video</Text>
            </TouchableOpacity>
            <TouchableOpacity style={modalStyles.mediaButton} onPress={recordVideo}>
              <Ionicons name="camera" size={24} color="#10B981" />
              <Text style={modalStyles.mediaButtonText}>Record</Text>
            </TouchableOpacity>
          </View>

          {mediaUrls.length > 0 && (
            <View style={modalStyles.mediaPreview}>
              {mediaUrls.map((url, index) => (
                <View key={index} style={modalStyles.mediaItem}>
                  <Ionicons name="attach" size={20} color="#64748B" />
                  <Text style={modalStyles.mediaItemText}>Media {index + 1}</Text>
                  <TouchableOpacity onPress={() => removeMedia(index)}>
                    <Ionicons name="close-circle" size={20} color="#EF4444" />
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          )}
        </ScrollView>

        {/* Employee Selector Modal */}
        <Modal visible={showEmployeeSelector} animationType="slide">
          <SafeAreaView style={modalStyles.container}>
            <View style={modalStyles.header}>
              <TouchableOpacity onPress={() => setShowEmployeeSelector(false)}>
                <Ionicons name="close" size={24} color="#E2E8F0" />
              </TouchableOpacity>
              <Text style={modalStyles.headerTitle}>Select Employees</Text>
              <TouchableOpacity onPress={() => setShowEmployeeSelector(false)}>
                <Text style={modalStyles.saveButton}>Done</Text>
              </TouchableOpacity>
            </View>
            <FlatList
              data={employees}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={modalStyles.employeeItem}
                  onPress={() => {
                    if (selectedEmployees.includes(item.id)) {
                      setSelectedEmployees(selectedEmployees.filter(id => id !== item.id));
                    } else {
                      setSelectedEmployees([...selectedEmployees, item.id]);
                    }
                  }}
                >
                  <Ionicons
                    name={selectedEmployees.includes(item.id) ? "checkbox" : "square-outline"}
                    size={24}
                    color={selectedEmployees.includes(item.id) ? "#10B981" : "#64748B"}
                  />
                  <View style={modalStyles.employeeInfo}>
                    <Text style={modalStyles.employeeName}>{item.full_name}</Text>
                    <Text style={modalStyles.employeeRole}>{item.role}</Text>
                  </View>
                </TouchableOpacity>
              )}
            />
          </SafeAreaView>
        </Modal>
      </SafeAreaView>
    </Modal>
  );
}

// ==================== TASK DETAIL MODAL ====================

function TaskDetailModal({
  task,
  onClose,
  onAcknowledge,
  onComplete,
  isManagerOrAdmin,
}: {
  task: Task | null;
  onClose: () => void;
  onAcknowledge: (id: string) => void;
  onComplete: (id: string) => void;
  isManagerOrAdmin: boolean;
}) {
  const [taskStatus, setTaskStatus] = useState<any>(null);
  const [loadingStatus, setLoadingStatus] = useState(false);

  useEffect(() => {
    if (task && isManagerOrAdmin) {
      loadTaskStatus();
    }
  }, [task]);

  const loadTaskStatus = async () => {
    if (!task) return;
    setLoadingStatus(true);
    try {
      const response = await tasksAPI.getStatus(task.id);
      setTaskStatus(response.data);
    } catch (error) {
      console.log('Error loading task status:', error);
    } finally {
      setLoadingStatus(false);
    }
  };

  if (!task) return null;

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return '#EF4444';
      case 'medium': return '#F59E0B';
      case 'low': return '#10B981';
      default: return '#64748B';
    }
  };

  return (
    <Modal visible={!!task} animationType="slide" presentationStyle="pageSheet">
      <SafeAreaView style={modalStyles.container}>
        <View style={modalStyles.header}>
          <TouchableOpacity onPress={onClose}>
            <Ionicons name="close" size={24} color="#E2E8F0" />
          </TouchableOpacity>
          <Text style={modalStyles.headerTitle}>Task Details</Text>
          <View style={{ width: 24 }} />
        </View>

        <ScrollView style={modalStyles.content}>
          {/* Priority Badge */}
          <View style={[
            modalStyles.priorityBadge,
            { backgroundColor: getPriorityColor(task.priority) + '20' }
          ]}>
            <Text style={[modalStyles.priorityBadgeText, { color: getPriorityColor(task.priority) }]}>
              {task.priority.toUpperCase()} PRIORITY
            </Text>
          </View>

          {/* Title */}
          <Text style={modalStyles.taskTitle}>{task.title}</Text>

          {/* Description */}
          {task.description && (
            <Text style={modalStyles.taskDescription}>{task.description}</Text>
          )}

          {/* Meta Info */}
          <View style={modalStyles.metaSection}>
            {task.assigned_by_name && (
              <View style={modalStyles.metaRow}>
                <Ionicons name="person-outline" size={18} color="#64748B" />
                <Text style={modalStyles.metaLabel}>Assigned by:</Text>
                <Text style={modalStyles.metaValue}>{task.assigned_by_name}</Text>
              </View>
            )}
            {task.due_date && (
              <View style={modalStyles.metaRow}>
                <Ionicons name="calendar-outline" size={18} color="#64748B" />
                <Text style={modalStyles.metaLabel}>Due date:</Text>
                <Text style={modalStyles.metaValue}>
                  {new Date(task.due_date).toLocaleDateString()}
                </Text>
              </View>
            )}
            <View style={modalStyles.metaRow}>
              <Ionicons name="time-outline" size={18} color="#64748B" />
              <Text style={modalStyles.metaLabel}>Created:</Text>
              <Text style={modalStyles.metaValue}>
                {new Date(task.created_at).toLocaleDateString()}
              </Text>
            </View>
          </View>

          {/* Media Attachments */}
          {task.media_urls && task.media_urls.length > 0 && (
            <View style={modalStyles.mediaSection}>
              <Text style={modalStyles.sectionTitle}>Attachments</Text>
              {task.media_urls.map((url, index) => (
                <TouchableOpacity 
                  key={index} 
                  style={modalStyles.attachmentItem}
                  onPress={() => {
                    // Open media viewer
                  }}
                >
                  <Ionicons name="attach" size={20} color="#3B82F6" />
                  <Text style={modalStyles.attachmentText}>Attachment {index + 1}</Text>
                  <Ionicons name="chevron-forward" size={20} color="#64748B" />
                </TouchableOpacity>
              ))}
            </View>
          )}

          {/* Status for Managers */}
          {isManagerOrAdmin && taskStatus && (
            <View style={modalStyles.statusSection}>
              <Text style={modalStyles.sectionTitle}>Acknowledgment Status</Text>
              
              {/* Summary */}
              <View style={modalStyles.statusSummary}>
                <View style={modalStyles.statusSummaryItem}>
                  <Text style={modalStyles.statusNumber}>{taskStatus.summary?.total_assigned || 0}</Text>
                  <Text style={modalStyles.statusLabel}>Total</Text>
                </View>
                <View style={modalStyles.statusSummaryItem}>
                  <Text style={[modalStyles.statusNumber, { color: '#10B981' }]}>
                    {taskStatus.summary?.acknowledged || 0}
                  </Text>
                  <Text style={modalStyles.statusLabel}>Acknowledged</Text>
                </View>
                <View style={modalStyles.statusSummaryItem}>
                  <Text style={[modalStyles.statusNumber, { color: '#3B82F6' }]}>
                    {taskStatus.summary?.completed || 0}
                  </Text>
                  <Text style={modalStyles.statusLabel}>Completed</Text>
                </View>
                <View style={modalStyles.statusSummaryItem}>
                  <Text style={[modalStyles.statusNumber, { color: '#F59E0B' }]}>
                    {taskStatus.summary?.pending || 0}
                  </Text>
                  <Text style={modalStyles.statusLabel}>Pending</Text>
                </View>
              </View>

              {/* Details */}
              {taskStatus.details?.map((detail: any, index: number) => (
                <View key={index} style={modalStyles.statusDetailItem}>
                  <Text style={modalStyles.statusDetailName}>{detail.user_name}</Text>
                  <View style={[
                    modalStyles.statusDetailBadge,
                    { backgroundColor: detail.completed ? '#10B98120' : (detail.acknowledged ? '#3B82F620' : '#F59E0B20') }
                  ]}>
                    <Text style={[
                      modalStyles.statusDetailBadgeText,
                      { color: detail.completed ? '#10B981' : (detail.acknowledged ? '#3B82F6' : '#F59E0B') }
                    ]}>
                      {detail.completed ? 'Completed' : (detail.acknowledged ? 'Acknowledged' : 'Pending')}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          )}

          {/* Action Buttons for Employees */}
          {!isManagerOrAdmin && (
            <View style={modalStyles.actionSection}>
              {!task.acknowledged && (
                <TouchableOpacity
                  style={modalStyles.acknowledgeButton}
                  onPress={() => onAcknowledge(task.id)}
                >
                  <Ionicons name="checkmark-circle" size={24} color="#FFFFFF" />
                  <Text style={modalStyles.acknowledgeButtonText}>
                    Acknowledge & Sign
                  </Text>
                </TouchableOpacity>
              )}
              
              {task.acknowledged && !task.completed && (
                <TouchableOpacity
                  style={modalStyles.completeButton}
                  onPress={() => onComplete(task.id)}
                >
                  <Ionicons name="checkmark-done-circle" size={24} color="#FFFFFF" />
                  <Text style={modalStyles.completeButtonText}>
                    Mark as Complete
                  </Text>
                </TouchableOpacity>
              )}

              {task.completed && (
                <View style={modalStyles.completedBanner}>
                  <Ionicons name="checkmark-done-circle" size={24} color="#10B981" />
                  <Text style={modalStyles.completedBannerText}>Task Completed</Text>
                </View>
              )}
            </View>
          )}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

// Helper function for priority color
const getPriorityColor = (priority: string) => {
  switch (priority) {
    case 'high': return '#EF4444';
    case 'medium': return '#F59E0B';
    case 'low': return '#10B981';
    default: return '#64748B';
  }
};

// ==================== STYLES ====================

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
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  addButton: {
    padding: 4,
  },
  tabContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    marginBottom: 10,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabActive: {
    borderBottomColor: '#10B981',
  },
  tabText: {
    color: '#64748B',
    fontSize: 14,
    fontWeight: '600',
  },
  tabTextActive: {
    color: '#10B981',
  },
  section: {
    padding: 20,
    paddingTop: 10,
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
  taskCard: {
    backgroundColor: '#1E293B',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  taskHeader: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  priorityBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  priorityText: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  newBadge: {
    backgroundColor: '#EF444420',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  newBadgeText: {
    color: '#EF4444',
    fontSize: 10,
    fontWeight: '700',
  },
  mediaBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#334155',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  mediaBadgeText: {
    color: '#64748B',
    fontSize: 12,
  },
  taskTitle: {
    color: '#E2E8F0',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 6,
  },
  taskDescription: {
    color: '#94A3B8',
    fontSize: 14,
    marginBottom: 12,
  },
  taskMeta: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 12,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    color: '#64748B',
    fontSize: 12,
  },
  statusRow: {
    flexDirection: 'row',
    gap: 12,
  },
  statusIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statusIndicatorText: {
    color: '#94A3B8',
    fontSize: 12,
  },
});

const modalStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F172A',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#1E293B',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  saveButton: {
    color: '#10B981',
    fontSize: 16,
    fontWeight: '600',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  label: {
    color: '#94A3B8',
    fontSize: 14,
    marginBottom: 8,
    marginTop: 16,
  },
  input: {
    backgroundColor: '#1E293B',
    borderRadius: 12,
    padding: 16,
    color: '#E2E8F0',
    fontSize: 16,
  },
  textArea: {
    minHeight: 100,
    textAlignVertical: 'top',
  },
  priorityRow: {
    flexDirection: 'row',
    gap: 12,
  },
  priorityButton: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    backgroundColor: '#1E293B',
    borderRadius: 12,
  },
  priorityButtonText: {
    color: '#94A3B8',
    fontWeight: '600',
  },
  assignButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E293B',
    padding: 16,
    borderRadius: 12,
    marginTop: 8,
    gap: 12,
  },
  assignButtonActive: {
    backgroundColor: '#10B98110',
  },
  assignButtonText: {
    color: '#94A3B8',
    fontSize: 15,
  },
  mediaButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  mediaButton: {
    flex: 1,
    backgroundColor: '#1E293B',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    gap: 8,
  },
  mediaButtonText: {
    color: '#94A3B8',
    fontSize: 12,
  },
  mediaPreview: {
    marginTop: 16,
    gap: 8,
  },
  mediaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E293B',
    padding: 12,
    borderRadius: 8,
    gap: 8,
  },
  mediaItemText: {
    flex: 1,
    color: '#94A3B8',
  },
  employeeItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#1E293B',
    gap: 12,
  },
  employeeInfo: {
    flex: 1,
  },
  employeeName: {
    color: '#E2E8F0',
    fontSize: 16,
    fontWeight: '500',
  },
  employeeRole: {
    color: '#64748B',
    fontSize: 13,
    marginTop: 2,
    textTransform: 'capitalize',
  },
  priorityBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    marginBottom: 16,
  },
  priorityBadgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  taskTitle: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 12,
  },
  taskDescription: {
    color: '#94A3B8',
    fontSize: 16,
    lineHeight: 24,
    marginBottom: 20,
  },
  metaSection: {
    backgroundColor: '#1E293B',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  metaLabel: {
    color: '#64748B',
    fontSize: 14,
  },
  metaValue: {
    color: '#E2E8F0',
    fontSize: 14,
    fontWeight: '500',
  },
  mediaSection: {
    marginBottom: 20,
  },
  sectionTitle: {
    color: '#E2E8F0',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  attachmentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E293B',
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
    gap: 12,
  },
  attachmentText: {
    flex: 1,
    color: '#94A3B8',
    fontSize: 15,
  },
  statusSection: {
    marginBottom: 20,
  },
  statusSummary: {
    flexDirection: 'row',
    backgroundColor: '#1E293B',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  statusSummaryItem: {
    flex: 1,
    alignItems: 'center',
  },
  statusNumber: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '700',
  },
  statusLabel: {
    color: '#64748B',
    fontSize: 12,
    marginTop: 4,
  },
  statusDetailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#1E293B',
    padding: 14,
    borderRadius: 10,
    marginBottom: 8,
  },
  statusDetailName: {
    color: '#E2E8F0',
    fontSize: 15,
  },
  statusDetailBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusDetailBadgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  actionSection: {
    marginTop: 20,
    marginBottom: 40,
  },
  acknowledgeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#3B82F6',
    padding: 18,
    borderRadius: 14,
    gap: 10,
  },
  acknowledgeButtonText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '600',
  },
  completeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#10B981',
    padding: 18,
    borderRadius: 14,
    gap: 10,
  },
  completeButtonText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '600',
  },
  completedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#10B98120',
    padding: 18,
    borderRadius: 14,
    gap: 10,
  },
  completedBannerText: {
    color: '#10B981',
    fontSize: 17,
    fontWeight: '600',
  },
});
