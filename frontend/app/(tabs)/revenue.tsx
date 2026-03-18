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
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { dailyRevenueAPI, trucksAPI, usersAPI } from '@/src/services/api';

interface CashJob {
  description: string;
  amount: number;
  payment_type: string;
}

interface ScrapEntry {
  description: string;
  weight_kg: number;
  amount: number;
}

interface TipEntry {
  source: string;
  tip_amount: number;
}

interface WorkizEntry {
  invoice_number: string;
  amount: number;
  tip_amount: number;
}

interface EtransferEntry {
  description: string;
  amount: number;
  tip_amount: number;
}

interface Expenses {
  disposal: number;
  fuel: number;
  miscellaneous: number;
  misc_description?: string;
}

interface RevenueEntry {
  id: string;
  date: string;
  employee_name?: string;
  truck_id?: string;
  truck_name?: string;
  license_plate?: string;
  odometer_reading?: number;
  team_members?: string[];
  jobs: any[];
  cash_jobs: CashJob[];
  scrap_metal: ScrapEntry[];
  workiz_revenue: WorkizEntry[];
  etransfer_revenue: EtransferEntry[];
  tip_entries: TipEntry[];
  expenses: Expenses;
  notes?: string;
  extra_description?: string;
  jobs_completed?: number;
  estimates_completed?: number;
  review_requests_sent?: number;
  status: string;
  is_owner: boolean;
  can_edit: boolean;
  gross_revenue?: number;
  net_revenue?: number;
  total_expenses?: number;
  total_tips?: number;
  total_cash_revenue?: number;
  total_scrap_metal?: number;
  total_workiz_revenue?: number;
  total_etransfer_revenue?: number;
  quoters?: string[];
  navigators?: string[];
  maintenance_service_type?: string;
  maintenance_faults?: string;
  maintenance_notes?: string;
}

interface Truck {
  id: string;
  name: string;
  license_plate?: string;
}

interface UserOption {
  id: string;
  name: string;
}

