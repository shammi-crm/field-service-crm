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
import { scheduleAPI } from '@/src/services/api';

interface ScheduleItem {
  id: string;
  date: string;
  start_time: string;
  end_time: string;
  truck_id?: string;
  truck_name?: string;
  role?: string;
  location?: string;
  status?: string;
}

export default function ScheduleScreen() {
  const [schedule, setSchedule] = useState<ScheduleItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date());

  const fetchSchedule = async () => {
    try {
      const dateStr = selectedDate.toISOString().split('T')[0];
      const response = await scheduleAPI.getMySchedule(dateStr);
      const data = response.data;
      // v2 API returns array directly or nested
      const scheduleData = Array.isArray(data) ? data : data?.schedules || data?.shifts || [];
      setSchedule(scheduleData);
    } catch (error) {
      console.log('Error fetching schedule:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchSchedule();
  }, [selectedDate]);

  const onRefresh = async () => {
    setIsRefreshing(true);
    await fetchSchedule();
    setIsRefreshing(false);
  };

  const getWeekDays = () => {
    const days = [];
    const today = new Date();
    const startOfWeek = new Date(today);
    startOfWeek.setDate(today.getDate() - today.getDay());

    for (let i = 0; i < 7; i++) {
      const date = new Date(startOfWeek);
      date.setDate(startOfWeek.getDate() + i);
      days.push(date);
    }
    return days;
  };

  const weekDays = getWeekDays();

  const formatDayName = (date: Date) => {
    return date.toLocaleDateString('en-US', { weekday: 'short' });
  };

  const isToday = (date: Date) => {
    const today = new Date();
    return date.toDateString() === today.toDateString();
  };

  const isSameDay = (date1: Date, date2: Date) => {
    return date1.toDateString() === date2.toDateString();
  };

  const getScheduleForDate = (date: Date) => {
    return schedule.filter((item) => {
      const itemDate = new Date(item.date);
      return isSameDay(itemDate, date);
    });
  };

  const formatTime = (timeString: string) => {
    if (!timeString) return '';
    try {
      if (timeString.includes('T')) {
        return new Date(timeString).toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit',
        });
      }
      return timeString;
    } catch {
      return timeString;
    }
  };

  const selectedSchedule = getScheduleForDate(selectedDate);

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
          <Text style={styles.headerTitle}>My Schedule</Text>
          <Text style={styles.headerSubtitle}>
            {selectedDate.toLocaleDateString('en-US', {
              month: 'long',
              year: 'numeric',
            })}
          </Text>
        </View>

        {/* Week Calendar */}
        <View style={styles.weekCalendar}>
          {weekDays.map((date, index) => (
            <TouchableOpacity
              key={index}
              style={[
                styles.dayCard,
                isToday(date) && styles.dayCardToday,
                isSameDay(date, selectedDate) && styles.dayCardSelected,
              ]}
              onPress={() => setSelectedDate(date)}
            >
              <Text
                style={[
                  styles.dayName,
                  isSameDay(date, selectedDate) && styles.dayNameSelected,
                ]}
              >
                {formatDayName(date)}
              </Text>
              <Text
                style={[
                  styles.dayNumber,
                  isSameDay(date, selectedDate) && styles.dayNumberSelected,
                ]}
              >
                {date.getDate()}
              </Text>
              {getScheduleForDate(date).length > 0 && (
                <View style={styles.scheduleIndicator} />
              )}
            </TouchableOpacity>
          ))}
        </View>

        {/* Schedule for Selected Day */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            {isToday(selectedDate)
              ? "Today's Schedule"
              : selectedDate.toLocaleDateString('en-US', {
                  weekday: 'long',
                  month: 'short',
                  day: 'numeric',
                })}
          </Text>

          {selectedSchedule.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="calendar-outline" size={48} color="#64748B" />
              <Text style={styles.emptyText}>No shifts scheduled</Text>
              <Text style={styles.emptySubtext}>Enjoy your day off!</Text>
            </View>
          ) : (
            selectedSchedule.map((item, index) => (
              <View key={item.id || index} style={styles.scheduleCard}>
                <View style={styles.scheduleTime}>
                  <Ionicons name="time-outline" size={20} color="#10B981" />
                  <Text style={styles.scheduleTimeText}>
                    {formatTime(item.start_time)} - {formatTime(item.end_time)}
                  </Text>
                </View>
                {item.truck_name && (
                  <View style={styles.scheduleDetail}>
                    <Ionicons name="car-outline" size={18} color="#64748B" />
                    <Text style={styles.scheduleDetailText}>
                      {item.truck_name}
                    </Text>
                  </View>
                )}
                {item.role && (
                  <View style={styles.scheduleDetail}>
                    <Ionicons name="briefcase-outline" size={18} color="#64748B" />
                    <Text style={styles.scheduleDetailText}>{item.role}</Text>
                  </View>
                )}
                {item.location && (
                  <View style={styles.scheduleDetail}>
                    <Ionicons name="location-outline" size={18} color="#64748B" />
                    <Text style={styles.scheduleDetailText}>{item.location}</Text>
                  </View>
                )}
                {item.status && (
                  <View
                    style={[
                      styles.statusBadge,
                      {
                        backgroundColor:
                          item.status === 'confirmed'
                            ? '#10B98120'
                            : '#F59E0B20',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusText,
                        {
                          color:
                            item.status === 'confirmed' ? '#10B981' : '#F59E0B',
                        },
                      ]}
                    >
                      {item.status}
                    </Text>
                  </View>
                )}
              </View>
            ))
          )}
        </View>

        {/* Upcoming Shifts Summary */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>This Week</Text>
          <View style={styles.summaryCard}>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryValue}>{schedule.length}</Text>
              <Text style={styles.summaryLabel}>Total Shifts</Text>
            </View>
            <View style={styles.summaryDivider} />
            <View style={styles.summaryItem}>
              <Text style={styles.summaryValue}>
                {schedule.reduce((total, item) => {
                  if (item.start_time && item.end_time) {
                    // Rough estimate assuming hours are in HH:MM format
                    return total + 8; // Placeholder
                  }
                  return total;
                }, 0)}h
              </Text>
              <Text style={styles.summaryLabel}>Est. Hours</Text>
            </View>
          </View>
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
  weekCalendar: {
    flexDirection: 'row',
    paddingHorizontal: 12,
    marginBottom: 20,
  },
  dayCard: {
    flex: 1,
    alignItems: 'center',
    padding: 10,
    marginHorizontal: 4,
    borderRadius: 12,
    backgroundColor: '#1E293B',
  },
  dayCardToday: {
    borderWidth: 1,
    borderColor: '#10B981',
  },
  dayCardSelected: {
    backgroundColor: '#10B981',
  },
  dayName: {
    color: '#64748B',
    fontSize: 12,
    marginBottom: 4,
  },
  dayNameSelected: {
    color: '#FFFFFF',
  },
  dayNumber: {
    color: '#E2E8F0',
    fontSize: 18,
    fontWeight: '600',
  },
  dayNumberSelected: {
    color: '#FFFFFF',
  },
  scheduleIndicator: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#3B82F6',
    marginTop: 6,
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
    color: '#E2E8F0',
    fontSize: 16,
    fontWeight: '500',
    marginTop: 12,
  },
  emptySubtext: {
    color: '#64748B',
    fontSize: 14,
    marginTop: 4,
  },
  scheduleCard: {
    backgroundColor: '#1E293B',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  scheduleTime: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  scheduleTimeText: {
    color: '#10B981',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  scheduleDetail: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  scheduleDetailText: {
    color: '#94A3B8',
    fontSize: 14,
    marginLeft: 8,
  },
  statusBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginTop: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  summaryCard: {
    backgroundColor: '#1E293B',
    borderRadius: 12,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
  },
  summaryItem: {
    flex: 1,
    alignItems: 'center',
  },
  summaryValue: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: 'bold',
  },
  summaryLabel: {
    color: '#64748B',
    fontSize: 13,
    marginTop: 4,
  },
  summaryDivider: {
    width: 1,
    height: 40,
    backgroundColor: '#334155',
  },
});
