import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
  TextInput,
  Alert,
  ActivityIndicator,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { dailyRevenueAPI, trucksAPI, usersAPI } from '@/src/services/api';

interface Job {
  amount: number;
  tip_amount?: number;
  tip?: number;
  job_description?: string;
  description?: string;
}

interface ExpensesObj {
  disposal?: number;
  fuel?: number;
  miscellaneous?: number;
  misc_description?: string;
}

interface RevenueEntry {
  id: string;
  date: string;
  truck_id?: string;
  truck_name?: string;
  jobs: Job[];
  expenses: ExpensesObj | number;
  cash_jobs?: number;
  scrap_metal?: any[];
  status: string;
  is_owner: boolean;
  can_edit: boolean;
  total_revenue?: number;
  net_revenue?: number;
  gross_revenue?: number;
  total_expenses?: number;
  total_job_revenue?: number;
  total_tips?: number;
  employee_name?: string;
}

interface Truck {
  id: string;
  name: string;
  number?: string;
}

interface UserOption {
  id: string;
  name: string;
  role: string;
}

export default function RevenueScreen() {
  const [entries, setEntries] = useState<RevenueEntry[]>([]);
  const [trucks, setTrucks] = useState<Truck[]>([]);
  const [users, setUsers] = useState<UserOption[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showNewEntry, setShowNewEntry] = useState(false);

  // New Entry Form State
  const [selectedTruck, setSelectedTruck] = useState<string>('');
  const [selectedQuoter, setSelectedQuoter] = useState<string>('');
  const [selectedNavigator, setSelectedNavigator] = useState<string>('');
  const [jobs, setJobs] = useState<Job[]>([{ amount: 0, tip: 0 }]);
  const [expenses, setExpenses] = useState('');
  const [cashJobs, setCashJobs] = useState('');
  const [scrapMetal, setScrapMetal] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const fetchData = async () => {
    try {
      const [entriesRes, trucksRes, usersRes] = await Promise.allSettled([
        dailyRevenueAPI.getMyEntries(),
        trucksAPI.getAll(),
        usersAPI.getAllForSelection(),
      ]);

      if (entriesRes.status === 'fulfilled') {
        setEntries(entriesRes.value.data?.entries || entriesRes.value.data || []);
      }
      if (trucksRes.status === 'fulfilled') {
        setTrucks(trucksRes.value.data?.trucks || trucksRes.value.data || []);
      }
      if (usersRes.status === 'fulfilled') {
        setUsers(usersRes.value.data?.users || usersRes.value.data || []);
      }
    } catch (error) {
      console.log('Error fetching revenue data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const onRefresh = async () => {
    setIsRefreshing(true);
    await fetchData();
    setIsRefreshing(false);
  };

  const addJob = () => {
    setJobs([...jobs, { amount: 0, tip: 0 }]);
  };

  const removeJob = (index: number) => {
    if (jobs.length > 1) {
      setJobs(jobs.filter((_, i) => i !== index));
    }
  };

  const updateJob = (index: number, field: keyof Job, value: string) => {
    const newJobs = [...jobs];
    newJobs[index][field] = parseFloat(value) || 0;
    setJobs(newJobs);
  };

  const calculateTotal = () => {
    const jobsTotal = jobs.reduce((sum, job) => sum + job.amount + job.tip, 0);
    return jobsTotal + (parseFloat(cashJobs) || 0) + (parseFloat(scrapMetal) || 0) - (parseFloat(expenses) || 0);
  };

  const handleSaveDraft = async () => {
    if (!selectedTruck) {
      Alert.alert('Error', 'Please select a truck');
      return;
    }

    setIsSaving(true);
    try {
      const data = {
        truck_id: selectedTruck,
        quoter_id: selectedQuoter || undefined,
        navigator_id: selectedNavigator || undefined,
        jobs: jobs.filter(j => j.amount > 0 || j.tip > 0),
        expenses: parseFloat(expenses) || 0,
        cash_jobs: parseFloat(cashJobs) || 0,
        scrap_metal: parseFloat(scrapMetal) || 0,
        status: 'draft',
      };

      await dailyRevenueAPI.create(data);
      Alert.alert('Success', 'Draft saved successfully!');
      setShowNewEntry(false);
      resetForm();
      fetchData();
    } catch (error: any) {
      const message = error.response?.data?.detail || 'Failed to save draft';
      Alert.alert('Error', message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleSubmit = async () => {
    if (!selectedTruck) {
      Alert.alert('Error', 'Please select a truck');
      return;
    }

    setIsSaving(true);
    try {
      const data = {
        truck_id: selectedTruck,
        quoter_id: selectedQuoter || undefined,
        navigator_id: selectedNavigator || undefined,
        jobs: jobs.filter(j => j.amount > 0 || j.tip > 0),
        expenses: parseFloat(expenses) || 0,
        cash_jobs: parseFloat(cashJobs) || 0,
        scrap_metal: parseFloat(scrapMetal) || 0,
        status: 'submitted',
      };

      const response = await dailyRevenueAPI.create(data);
      if (response.data?.id) {
        await dailyRevenueAPI.submit(response.data.id);
      }
      Alert.alert('Success', 'Revenue entry submitted!');
      setShowNewEntry(false);
      resetForm();
      fetchData();
    } catch (error: any) {
      const message = error.response?.data?.detail || 'Failed to submit';
      Alert.alert('Error', message);
    } finally {
      setIsSaving(false);
    }
  };

  const resetForm = () => {
    setSelectedTruck('');
    setSelectedQuoter('');
    setSelectedNavigator('');
    setJobs([{ amount: 0, tip: 0 }]);
    setExpenses('');
    setCashJobs('');
    setScrapMetal('');
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'submitted': return '#10B981';
      case 'approved': return '#3B82F6';
      case 'draft': return '#F59E0B';
      default: return '#64748B';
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
          <View>
            <Text style={styles.headerTitle}>Daily Revenue</Text>
            <Text style={styles.headerSubtitle}>Track your daily earnings</Text>
          </View>
          <TouchableOpacity
            style={styles.addButton}
            onPress={() => setShowNewEntry(true)}
          >
            <Ionicons name="add" size={24} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        {/* Entries List */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>My Entries</Text>
          {entries.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="document-text-outline" size={48} color="#64748B" />
              <Text style={styles.emptyText}>No revenue entries yet</Text>
              <TouchableOpacity
                style={styles.createButton}
                onPress={() => setShowNewEntry(true)}
              >
                <Text style={styles.createButtonText}>Create First Entry</Text>
              </TouchableOpacity>
            </View>
          ) : (
            entries.map((entry, index) => {
              const totalExpenses = typeof entry.expenses === 'object' 
                ? (entry.expenses?.disposal || 0) + (entry.expenses?.fuel || 0) + (entry.expenses?.miscellaneous || 0)
                : (entry.total_expenses || 0);
              const displayRevenue = entry.net_revenue || entry.gross_revenue || entry.total_job_revenue || 0;
              
              return (
                <TouchableOpacity key={entry.id || index} style={styles.entryCard}>
                  <View style={styles.entryHeader}>
                    <View>
                      <Text style={styles.entryDate}>{formatDate(entry.date)}</Text>
                      <Text style={styles.entryTruck}>{entry.truck_name || entry.employee_name || 'No truck assigned'}</Text>
                    </View>
                    <View style={[styles.statusBadge, { backgroundColor: getStatusColor(entry.status) + '20' }]}>
                      <Text style={[styles.statusText, { color: getStatusColor(entry.status) }]}>
                        {entry.status}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.entryFooter}>
                    <View style={styles.entryStats}>
                      <Text style={styles.entryStat}>{entry.jobs?.length || 0} jobs</Text>
                      <Text style={styles.entryStat}>•</Text>
                      <Text style={styles.entryStat}>${totalExpenses.toFixed(0)} expenses</Text>
                    </View>
                    <Text style={styles.entryTotal}>
                      ${displayRevenue.toFixed(0)}
                    </Text>
                  </View>
                  {entry.is_owner && (
                    <View style={styles.ownerBadge}>
                      <Ionicons name="person" size={12} color="#3B82F6" />
                      <Text style={styles.ownerText}>Owner</Text>
                    </View>
                  )}
                </TouchableOpacity>
              );
            })
          )}
        </View>
      </ScrollView>

      {/* New Entry Modal */}
      <Modal
        visible={showNewEntry}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setShowNewEntry(false)}>
              <Ionicons name="close" size={28} color="#E2E8F0" />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>New Revenue Entry</Text>
            <View style={{ width: 28 }} />
          </View>

          <ScrollView style={styles.modalContent}>
            {/* Truck Selection */}
            <View style={styles.formGroup}>
              <Text style={styles.formLabel}>Select Truck *</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={styles.optionsRow}>
                  {trucks.map((truck) => (
                    <TouchableOpacity
                      key={truck.id}
                      style={[
                        styles.optionChip,
                        selectedTruck === truck.id && styles.optionChipSelected,
                      ]}
                      onPress={() => setSelectedTruck(truck.id)}
                    >
                      <Text
                        style={[
                          styles.optionChipText,
                          selectedTruck === truck.id && styles.optionChipTextSelected,
                        ]}
                      >
                        {truck.name || truck.number || `Truck ${truck.id}`}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </ScrollView>
            </View>

            {/* Jobs Section */}
            <View style={styles.formGroup}>
              <View style={styles.formLabelRow}>
                <Text style={styles.formLabel}>Jobs</Text>
                <TouchableOpacity onPress={addJob}>
                  <Ionicons name="add-circle" size={24} color="#10B981" />
                </TouchableOpacity>
              </View>
              {jobs.map((job, index) => (
                <View key={index} style={styles.jobRow}>
                  <View style={styles.jobInputGroup}>
                    <Text style={styles.inputLabel}>Amount</Text>
                    <TextInput
                      style={styles.jobInput}
                      placeholder="$0"
                      placeholderTextColor="#64748B"
                      keyboardType="numeric"
                      value={job.amount ? job.amount.toString() : ''}
                      onChangeText={(v) => updateJob(index, 'amount', v)}
                    />
                  </View>
                  <View style={styles.jobInputGroup}>
                    <Text style={styles.inputLabel}>Tip</Text>
                    <TextInput
                      style={styles.jobInput}
                      placeholder="$0"
                      placeholderTextColor="#64748B"
                      keyboardType="numeric"
                      value={job.tip ? job.tip.toString() : ''}
                      onChangeText={(v) => updateJob(index, 'tip', v)}
                    />
                  </View>
                  {jobs.length > 1 && (
                    <TouchableOpacity
                      onPress={() => removeJob(index)}
                      style={styles.removeJobBtn}
                    >
                      <Ionicons name="trash-outline" size={20} color="#EF4444" />
                    </TouchableOpacity>
                  )}
                </View>
              ))}
            </View>

            {/* Other Fields */}
            <View style={styles.formGroup}>
              <Text style={styles.formLabel}>Expenses</Text>
              <TextInput
                style={styles.input}
                placeholder="$0"
                placeholderTextColor="#64748B"
                keyboardType="numeric"
                value={expenses}
                onChangeText={setExpenses}
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.formLabel}>Cash Jobs</Text>
              <TextInput
                style={styles.input}
                placeholder="$0"
                placeholderTextColor="#64748B"
                keyboardType="numeric"
                value={cashJobs}
                onChangeText={setCashJobs}
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.formLabel}>Scrap Metal</Text>
              <TextInput
                style={styles.input}
                placeholder="$0"
                placeholderTextColor="#64748B"
                keyboardType="numeric"
                value={scrapMetal}
                onChangeText={setScrapMetal}
              />
            </View>

            {/* Total */}
            <View style={styles.totalCard}>
              <Text style={styles.totalLabel}>Total Revenue</Text>
              <Text style={styles.totalAmount}>${calculateTotal().toFixed(2)}</Text>
            </View>

            {/* Actions */}
            <View style={styles.actionButtons}>
              <TouchableOpacity
                style={styles.draftButton}
                onPress={handleSaveDraft}
                disabled={isSaving}
              >
                {isSaving ? (
                  <ActivityIndicator color="#10B981" />
                ) : (
                  <Text style={styles.draftButtonText}>Save Draft</Text>
                )}
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.submitButton}
                onPress={handleSubmit}
                disabled={isSaving}
              >
                {isSaving ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.submitButtonText}>Submit</Text>
                )}
              </TouchableOpacity>
            </View>
          </ScrollView>
        </SafeAreaView>
      </Modal>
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
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    paddingBottom: 10,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#64748B',
    marginTop: 4,
  },
  addButton: {
    backgroundColor: '#10B981',
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  section: {
    padding: 20,
    paddingTop: 10,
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
    marginBottom: 20,
    fontSize: 14,
  },
  createButton: {
    backgroundColor: '#10B981',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
  },
  createButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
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
    marginBottom: 12,
  },
  entryDate: {
    color: '#E2E8F0',
    fontSize: 16,
    fontWeight: '600',
  },
  entryTruck: {
    color: '#64748B',
    fontSize: 13,
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  entryFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  entryStats: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  entryStat: {
    color: '#64748B',
    fontSize: 13,
  },
  entryTotal: {
    color: '#10B981',
    fontSize: 18,
    fontWeight: 'bold',
  },
  ownerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#334155',
    gap: 4,
  },
  ownerText: {
    color: '#3B82F6',
    fontSize: 12,
  },
  // Modal Styles
  modalContainer: {
    flex: 1,
    backgroundColor: '#0F172A',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#334155',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#E2E8F0',
  },
  modalContent: {
    flex: 1,
    padding: 20,
  },
  formGroup: {
    marginBottom: 20,
  },
  formLabel: {
    color: '#E2E8F0',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 10,
  },
  formLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  optionsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  optionChip: {
    backgroundColor: '#1E293B',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#334155',
  },
  optionChipSelected: {
    backgroundColor: '#10B98120',
    borderColor: '#10B981',
  },
  optionChipText: {
    color: '#94A3B8',
    fontSize: 14,
  },
  optionChipTextSelected: {
    color: '#10B981',
  },
  jobRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
    marginBottom: 10,
  },
  jobInputGroup: {
    flex: 1,
  },
  inputLabel: {
    color: '#64748B',
    fontSize: 12,
    marginBottom: 6,
  },
  jobInput: {
    backgroundColor: '#1E293B',
    borderRadius: 8,
    padding: 12,
    color: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#334155',
  },
  removeJobBtn: {
    padding: 12,
  },
  input: {
    backgroundColor: '#1E293B',
    borderRadius: 8,
    padding: 14,
    color: '#FFFFFF',
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#334155',
  },
  totalCard: {
    backgroundColor: '#1E293B',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    marginBottom: 20,
  },
  totalLabel: {
    color: '#64748B',
    fontSize: 14,
    marginBottom: 8,
  },
  totalAmount: {
    color: '#10B981',
    fontSize: 32,
    fontWeight: 'bold',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 40,
  },
  draftButton: {
    flex: 1,
    backgroundColor: '#1E293B',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#10B981',
  },
  draftButtonText: {
    color: '#10B981',
    fontSize: 16,
    fontWeight: '600',
  },
  submitButton: {
    flex: 1,
    backgroundColor: '#10B981',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});
