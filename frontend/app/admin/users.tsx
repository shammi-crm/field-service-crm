import React, { useState, useEffect } from 'react';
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
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Stack, router } from 'expo-router';
import api from '@/src/services/api';

interface User {
  id: string;
  username: string;
  email: string;
  full_name: string;
  role: string;
  phone?: string;
  status?: string;
  created_at?: string;
}

export default function UserManagementScreen() {
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);

  const fetchUsers = async () => {
    try {
      const response = await api.get('/users');
      setUsers(response.data?.users || response.data || []);
    } catch (error) {
      console.log('Error fetching users:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const onRefresh = async () => {
    setIsRefreshing(true);
    await fetchUsers();
    setIsRefreshing(false);
  };

  const getRoleColor = (role: string) => {
    switch (role) {
      case 'admin': return '#EF4444';
      case 'supervisor':
      case 'field_supervisor':
      case 'field_manager': return '#F59E0B';
      case 'operations_manager': return '#8B5CF6';
      default: return '#10B981';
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
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#E2E8F0" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>User Management</Text>
        <TouchableOpacity style={styles.addButton} onPress={() => setShowAddModal(true)}>
          <Ionicons name="add-circle" size={28} color="#10B981" />
        </TouchableOpacity>
      </View>

      {/* Stats */}
      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{users.length}</Text>
          <Text style={styles.statLabel}>Total Users</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>
            {users.filter(u => u.role === 'admin').length}
          </Text>
          <Text style={styles.statLabel}>Admins</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>
            {users.filter(u => ['employee', 'field_worker'].includes(u.role)).length}
          </Text>
          <Text style={styles.statLabel}>Employees</Text>
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} tintColor="#10B981" />
        }
      >
        {users.map((user) => (
          <TouchableOpacity
            key={user.id}
            style={styles.userCard}
            onPress={() => setSelectedUser(user)}
          >
            <View style={styles.userAvatar}>
              <Text style={styles.avatarText}>
                {user.full_name?.charAt(0) || user.username?.charAt(0) || 'U'}
              </Text>
            </View>
            <View style={styles.userInfo}>
              <Text style={styles.userName}>{user.full_name || user.username}</Text>
              <Text style={styles.userEmail}>{user.email}</Text>
            </View>
            <View style={[styles.roleBadge, { backgroundColor: getRoleColor(user.role) + '20' }]}>
              <Text style={[styles.roleText, { color: getRoleColor(user.role) }]}>
                {user.role?.replace('_', ' ')}
              </Text>
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Add User Modal */}
      <AddUserModal
        visible={showAddModal}
        onClose={() => setShowAddModal(false)}
        onSuccess={() => {
          setShowAddModal(false);
          fetchUsers();
        }}
      />

      {/* User Detail Modal */}
      <UserDetailModal
        user={selectedUser}
        onClose={() => setSelectedUser(null)}
        onUpdate={() => {
          setSelectedUser(null);
          fetchUsers();
        }}
      />
    </SafeAreaView>
  );
}

function AddUserModal({ visible, onClose, onSuccess }: any) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('employee');
  const [isLoading, setIsLoading] = useState(false);

  const roles = ['employee', 'field_worker', 'supervisor', 'field_manager', 'operations_manager', 'admin'];

  const handleCreate = async () => {
    if (!fullName || !email || !username || !password) {
      Alert.alert('Error', 'Please fill all required fields');
      return;
    }
    setIsLoading(true);
    try {
      await api.post('/auth/register', {
        full_name: fullName,
        email,
        username,
        password,
        role,
      });
      Alert.alert('Success', 'User created successfully');
      resetForm();
      onSuccess();
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.detail || 'Failed to create user');
    } finally {
      setIsLoading(false);
    }
  };

  const resetForm = () => {
    setFullName('');
    setEmail('');
    setUsername('');
    setPassword('');
    setRole('employee');
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <SafeAreaView style={modalStyles.container}>
        <View style={modalStyles.header}>
          <TouchableOpacity onPress={onClose}>
            <Ionicons name="close" size={24} color="#E2E8F0" />
          </TouchableOpacity>
          <Text style={modalStyles.headerTitle}>Add New User</Text>
          <TouchableOpacity onPress={handleCreate} disabled={isLoading}>
            {isLoading ? (
              <ActivityIndicator size="small" color="#10B981" />
            ) : (
              <Text style={modalStyles.saveButton}>Create</Text>
            )}
          </TouchableOpacity>
        </View>
        <ScrollView style={modalStyles.content}>
          <Text style={modalStyles.label}>Full Name *</Text>
          <TextInput
            style={modalStyles.input}
            value={fullName}
            onChangeText={setFullName}
            placeholder="Enter full name"
            placeholderTextColor="#64748B"
          />
          
          <Text style={modalStyles.label}>Email *</Text>
          <TextInput
            style={modalStyles.input}
            value={email}
            onChangeText={setEmail}
            placeholder="Enter email"
            placeholderTextColor="#64748B"
            keyboardType="email-address"
            autoCapitalize="none"
          />
          
          <Text style={modalStyles.label}>Username *</Text>
          <TextInput
            style={modalStyles.input}
            value={username}
            onChangeText={setUsername}
            placeholder="Enter username"
            placeholderTextColor="#64748B"
            autoCapitalize="none"
          />
          
          <Text style={modalStyles.label}>Password *</Text>
          <TextInput
            style={modalStyles.input}
            value={password}
            onChangeText={setPassword}
            placeholder="Enter password"
            placeholderTextColor="#64748B"
            secureTextEntry
          />
          
          <Text style={modalStyles.label}>Role</Text>
          <View style={modalStyles.roleContainer}>
            {roles.map((r) => (
              <TouchableOpacity
                key={r}
                style={[
                  modalStyles.roleButton,
                  role === r && modalStyles.roleButtonActive
                ]}
                onPress={() => setRole(r)}
              >
                <Text style={[
                  modalStyles.roleButtonText,
                  role === r && modalStyles.roleButtonTextActive
                ]}>
                  {r.replace('_', ' ')}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

function UserDetailModal({ user, onClose, onUpdate }: any) {
  if (!user) return null;

  const handleDelete = () => {
    Alert.alert(
      'Delete User',
      `Are you sure you want to delete ${user.full_name}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await api.delete(`/users/${user.id}`);
              Alert.alert('Success', 'User deleted');
              onUpdate();
            } catch (error) {
              Alert.alert('Error', 'Failed to delete user');
            }
          },
        },
      ]
    );
  };

  return (
    <Modal visible={!!user} animationType="slide" presentationStyle="pageSheet">
      <SafeAreaView style={modalStyles.container}>
        <View style={modalStyles.header}>
          <TouchableOpacity onPress={onClose}>
            <Ionicons name="close" size={24} color="#E2E8F0" />
          </TouchableOpacity>
          <Text style={modalStyles.headerTitle}>User Details</Text>
          <View style={{ width: 24 }} />
        </View>
        <ScrollView style={modalStyles.content}>
          <View style={modalStyles.userHeader}>
            <View style={modalStyles.largeAvatar}>
              <Text style={modalStyles.largeAvatarText}>
                {user.full_name?.charAt(0) || 'U'}
              </Text>
            </View>
            <Text style={modalStyles.userName}>{user.full_name}</Text>
            <Text style={modalStyles.userRole}>{user.role?.replace('_', ' ').toUpperCase()}</Text>
          </View>
          
          <View style={modalStyles.infoSection}>
            <View style={modalStyles.infoRow}>
              <Ionicons name="mail-outline" size={20} color="#64748B" />
              <Text style={modalStyles.infoLabel}>Email</Text>
              <Text style={modalStyles.infoValue}>{user.email}</Text>
            </View>
            <View style={modalStyles.infoRow}>
              <Ionicons name="person-outline" size={20} color="#64748B" />
              <Text style={modalStyles.infoLabel}>Username</Text>
              <Text style={modalStyles.infoValue}>{user.username}</Text>
            </View>
            {user.phone && (
              <View style={modalStyles.infoRow}>
                <Ionicons name="call-outline" size={20} color="#64748B" />
                <Text style={modalStyles.infoLabel}>Phone</Text>
                <Text style={modalStyles.infoValue}>{user.phone}</Text>
              </View>
            )}
          </View>
          
          <TouchableOpacity style={modalStyles.deleteButton} onPress={handleDelete}>
            <Ionicons name="trash-outline" size={20} color="#EF4444" />
            <Text style={modalStyles.deleteButtonText}>Delete User</Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    </Modal>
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
  addButton: { padding: 4 },
  statsRow: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 10,
    marginBottom: 16,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#1E293B',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  statNumber: { fontSize: 24, fontWeight: 'bold', color: '#FFFFFF' },
  statLabel: { fontSize: 12, color: '#64748B', marginTop: 4 },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E293B',
    marginHorizontal: 20,
    marginBottom: 10,
    padding: 16,
    borderRadius: 12,
  },
  userAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#3B82F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: { fontSize: 20, fontWeight: 'bold', color: '#FFFFFF' },
  userInfo: { flex: 1, marginLeft: 14 },
  userName: { fontSize: 16, fontWeight: '600', color: '#E2E8F0' },
  userEmail: { fontSize: 13, color: '#64748B', marginTop: 2 },
  roleBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  roleText: { fontSize: 11, fontWeight: '600', textTransform: 'capitalize' },
});

const modalStyles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F172A' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#1E293B',
  },
  headerTitle: { fontSize: 18, fontWeight: '600', color: '#FFFFFF' },
  saveButton: { color: '#10B981', fontSize: 16, fontWeight: '600' },
  content: { flex: 1, padding: 20 },
  label: { color: '#94A3B8', fontSize: 14, marginBottom: 8, marginTop: 16 },
  input: {
    backgroundColor: '#1E293B',
    borderRadius: 12,
    padding: 16,
    color: '#E2E8F0',
    fontSize: 16,
  },
  roleContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  roleButton: {
    backgroundColor: '#1E293B',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 20,
  },
  roleButtonActive: { backgroundColor: '#10B98130' },
  roleButtonText: { color: '#94A3B8', fontSize: 13, textTransform: 'capitalize' },
  roleButtonTextActive: { color: '#10B981' },
  userHeader: { alignItems: 'center', marginBottom: 30 },
  largeAvatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#3B82F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  largeAvatarText: { fontSize: 32, fontWeight: 'bold', color: '#FFFFFF' },
  userName: { fontSize: 22, fontWeight: 'bold', color: '#FFFFFF', marginTop: 16 },
  userRole: { fontSize: 14, color: '#10B981', marginTop: 4, fontWeight: '600' },
  infoSection: { backgroundColor: '#1E293B', borderRadius: 12, padding: 16 },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#334155',
  },
  infoLabel: { color: '#64748B', fontSize: 14, width: 80 },
  infoValue: { color: '#E2E8F0', fontSize: 14, flex: 1 },
  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EF444420',
    padding: 16,
    borderRadius: 12,
    marginTop: 30,
    gap: 8,
  },
  deleteButtonText: { color: '#EF4444', fontSize: 16, fontWeight: '600' },
});