export default function RevenueScreen() {
  const [entries, setEntries] = useState<RevenueEntry[]>([]);
  const [trucks, setTrucks] = useState<Truck[]>([]);
  const [users, setUsers] = useState<UserOption[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showNewEntry, setShowNewEntry] = useState(false);
  const [showDetail, setShowDetail] = useState<RevenueEntry | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Form State - ALL fields matching web app
  const [selectedTruck, setSelectedTruck] = useState('');
  const [licensePlate, setLicensePlate] = useState('');
  const [odometerReading, setOdometerReading] = useState('');

  // Cash Jobs
  const [cashJobs, setCashJobs] = useState<CashJob[]>([]);
  // Scrap Metal
  const [scrapEntries, setScrapEntries] = useState<ScrapEntry[]>([]);
  // E-Transfer
  const [etransferEntries, setEtransferEntries] = useState<EtransferEntry[]>([]);
  // Tips
  const [tipEntries, setTipEntries] = useState<TipEntry[]>([]);
  // Expenses
  const [disposalExpense, setDisposalExpense] = useState('');
  const [fuelExpense, setFuelExpense] = useState('');
  const [miscExpense, setMiscExpense] = useState('');
  const [miscDescription, setMiscDescription] = useState('');
  // Stats
  const [jobsCompleted, setJobsCompleted] = useState('');
  const [estimatesCompleted, setEstimatesCompleted] = useState('');
  const [reviewRequestsSent, setReviewRequestsSent] = useState('');
  // Notes
  const [notes, setNotes] = useState('');
  // Maintenance
  const [maintenanceType, setMaintenanceType] = useState('');
  const [maintenanceFaults, setMaintenanceFaults] = useState('');
  const [maintenanceNotes, setMaintenanceNotes] = useState('');
  // Truck picker
  const [showTruckPicker, setShowTruckPicker] = useState(false);
  // Active section in form
  const [activeSection, setActiveSection] = useState<string>('basic');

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
        setTrucks(Array.isArray(trucksRes.value.data) ? trucksRes.value.data : []);
      }
      if (usersRes.status === 'fulfilled') {
        setUsers(Array.isArray(usersRes.value.data) ? usersRes.value.data : []);
      }
    } catch (error) {
      console.log('Error fetching revenue data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const onRefresh = async () => {
    setIsRefreshing(true);
    await fetchData();
    setIsRefreshing(false);
  };

  const resetForm = () => {
    setSelectedTruck('');
    setLicensePlate('');
    setOdometerReading('');
    setCashJobs([]);
    setScrapEntries([]);
    setEtransferEntries([]);
    setTipEntries([]);
    setDisposalExpense('');
    setFuelExpense('');
    setMiscExpense('');
    setMiscDescription('');
    setJobsCompleted('');
    setEstimatesCompleted('');
    setReviewRequestsSent('');
    setNotes('');
    setMaintenanceType('');
    setMaintenanceFaults('');
    setMaintenanceNotes('');
    setActiveSection('basic');
  };

  const handleSave = async (submit: boolean) => {
    setIsSaving(true);
    try {
      const data: any = {
        license_plate: licensePlate || undefined,
        odometer_reading: odometerReading ? parseFloat(odometerReading) : undefined,
        cash_jobs: cashJobs.filter(c => c.amount > 0),
        scrap_metal: scrapEntries.filter(s => s.amount > 0),
        etransfer_revenue: etransferEntries.filter(e => e.amount > 0),
        tip_entries: tipEntries.filter(t => t.tip_amount > 0),
        expenses: {
          disposal: parseFloat(disposalExpense) || 0,
          fuel: parseFloat(fuelExpense) || 0,
          miscellaneous: parseFloat(miscExpense) || 0,
          misc_description: miscDescription || undefined,
        },
        jobs_completed: parseInt(jobsCompleted) || 0,
        estimates_completed: parseInt(estimatesCompleted) || 0,
        review_requests_sent: parseInt(reviewRequestsSent) || 0,
        notes: notes || undefined,
        maintenance_service_type: maintenanceType || undefined,
        maintenance_faults: maintenanceFaults || undefined,
        maintenance_notes: maintenanceNotes || undefined,
      };

      if (selectedTruck) data.truck_id = selectedTruck;

      const response = await dailyRevenueAPI.create(data);
      if (submit && response.data?.id) {
        await dailyRevenueAPI.submit(response.data.id);
      }
      Alert.alert('Success', submit ? 'Revenue entry submitted!' : 'Draft saved!');
      setShowNewEntry(false);
      resetForm();
      fetchData();
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.detail || 'Failed to save');
    } finally {
      setIsSaving(false);
    }
  };

  const formatDate = (d: string) => new Date(d + (d.includes('T') ? '' : 'T12:00:00')).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const formatCurrency = (n?: number) => `$${(n || 0).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;

  const getStatusColor = (s: string) => {
    switch(s) { case 'submitted': return '#10B981'; case 'approved': return '#3B82F6'; case 'draft': return '#F59E0B'; case 'rejected': return '#EF4444'; default: return '#64748B'; }
  };

  const sections = [
    { key: 'basic', icon: 'car', label: 'Truck & Info' },
    { key: 'cash', icon: 'cash', label: 'Cash Jobs' },
    { key: 'etransfer', icon: 'card', label: 'E-Transfer' },
    { key: 'scrap', icon: 'hammer', label: 'Scrap Metal' },
    { key: 'tips', icon: 'heart', label: 'Tips' },
    { key: 'expenses', icon: 'receipt', label: 'Expenses' },
    { key: 'stats', icon: 'stats-chart', label: 'Stats' },
    { key: 'maintenance', icon: 'build', label: 'Maintenance' },
    { key: 'notes', icon: 'document-text', label: 'Notes' },
  ];

  // Detail View
  const renderDetail = (entry: RevenueEntry) => (
    <Modal visible={true} animationType="slide">
      <SafeAreaView style={styles.container}>
        <View style={styles.modalHeader}>
          <TouchableOpacity onPress={() => setShowDetail(null)}>
            <Ionicons name="close" size={28} color="#E2E8F0" />
          </TouchableOpacity>
          <Text style={styles.modalTitle}>Revenue Detail</Text>
          <View style={[styles.statusBadge, { backgroundColor: getStatusColor(entry.status) + '20' }]}>
            <Text style={[styles.statusText, { color: getStatusColor(entry.status) }]}>{entry.status}</Text>
          </View>
        </View>
        <ScrollView style={styles.scrollView} contentContainerStyle={{ padding: 20 }}>
          <Text style={styles.detailDate}>{formatDate(entry.date)}</Text>
          {entry.truck_name && <Text style={styles.detailSub}>Truck: {entry.truck_name}</Text>}
          {entry.license_plate && <Text style={styles.detailSub}>Plate: {entry.license_plate}</Text>}

          {/* Revenue Summary */}
          <View style={styles.summaryBox}>
            <View style={styles.summaryRow}><Text style={styles.summaryLabel}>Gross Revenue</Text><Text style={styles.summaryValueGreen}>{formatCurrency(entry.gross_revenue)}</Text></View>
            <View style={styles.summaryRow}><Text style={styles.summaryLabel}>Total Expenses</Text><Text style={styles.summaryValueRed}>-{formatCurrency(entry.total_expenses)}</Text></View>
            <View style={[styles.summaryRow, styles.summaryTotal]}><Text style={styles.summaryLabelBold}>Net Revenue</Text><Text style={styles.summaryValueBold}>{formatCurrency(entry.net_revenue)}</Text></View>
          </View>

          {/* Breakdown */}
          {(entry.cash_jobs?.length > 0) && (
            <View style={styles.detailSection}>
              <Text style={styles.detailSectionTitle}>Cash Jobs ({entry.cash_jobs.length})</Text>
              {entry.cash_jobs.map((c, i) => (
                <View key={i} style={styles.detailItem}>
                  <Text style={styles.detailItemText}>{c.description || 'Cash Job'} ({c.payment_type})</Text>
                  <Text style={styles.detailItemAmount}>${c.amount}</Text>
                </View>
              ))}
            </View>
          )}

          {(entry.etransfer_revenue?.length > 0) && (
            <View style={styles.detailSection}>
              <Text style={styles.detailSectionTitle}>E-Transfer ({entry.etransfer_revenue.length})</Text>
              {entry.etransfer_revenue.map((e, i) => (
                <View key={i} style={styles.detailItem}>
                  <Text style={styles.detailItemText}>{e.description || 'E-Transfer'}</Text>
                  <Text style={styles.detailItemAmount}>${e.amount}</Text>
                </View>
              ))}
            </View>
          )}

          {(entry.scrap_metal?.length > 0) && (
            <View style={styles.detailSection}>
              <Text style={styles.detailSectionTitle}>Scrap Metal ({entry.scrap_metal.length})</Text>
              {entry.scrap_metal.map((s, i) => (
                <View key={i} style={styles.detailItem}>
                  <Text style={styles.detailItemText}>{s.description} ({s.weight_kg}kg)</Text>
                  <Text style={styles.detailItemAmount}>${s.amount}</Text>
                </View>
              ))}
            </View>
          )}

          {(entry.tip_entries?.length > 0) && (
            <View style={styles.detailSection}>
              <Text style={styles.detailSectionTitle}>Tips ({entry.tip_entries.length})</Text>
              {entry.tip_entries.map((t, i) => (
                <View key={i} style={styles.detailItem}>
                  <Text style={styles.detailItemText}>Source: {t.source}</Text>
                  <Text style={styles.detailItemAmount}>${t.tip_amount}</Text>
                </View>
              ))}
            </View>
          )}

          {entry.expenses && (
            <View style={styles.detailSection}>
              <Text style={styles.detailSectionTitle}>Expenses</Text>
              <View style={styles.detailItem}><Text style={styles.detailItemText}>Disposal</Text><Text style={styles.detailItemAmount}>${entry.expenses.disposal || 0}</Text></View>
              <View style={styles.detailItem}><Text style={styles.detailItemText}>Fuel</Text><Text style={styles.detailItemAmount}>${entry.expenses.fuel || 0}</Text></View>
              <View style={styles.detailItem}><Text style={styles.detailItemText}>Misc</Text><Text style={styles.detailItemAmount}>${entry.expenses.miscellaneous || 0}</Text></View>
            </View>
          )}

          {(entry.jobs_completed || entry.estimates_completed || entry.review_requests_sent) ? (
            <View style={styles.detailSection}>
              <Text style={styles.detailSectionTitle}>Daily Stats</Text>
              <View style={styles.statsRow}>
                <View style={styles.statMini}><Text style={styles.statMiniValue}>{entry.jobs_completed || 0}</Text><Text style={styles.statMiniLabel}>Jobs</Text></View>
                <View style={styles.statMini}><Text style={styles.statMiniValue}>{entry.estimates_completed || 0}</Text><Text style={styles.statMiniLabel}>Estimates</Text></View>
                <View style={styles.statMini}><Text style={styles.statMiniValue}>{entry.review_requests_sent || 0}</Text><Text style={styles.statMiniLabel}>Reviews</Text></View>
              </View>
            </View>
          ) : null}

          {entry.notes ? <View style={styles.detailSection}><Text style={styles.detailSectionTitle}>Notes</Text><Text style={styles.notesText}>{entry.notes}</Text></View> : null}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );

  // New Entry Form
  const renderNewEntryForm = () => (
    <Modal visible={showNewEntry} animationType="slide">
      <SafeAreaView style={styles.container}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => { setShowNewEntry(false); resetForm(); }}>
              <Ionicons name="close" size={28} color="#E2E8F0" />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>New Revenue Entry</Text>
            <View style={{ width: 28 }} />
          </View>

          {/* Section Tabs */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.sectionTabs}>
            {sections.map(s => (
              <TouchableOpacity key={s.key} style={[styles.sectionTab, activeSection === s.key && styles.sectionTabActive]} onPress={() => setActiveSection(s.key)}>
                <Ionicons name={s.icon as any} size={16} color={activeSection === s.key ? '#3B82F6' : '#64748B'} />
                <Text style={[styles.sectionTabText, activeSection === s.key && styles.sectionTabTextActive]}>{s.label}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <ScrollView style={styles.scrollView} contentContainerStyle={{ padding: 20 }} keyboardShouldPersistTaps="handled">

            {activeSection === 'basic' && (
              <View>
                <Text style={styles.formSectionTitle}>Truck & Basic Info</Text>
                <Text style={styles.inputLabel}>Select Truck</Text>
                <TouchableOpacity style={styles.pickerButton} onPress={() => setShowTruckPicker(true)}>
                  <Text style={styles.pickerText}>{trucks.find(t => t.id === selectedTruck)?.name || 'Choose a truck...'}</Text>
                  <Ionicons name="chevron-down" size={20} color="#64748B" />
                </TouchableOpacity>

                <Text style={styles.inputLabel}>License Plate</Text>
                <TextInput style={styles.input} value={licensePlate} onChangeText={setLicensePlate} placeholder="e.g. JPRO-001" placeholderTextColor="#64748B" />

                <Text style={styles.inputLabel}>Odometer Reading</Text>
                <TextInput style={styles.input} value={odometerReading} onChangeText={setOdometerReading} placeholder="Current mileage" placeholderTextColor="#64748B" keyboardType="numeric" />
              </View>
            )}

            {activeSection === 'cash' && (
              <View>
                <Text style={styles.formSectionTitle}>Cash Jobs</Text>
                {cashJobs.map((c, i) => (
                  <View key={i} style={styles.entryRow}>
                    <TextInput style={[styles.input, { flex: 2 }]} value={c.description} onChangeText={v => { const n = [...cashJobs]; n[i].description = v; setCashJobs(n); }} placeholder="Description" placeholderTextColor="#64748B" />
                    <TextInput style={[styles.input, { flex: 1 }]} value={c.amount ? String(c.amount) : ''} onChangeText={v => { const n = [...cashJobs]; n[i].amount = parseFloat(v) || 0; setCashJobs(n); }} placeholder="$" placeholderTextColor="#64748B" keyboardType="numeric" />
                    <TouchableOpacity onPress={() => setCashJobs(cashJobs.filter((_, j) => j !== i))} style={styles.removeBtn}>
                      <Ionicons name="trash-outline" size={20} color="#EF4444" />
                    </TouchableOpacity>
                  </View>
                ))}
                <TouchableOpacity style={styles.addButton} onPress={() => setCashJobs([...cashJobs, { description: '', amount: 0, payment_type: 'cash' }])}>
                  <Ionicons name="add-circle" size={20} color="#3B82F6" /><Text style={styles.addButtonText}>Add Cash Job</Text>
                </TouchableOpacity>
              </View>
            )}

            {activeSection === 'etransfer' && (
              <View>
                <Text style={styles.formSectionTitle}>E-Transfer Revenue</Text>
                {etransferEntries.map((e, i) => (
                  <View key={i} style={styles.entryRow}>
                    <TextInput style={[styles.input, { flex: 2 }]} value={e.description} onChangeText={v => { const n = [...etransferEntries]; n[i].description = v; setEtransferEntries(n); }} placeholder="Description" placeholderTextColor="#64748B" />
                    <TextInput style={[styles.input, { flex: 1 }]} value={e.amount ? String(e.amount) : ''} onChangeText={v => { const n = [...etransferEntries]; n[i].amount = parseFloat(v) || 0; setEtransferEntries(n); }} placeholder="$" placeholderTextColor="#64748B" keyboardType="numeric" />
                    <TouchableOpacity onPress={() => setEtransferEntries(etransferEntries.filter((_, j) => j !== i))} style={styles.removeBtn}>
                      <Ionicons name="trash-outline" size={20} color="#EF4444" />
                    </TouchableOpacity>
                  </View>
                ))}
                <TouchableOpacity style={styles.addButton} onPress={() => setEtransferEntries([...etransferEntries, { description: '', amount: 0, tip_amount: 0 }])}>
                  <Ionicons name="add-circle" size={20} color="#3B82F6" /><Text style={styles.addButtonText}>Add E-Transfer</Text>
                </TouchableOpacity>
              </View>
            )}

            {activeSection === 'scrap' && (
              <View>
                <Text style={styles.formSectionTitle}>Scrap Metal</Text>
                {scrapEntries.map((s, i) => (
                  <View key={i} style={styles.entryRow}>
                    <TextInput style={[styles.input, { flex: 2 }]} value={s.description} onChangeText={v => { const n = [...scrapEntries]; n[i].description = v; setScrapEntries(n); }} placeholder="Type" placeholderTextColor="#64748B" />
                    <TextInput style={[styles.input, { flex: 1 }]} value={s.weight_kg ? String(s.weight_kg) : ''} onChangeText={v => { const n = [...scrapEntries]; n[i].weight_kg = parseFloat(v) || 0; setScrapEntries(n); }} placeholder="kg" placeholderTextColor="#64748B" keyboardType="numeric" />
                    <TextInput style={[styles.input, { flex: 1 }]} value={s.amount ? String(s.amount) : ''} onChangeText={v => { const n = [...scrapEntries]; n[i].amount = parseFloat(v) || 0; setScrapEntries(n); }} placeholder="$" placeholderTextColor="#64748B" keyboardType="numeric" />
                    <TouchableOpacity onPress={() => setScrapEntries(scrapEntries.filter((_, j) => j !== i))} style={styles.removeBtn}>
                      <Ionicons name="trash-outline" size={20} color="#EF4444" />
                    </TouchableOpacity>
                  </View>
                ))}
                <TouchableOpacity style={styles.addButton} onPress={() => setScrapEntries([...scrapEntries, { description: '', weight_kg: 0, amount: 0 }])}>
                  <Ionicons name="add-circle" size={20} color="#3B82F6" /><Text style={styles.addButtonText}>Add Scrap Entry</Text>
                </TouchableOpacity>
              </View>
            )}

            {activeSection === 'tips' && (
              <View>
                <Text style={styles.formSectionTitle}>Tip Entries</Text>
                {tipEntries.map((t, i) => (
                  <View key={i} style={styles.entryRow}>
                    <TouchableOpacity style={[styles.input, { flex: 2, justifyContent: 'center' }]} onPress={() => {
                      const sources = ['cash', 'clover', 'etransfer', 'other'];
                      const currentIdx = sources.indexOf(t.source);
                      const next = sources[(currentIdx + 1) % sources.length];
                      const n = [...tipEntries]; n[i].source = next; setTipEntries(n);
                    }}>
                      <Text style={{ color: '#E2E8F0' }}>{t.source || 'Tap to select'}</Text>
                    </TouchableOpacity>
                    <TextInput style={[styles.input, { flex: 1 }]} value={t.tip_amount ? String(t.tip_amount) : ''} onChangeText={v => { const n = [...tipEntries]; n[i].tip_amount = parseFloat(v) || 0; setTipEntries(n); }} placeholder="$" placeholderTextColor="#64748B" keyboardType="numeric" />
                    <TouchableOpacity onPress={() => setTipEntries(tipEntries.filter((_, j) => j !== i))} style={styles.removeBtn}>
                      <Ionicons name="trash-outline" size={20} color="#EF4444" />
                    </TouchableOpacity>
                  </View>
                ))}
                <TouchableOpacity style={styles.addButton} onPress={() => setTipEntries([...tipEntries, { source: 'cash', tip_amount: 0 }])}>
                  <Ionicons name="add-circle" size={20} color="#3B82F6" /><Text style={styles.addButtonText}>Add Tip</Text>
                </TouchableOpacity>
              </View>
            )}

            {activeSection === 'expenses' && (
              <View>
                <Text style={styles.formSectionTitle}>Expenses</Text>
                <Text style={styles.inputLabel}>Disposal</Text>
                <TextInput style={styles.input} value={disposalExpense} onChangeText={setDisposalExpense} placeholder="$0" placeholderTextColor="#64748B" keyboardType="numeric" />
                <Text style={styles.inputLabel}>Fuel</Text>
                <TextInput style={styles.input} value={fuelExpense} onChangeText={setFuelExpense} placeholder="$0" placeholderTextColor="#64748B" keyboardType="numeric" />
                <Text style={styles.inputLabel}>Miscellaneous</Text>
                <TextInput style={styles.input} value={miscExpense} onChangeText={setMiscExpense} placeholder="$0" placeholderTextColor="#64748B" keyboardType="numeric" />
                <Text style={styles.inputLabel}>Misc Description</Text>
                <TextInput style={styles.input} value={miscDescription} onChangeText={setMiscDescription} placeholder="What was the misc expense for?" placeholderTextColor="#64748B" />
              </View>
            )}

            {activeSection === 'stats' && (
              <View>
                <Text style={styles.formSectionTitle}>Daily Stats</Text>
                <Text style={styles.inputLabel}>Jobs Completed</Text>
                <TextInput style={styles.input} value={jobsCompleted} onChangeText={setJobsCompleted} placeholder="0" placeholderTextColor="#64748B" keyboardType="numeric" />
                <Text style={styles.inputLabel}>Estimates Completed</Text>
                <TextInput style={styles.input} value={estimatesCompleted} onChangeText={setEstimatesCompleted} placeholder="0" placeholderTextColor="#64748B" keyboardType="numeric" />
                <Text style={styles.inputLabel}>Review Requests Sent</Text>
                <TextInput style={styles.input} value={reviewRequestsSent} onChangeText={setReviewRequestsSent} placeholder="0" placeholderTextColor="#64748B" keyboardType="numeric" />
              </View>
            )}

            {activeSection === 'maintenance' && (
              <View>
                <Text style={styles.formSectionTitle}>Vehicle Maintenance</Text>
                <Text style={styles.inputLabel}>Service Type</Text>
                <TextInput style={styles.input} value={maintenanceType} onChangeText={setMaintenanceType} placeholder="e.g. Oil Change, Tire Rotation" placeholderTextColor="#64748B" />
                <Text style={styles.inputLabel}>Faults Reported</Text>
                <TextInput style={[styles.input, { height: 80 }]} value={maintenanceFaults} onChangeText={setMaintenanceFaults} placeholder="Any vehicle issues..." placeholderTextColor="#64748B" multiline />
                <Text style={styles.inputLabel}>Maintenance Notes</Text>
                <TextInput style={[styles.input, { height: 80 }]} value={maintenanceNotes} onChangeText={setMaintenanceNotes} placeholder="Additional notes..." placeholderTextColor="#64748B" multiline />
              </View>
            )}

            {activeSection === 'notes' && (
              <View>
                <Text style={styles.formSectionTitle}>Notes</Text>
                <TextInput style={[styles.input, { height: 120 }]} value={notes} onChangeText={setNotes} placeholder="Daily notes, observations..." placeholderTextColor="#64748B" multiline textAlignVertical="top" />
              </View>
            )}

            {/* Save Buttons */}
            <View style={styles.actionButtons}>
              <TouchableOpacity style={styles.draftButton} onPress={() => handleSave(false)} disabled={isSaving}>
                {isSaving ? <ActivityIndicator color="#F59E0B" /> : <><Ionicons name="save-outline" size={20} color="#F59E0B" /><Text style={styles.draftButtonText}>Save Draft</Text></>}
              </TouchableOpacity>
              <TouchableOpacity style={styles.submitButton} onPress={() => handleSave(true)} disabled={isSaving}>
                {isSaving ? <ActivityIndicator color="#FFFFFF" /> : <><Ionicons name="send" size={20} color="#FFFFFF" /><Text style={styles.submitButtonText}>Submit</Text></>}
              </TouchableOpacity>
            </View>
          </ScrollView>

          {/* Truck Picker Modal */}
          <Modal visible={showTruckPicker} transparent animationType="fade">
            <TouchableOpacity style={styles.pickerOverlay} onPress={() => setShowTruckPicker(false)}>
              <View style={styles.pickerModal}>
                <Text style={styles.pickerTitle}>Select Truck</Text>
                <ScrollView style={{ maxHeight: 300 }}>
                  {trucks.map(t => (
                    <TouchableOpacity key={t.id} style={styles.pickerOption} onPress={() => { setSelectedTruck(t.id); if (t.license_plate) setLicensePlate(t.license_plate); setShowTruckPicker(false); }}>
                      <Text style={styles.pickerOptionText}>{t.name}</Text>
                      {t.license_plate && <Text style={styles.pickerOptionSub}>{t.license_plate}</Text>}
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            </TouchableOpacity>
          </Modal>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );

  if (isLoading) {
    return <SafeAreaView style={styles.container}><View style={styles.loadingContainer}><ActivityIndicator size="large" color="#3B82F6" /></View></SafeAreaView>;
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView style={styles.scrollView} refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} tintColor="#3B82F6" />}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Daily Revenue</Text>
          <TouchableOpacity style={styles.newButton} onPress={() => setShowNewEntry(true)}>
            <Ionicons name="add" size={22} color="#FFFFFF" />
            <Text style={styles.newButtonText}>New Entry</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          {entries.length === 0 ? (
            <View style={styles.emptyState}><Ionicons name="receipt-outline" size={48} color="#64748B" /><Text style={styles.emptyText}>No revenue entries yet</Text></View>
          ) : entries.map(entry => (
            <TouchableOpacity key={entry.id} style={styles.entryCard} onPress={() => setShowDetail(entry)}>
              <View style={styles.entryTop}>
                <View>
                  <Text style={styles.entryDate}>{formatDate(entry.date)}</Text>
                  {entry.truck_name && <Text style={styles.entryTruck}>{entry.truck_name}</Text>}
                </View>
                <View style={[styles.statusBadge, { backgroundColor: getStatusColor(entry.status) + '20' }]}>
                  <Text style={[styles.statusText, { color: getStatusColor(entry.status) }]}>{entry.status}</Text>
                </View>
              </View>
              <View style={styles.entryBottom}>
                <View style={styles.entryMeta}>
                  {entry.total_tips ? <Text style={styles.metaChip}>Tips: ${entry.total_tips}</Text> : null}
                  {entry.total_cash_revenue ? <Text style={styles.metaChip}>Cash: ${entry.total_cash_revenue}</Text> : null}
                  {entry.total_expenses ? <Text style={styles.metaChipRed}>Exp: -${entry.total_expenses}</Text> : null}
                </View>
                <Text style={styles.entryNet}>{formatCurrency(entry.net_revenue)}</Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      {showNewEntry && renderNewEntryForm()}
      {showDetail && renderDetail(showDetail)}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F172A' },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scrollView: { flex: 1 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, paddingBottom: 10 },
  headerTitle: { fontSize: 24, fontWeight: 'bold', color: '#FFFFFF' },
  newButton: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#3B82F6', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 10, gap: 6 },
  newButtonText: { color: '#FFFFFF', fontWeight: '600', fontSize: 14 },
  section: { padding: 20, paddingTop: 10 },
  emptyState: { alignItems: 'center', padding: 40, backgroundColor: '#1E293B', borderRadius: 12 },
  emptyText: { color: '#64748B', marginTop: 12 },
  entryCard: { backgroundColor: '#1E293B', borderRadius: 14, padding: 16, marginBottom: 10 },
  entryTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  entryDate: { color: '#E2E8F0', fontSize: 16, fontWeight: '600' },
  entryTruck: { color: '#64748B', fontSize: 13, marginTop: 2 },
  entryBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  entryMeta: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, flex: 1 },
  metaChip: { backgroundColor: '#10B98120', color: '#10B981', fontSize: 12, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, overflow: 'hidden' },
  metaChipRed: { backgroundColor: '#EF444420', color: '#EF4444', fontSize: 12, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, overflow: 'hidden' },
  entryNet: { color: '#3B82F6', fontSize: 20, fontWeight: '700' },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  statusText: { fontSize: 12, fontWeight: '600', textTransform: 'capitalize' },
  // Modal
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, paddingBottom: 10 },
  modalTitle: { fontSize: 18, fontWeight: 'bold', color: '#FFFFFF' },
  // Section Tabs
  sectionTabs: { paddingHorizontal: 16, maxHeight: 44 },
  sectionTab: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#1E293B', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, marginRight: 8, gap: 6, borderWidth: 1, borderColor: '#334155' },
  sectionTabActive: { backgroundColor: '#3B82F620', borderColor: '#3B82F6' },
  sectionTabText: { color: '#64748B', fontSize: 13, fontWeight: '500' },
  sectionTabTextActive: { color: '#3B82F6' },
  // Form
  formSectionTitle: { fontSize: 18, fontWeight: '600', color: '#E2E8F0', marginBottom: 16 },
  inputLabel: { color: '#94A3B8', fontSize: 13, fontWeight: '600', marginBottom: 6, marginTop: 12 },
  input: { backgroundColor: '#1E293B', borderRadius: 10, borderWidth: 1, borderColor: '#334155', padding: 14, fontSize: 16, color: '#E2E8F0', marginBottom: 4 },
  pickerButton: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#1E293B', borderRadius: 10, borderWidth: 1, borderColor: '#334155', padding: 14 },
  pickerText: { color: '#94A3B8', fontSize: 16 },
  entryRow: { flexDirection: 'row', gap: 8, alignItems: 'center', marginBottom: 8 },
  removeBtn: { padding: 8 },
  addButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 14, borderRadius: 10, borderWidth: 1, borderColor: '#3B82F6', borderStyle: 'dashed', gap: 8, marginTop: 8 },
  addButtonText: { color: '#3B82F6', fontWeight: '600' },
  actionButtons: { flexDirection: 'row', gap: 12, marginTop: 24, marginBottom: 40 },
  draftButton: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 16, borderRadius: 12, backgroundColor: '#F59E0B20', borderWidth: 1, borderColor: '#F59E0B', gap: 8 },
  draftButtonText: { color: '#F59E0B', fontSize: 16, fontWeight: '600' },
  submitButton: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 16, borderRadius: 12, backgroundColor: '#10B981', gap: 8 },
  submitButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '600' },
  // Picker Modal
  pickerOverlay: { flex: 1, backgroundColor: '#00000080', justifyContent: 'center', padding: 20 },
  pickerModal: { backgroundColor: '#1E293B', borderRadius: 16, padding: 20 },
  pickerTitle: { color: '#E2E8F0', fontSize: 18, fontWeight: '600', marginBottom: 16 },
  pickerOption: { padding: 14, borderBottomWidth: 1, borderBottomColor: '#334155' },
  pickerOptionText: { color: '#E2E8F0', fontSize: 16 },
  pickerOptionSub: { color: '#64748B', fontSize: 13, marginTop: 2 },
  // Detail
  detailDate: { color: '#E2E8F0', fontSize: 22, fontWeight: 'bold', marginBottom: 4 },
  detailSub: { color: '#64748B', fontSize: 14, marginBottom: 2 },
  summaryBox: { backgroundColor: '#1E293B', borderRadius: 14, padding: 16, marginTop: 16, marginBottom: 16 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8 },
  summaryTotal: { borderTopWidth: 1, borderTopColor: '#334155', marginTop: 4, paddingTop: 12 },
  summaryLabel: { color: '#94A3B8', fontSize: 15 },
  summaryLabelBold: { color: '#E2E8F0', fontSize: 16, fontWeight: '600' },
  summaryValueGreen: { color: '#10B981', fontSize: 16, fontWeight: '600' },
  summaryValueRed: { color: '#EF4444', fontSize: 16, fontWeight: '600' },
  summaryValueBold: { color: '#3B82F6', fontSize: 20, fontWeight: '700' },
  detailSection: { backgroundColor: '#1E293B', borderRadius: 14, padding: 16, marginBottom: 12 },
  detailSectionTitle: { color: '#E2E8F0', fontSize: 16, fontWeight: '600', marginBottom: 10 },
  detailItem: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 },
  detailItemText: { color: '#94A3B8', fontSize: 14 },
  detailItemAmount: { color: '#E2E8F0', fontSize: 14, fontWeight: '600' },
  statsRow: { flexDirection: 'row', gap: 12 },
  statMini: { flex: 1, backgroundColor: '#0F172A', borderRadius: 10, padding: 12, alignItems: 'center' },
  statMiniValue: { color: '#E2E8F0', fontSize: 20, fontWeight: 'bold' },
  statMiniLabel: { color: '#64748B', fontSize: 11, marginTop: 4 },
  notesText: { color: '#94A3B8', fontSize: 14, lineHeight: 20 },
});
