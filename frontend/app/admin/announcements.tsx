import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Stack, router } from 'expo-router';
import api from '@/src/services/api';

export default function AnnouncementsScreen() {
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [sendPush, setSendPush] = useState(true);
  const [sendSMS, setSendSMS] = useState(false);
  const [sendEmail, setSendEmail] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleSend = async () => {
    if (!title.trim() || !message.trim()) {
      Alert.alert('Error', 'Please enter both title and message');
      return;
    }

    Alert.alert(
      'Send Announcement',
      'This will send the announcement to all employees. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Send',
          onPress: async () => {
            setIsLoading(true);
            try {
              await api.post('/notifications/broadcast', {
                title,
                message,
                send_push: sendPush,
                send_sms: sendSMS,
                send_email: sendEmail,
              });
              Alert.alert('Success', 'Announcement sent to all employees');
              setTitle('');
              setMessage('');
            } catch (error) {
              Alert.alert('Error', 'Failed to send announcement');
            } finally {
              setIsLoading(false);
            }
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Stack.Screen options={{ headerShown: false }} />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#E2E8F0" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Announcements</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView style={styles.scrollView}>
        {/* Compose Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>New Announcement</Text>
          
          <Text style={styles.label}>Title</Text>
          <TextInput
            style={styles.input}
            value={title}
            onChangeText={setTitle}
            placeholder="Announcement title"
            placeholderTextColor="#64748B"
          />
          
          <Text style={styles.label}>Message</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            value={message}
            onChangeText={setMessage}
            placeholder="Write your announcement here..."
            placeholderTextColor="#64748B"
            multiline
            numberOfLines={6}
          />

          {/* Delivery Options */}
          <Text style={styles.label}>Delivery Methods</Text>
          <View style={styles.optionsContainer}>
            <TouchableOpacity
              style={[styles.optionButton, sendPush && styles.optionButtonActive]}
              onPress={() => setSendPush(!sendPush)}
            >
              <Ionicons
                name={sendPush ? "checkbox" : "square-outline"}
                size={22}
                color={sendPush ? "#10B981" : "#64748B"}
              />
              <Ionicons name="notifications" size={20} color={sendPush ? "#10B981" : "#64748B"} />
              <Text style={[styles.optionText, sendPush && styles.optionTextActive]}>
                Push Notification
              </Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[styles.optionButton, sendSMS && styles.optionButtonActive]}
              onPress={() => setSendSMS(!sendSMS)}
            >
              <Ionicons
                name={sendSMS ? "checkbox" : "square-outline"}
                size={22}
                color={sendSMS ? "#10B981" : "#64748B"}
              />
              <Ionicons name="chatbox" size={20} color={sendSMS ? "#10B981" : "#64748B"} />
              <Text style={[styles.optionText, sendSMS && styles.optionTextActive]}>
                SMS Message
              </Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[styles.optionButton, sendEmail && styles.optionButtonActive]}
              onPress={() => setSendEmail(!sendEmail)}
            >
              <Ionicons
                name={sendEmail ? "checkbox" : "square-outline"}
                size={22}
                color={sendEmail ? "#10B981" : "#64748B"}
              />
              <Ionicons name="mail" size={20} color={sendEmail ? "#10B981" : "#64748B"} />
              <Text style={[styles.optionText, sendEmail && styles.optionTextActive]}>
                Email
              </Text>
            </TouchableOpacity>
          </View>

          {/* Send Button */}
          <TouchableOpacity
            style={[styles.sendButton, isLoading && styles.sendButtonDisabled]}
            onPress={handleSend}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <Ionicons name="send" size={20} color="#FFFFFF" />
                <Text style={styles.sendButtonText}>Send Announcement</Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        {/* Recent Announcements */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Recent Announcements</Text>
          <View style={styles.emptyState}>
            <Ionicons name="megaphone-outline" size={48} color="#64748B" />
            <Text style={styles.emptyText}>No recent announcements</Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0F172A' },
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
  section: { padding: 20 },
  sectionTitle: { fontSize: 18, fontWeight: '600', color: '#FFFFFF', marginBottom: 16 },
  label: { color: '#94A3B8', fontSize: 14, marginBottom: 8, marginTop: 16 },
  input: {
    backgroundColor: '#1E293B',
    borderRadius: 12,
    padding: 16,
    color: '#E2E8F0',
    fontSize: 16,
  },
  textArea: {
    minHeight: 120,
    textAlignVertical: 'top',
  },
  optionsContainer: { gap: 10 },
  optionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E293B',
    padding: 14,
    borderRadius: 12,
    gap: 12,
  },
  optionButtonActive: { backgroundColor: '#10B98115' },
  optionText: { color: '#94A3B8', fontSize: 15, flex: 1 },
  optionTextActive: { color: '#10B981' },
  sendButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#10B981',
    padding: 16,
    borderRadius: 12,
    marginTop: 24,
    gap: 10,
  },
  sendButtonDisabled: { opacity: 0.6 },
  sendButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '600' },
  emptyState: { alignItems: 'center', paddingVertical: 30 },
  emptyText: { color: '#64748B', fontSize: 14, marginTop: 12 },
});
