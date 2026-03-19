import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || '/api';

const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' }
});

// Attach token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Handle 401s globally
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

// Auth
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  getMe: () => api.get('/auth/me'),
  updateProfile: (data) => api.put('/auth/profile', data),
  changePassword: (data) => api.put('/auth/password', data),
};

// Waste
export const wasteAPI = {
  createRequest: (data) => api.post('/waste/request', data),
  getMyRequests: (params) => api.get('/waste/my-requests', { params }),
  getAvailableRequests: (params) => api.get('/waste/available', { params }),
  getCollectorRequests: (params) => api.get('/waste/collector-requests', { params }),
  acceptRequest: (id) => api.put(`/waste/${id}/accept`),
  updateStatus: (id, data) => api.put(`/waste/${id}/status`, data),
  ratePickup: (id, data) => api.put(`/waste/${id}/rate`, data),
  getRequest: (id) => api.get(`/waste/${id}`),
};

// Carbon
export const carbonAPI = {
  logCarbon: (data) => api.post('/carbon/log', data),
  getHistory: (params) => api.get('/carbon/history', { params }),
  getStats: () => api.get('/carbon/stats'),
};

// AQI
export const aqiAPI = {
  getByCity: (city) => api.get(`/aqi/city/${encodeURIComponent(city)}`),
  getByGeo: (lat, lng) => api.get('/aqi/geo', { params: { lat, lng } }),
};

// Chat
export const chatAPI = {
  sendMessage: (message) => api.post('/chat/message', { message }),
  getHistory: (limit) => api.get('/chat/history', { params: { limit } }),
  clearHistory: () => api.delete('/chat/history'),
};

// Game
export const gameAPI = {
  getState: () => api.get('/game/state'),
  completeChallenge: (id) => api.post(`/game/challenge/${id}/complete`),
  updateProgress: (id, progress) => api.put(`/game/challenge/${id}/progress`, { progress }),
  getLeaderboard: () => api.get('/game/leaderboard'),
};

// Admin
export const adminAPI = {
  getAnalytics: () => api.get('/admin/analytics'),
  getUsers: (params) => api.get('/admin/users', { params }),
  approveCollector: (id, isApproved) => api.put(`/admin/collectors/${id}/approval`, { isApproved }),
  toggleUserStatus: (id) => api.put(`/admin/users/${id}/status`),
  getWasteRequests: (params) => api.get('/admin/waste-requests', { params }),
  createAnnouncement: (data) => api.post('/admin/announcements', data),
  getAnnouncements: () => api.get('/admin/announcements'),
};

// Collector
export const collectorAPI = {
  updateAvailability: (data) => api.put('/collector/availability', data),
  updateLocation: (data) => api.put('/collector/location', data),
  getStats: () => api.get('/collector/stats'),
};

// Reports
export const reportsAPI = {
  getSummary: (params) => api.get('/reports/summary', { params }),
  downloadMonthly: (params) => api.get('/reports/monthly', { params, responseType: 'blob' }),
};

// Notifications
export const notificationsAPI = {
  getAll: (params) => api.get('/notifications', { params }),
  markAsRead: (id) => api.put(`/notifications/${id}/read`),
  markAllAsRead: () => api.put('/notifications/read-all'),
  delete: (id) => api.delete(`/notifications/${id}`),
};

export default api;
