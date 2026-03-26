import axios, { AxiosInstance, InternalAxiosRequestConfig } from 'axios';
import { Platform } from 'react-native';
import { storage } from '../utils/storage';

// Production backend (permanent URL for native apps)
const PRODUCTION_API = 'https://fieldservice-mgmt.emergent.host/api';
// Development backend (for web preview - proxied through local)
const DEV_API = process.env.EXPO_PUBLIC_BACKEND_URL 
  ? `${process.env.EXPO_PUBLIC_BACKEND_URL}/api` 
  : PRODUCTION_API;

// Native apps always use production, web uses dev for CORS compatibility
const API_BASE_URL = Platform.OS === 'web' ? DEV_API : PRODUCTION_API;

const api: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    try {
      const token = await storage.getItem('auth_token');
      if (token && config.headers) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (error) {
      console.log('Error getting token:', error);
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401 || error.response?.status === 403) {
      // Only clear token on actual auth failures, not permission denied
      if (error.response?.status === 401) {
        await storage.removeItem('auth_token');
      }
    }
    return Promise.reject(error);
  }
);

// Auth APIs
export const authAPI = {
  login: (login_id: string, password: string) =>
    api.post('/auth/login', { login_id, password }),
  register: (data: any) => api.post('/auth/register', data),
  getMe: () => api.get('/auth/me'),
};

// Time Tracking APIs
export const timeTrackingAPI = {
  clockIn: (location: { lat: number; lng: number }) =>
    api.post('/time-tracking/clock-in', { location }),
  clockOut: (location: { lat: number; lng: number }) =>
    api.post('/time-tracking/clock-out', { location }),
  getActiveShift: () => api.get('/time-tracking/active-shift'),
  getMyShifts: () => api.get('/time-tracking/my-shifts'),
};

// Geofence APIs
export const geofenceAPI = {
  checkLocation: (lat: number, lng: number) =>
    api.post('/geofences/check-location', { lat, lng }),
};

// Trucks APIs
export const trucksAPI = {
  getAll: () => api.get('/trucks'),
};

// Users APIs
export const usersAPI = {
  getAllForSelection: () => api.get('/users/all-for-selection'),
  getEmployees: () => api.get('/users/all-for-selection'),
  updateProfile: (data: any) => api.patch('/users/profile', data),
  changePassword: (data: any) => api.post('/users/change-password', data),
  getNotificationSettings: () => api.get('/users/settings/notifications'),
};

// Daily Revenue APIs
export const dailyRevenueAPI = {
  create: (data: any) => api.post('/daily-revenue', data),
  getMyEntries: () => api.get('/daily-revenue/my-entries'),
  getById: (id: string) => api.get(`/daily-revenue/${id}`),
  update: (id: string, data: any) => api.patch(`/daily-revenue/${id}`, data),
  submit: (id: string) => api.post(`/daily-revenue/${id}/submit`),
  heartbeat: (id: string) => api.post(`/daily-revenue/${id}/heartbeat`),
  getPresence: (id: string) => api.get(`/daily-revenue/${id}/presence`),
};

// Schedule APIs
export const scheduleAPI = {
  getMySchedule: (date?: string) => {
    const d = date || new Date().toISOString().split('T')[0];
    return api.get(`/schedules/my-schedule?date=${d}`);
  },
};

// Tasks APIs
export const tasksAPI = {
  getAll: () => api.get('/tasks'),
  getById: (id: string) => api.get(`/tasks/${id}`),
  create: (data: any) => api.post('/tasks', data),
  update: (id: string, data: any) => api.patch(`/tasks/${id}`, data),
  acknowledge: (id: string, data?: any) =>
    api.patch(`/tasks/${id}/acknowledge`, data || { signature_confirmed: true }),
  complete: (id: string) => api.patch(`/tasks/${id}/complete`),
  getStatus: (id: string) => api.get(`/tasks/${id}/status`),
  delete: (id: string) => api.delete(`/tasks/${id}`),
};

// Media APIs
export const mediaAPI = {
  upload: (data: {
    filename: string;
    content_type: string;
    data: string;
  }) => api.post('/media/upload', data),
  getUrl: (id: string) => `${API_BASE_URL}/media/${id}`,
};

// Tips APIs
export const tipsAPI = {
  getMyDashboard: (startDate?: string, endDate?: string) => {
    const now = new Date();
    const start = startDate || new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
    const end = endDate || now.toISOString().split('T')[0];
    return api.get(`/tips/my-tips-dashboard?start_date=${start}&end_date=${end}`);
  },
  getWeeklyReport: () => api.get('/tips/weekly-report'),
};

// Notifications APIs
export const notificationsAPI = {
  getAll: () => api.get('/notifications'),
  getUnreadCount: () => api.get('/notifications/unread-count'),
  markAsRead: (id: string) => api.post(`/notifications/${id}/read`),
};

// Live Tracking APIs
export const liveTrackingAPI = {
  getEmployees: () => api.get('/live-tracking/employees'),
  sendLocation: (data: { latitude: number; longitude: number; accuracy?: number; speed?: number }) =>
    api.post('/live-tracking/location', data),
  batchLocations: (locations: any[]) =>
    api.post('/live-tracking/batch-locations', { locations }),
};

// Reports APIs
export const reportsAPI = {
  getOverview: () => api.get('/reports/overview'),
};

// Users APIs (admin)
export const adminUsersAPI = {
  getAll: () => api.get('/users'),
};

// Geofences APIs
export const geofencesAPI = {
  getAll: () => api.get('/geofences'),
  checkLocation: (lat: number, lng: number) =>
    api.post('/geofences/check-location', { lat, lng }),
};

// Service Areas APIs
export const serviceAreasAPI = {
  getAll: () => api.get('/service-areas'),
};

// All entries (admin)
export const adminRevenueAPI = {
  getAllEntries: (status?: string) => {
    const params = status ? `?status=${status}` : '';
    return api.get(`/daily-revenue/all-entries${params}`);
  },
  approve: (id: string) => api.post(`/daily-revenue/${id}/approve`),
  reject: (id: string) => api.post(`/daily-revenue/${id}/reject`),
};

// All shifts (admin)
export const adminTimeTrackingAPI = {
  getAllShifts: (status?: string) => {
    const params = status ? `?approval_status=${status}` : '';
    return api.get(`/time-tracking/all-shifts${params}`);
  },
};

// Availability APIs
export const availabilityAPI = {
  getMy: () => api.get('/availability/my'),
  update: (data: any) => api.put('/availability/my', data),
};

// Time Off APIs
export const timeOffAPI = {
  request: (data: any) => api.post('/time-off/request', data),
  getMy: () => api.get('/time-off/my'),
};

// Chat APIs
export const chatAPI = {
  getRooms: () => api.get('/chat/rooms'),
  getMessages: (roomId: string) => api.get(`/chat/rooms/${roomId}/messages`),
  sendMessage: (roomId: string, content: string) =>
    api.post(`/chat/rooms/${roomId}/messages`, { content }),
};

// Training APIs
export const trainingAPI = {
  getModules: () => api.get('/training/modules'),
  getModule: (id: string) => api.get(`/training/modules/${id}`),
  trackProgress: (id: string, data: any) =>
    api.post(`/training/modules/${id}/progress`, data),
  submitQuiz: (id: string, answers: any) =>
    api.post(`/training/modules/${id}/quiz/submit`, answers),
};

// Offline APIs
export const offlineAPI = {
  sync: (data: any) => api.post('/offline/sync', data),
  getDataBundle: () => api.get('/offline/data-bundle'),
};

export default api;
