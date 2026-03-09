import axios, { AxiosInstance, InternalAxiosRequestConfig } from 'axios';
import { storage } from '../utils/storage';

const API_BASE_URL = 'https://crm-mobile-build.preview.emergentagent.com/api';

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
    if (error.response?.status === 401) {
      await storage.removeItem('auth_token');
    }
    return Promise.reject(error);
  }
);

// Auth APIs
export const authAPI = {
  login: (login_id: string, password: string) =>
    api.post('/auth/login', { login_id, password }),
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
  getMySchedule: () => api.get('/schedules/my-schedule'),
};

// Tasks APIs
export const tasksAPI = {
  getAll: () => api.get('/tasks'),
  update: (id: string, data: any) => api.patch(`/tasks/${id}`, data),
  acknowledge: (id: string) => api.patch(`/tasks/${id}/acknowledge`),
};

// Tips APIs
export const tipsAPI = {
  getMyDashboard: () => api.get('/tips/my-tips-dashboard'),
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
  sendLocation: (data: { latitude: number; longitude: number; accuracy?: number; speed?: number }) =>
    api.post('/live-tracking/location', data),
  batchLocations: (locations: any[]) =>
    api.post('/live-tracking/batch-locations', { locations }),
};

// Reports APIs
export const reportsAPI = {
  getOverview: () => api.get('/reports/overview'),
};

// Availability APIs
export const availabilityAPI = {
  getMy: () => api.get('/availability/my'),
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
