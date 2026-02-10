// src/services/apiService.js
import { API_BASE_URL } from '../utils/constants.js';
import axios from 'axios';

// Helper function to get auth token
const getAuthToken = () => localStorage.getItem('token') || localStorage.getItem('authToken');

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
    'Cache-Control': 'no-cache, no-store, must-revalidate',
    'Pragma': 'no-cache',
    'Expires': '0',
  },
});


// Attach token to each request
api.interceptors.request.use(
  (config) => {
    const token = getAuthToken();
    if (token) config.headers['Authorization'] = `Bearer ${token}`;
    else delete config.headers['Authorization'];
    return config;
  },
  (error) => Promise.reject(error)
);

// Handle response errors globally (especially 401 Unauthorized)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Handle 401 Unauthorized errors (token expired or invalid)
    if (error.response?.status === 401) {
      const message = error.response?.data?.message || 'Token has expired. Please login again.';
      
      // Clear authentication data
      localStorage.removeItem('token');
      localStorage.removeItem('authToken');
      localStorage.removeItem('user');
      localStorage.removeItem('userRole');
      
      // Only redirect if we're not already on the login page
      if (window.location.pathname !== '/login') {
        // Use setTimeout to avoid navigation during render
        setTimeout(() => {
          window.location.href = '/login';
        }, 100);
      }
      
      // Return a rejected promise with a clear error message
      return Promise.reject(new Error(message));
    }
    
    // For other errors, just pass them through
    return Promise.reject(error);
  }
);

// Helper for API requests
const apiRequest = async (endpoint, options = {}) => {
  try {
    const { method = 'GET', body, headers, ...rest } = options;
    const config = {
      url: endpoint,
      method,
      headers: { ...(headers || {}) },
      ...(body ? { data: body } : {}),
      ...rest,
    };
    const response = await api(config);
    return response.data;
  } catch (error) {
    // Preserve the full error object with response data for better error handling
    const errorMessage = error.response?.data?.message || error.response?.data?.error || error.message || 'API request failed';
    console.error('API Error:', errorMessage);
    console.error('Full error:', error.response?.data || error);
    
    // Create an error object that preserves response data
    const apiError = new Error(errorMessage);
    apiError.response = error.response;
    throw apiError;
  }
};

// ================= AUTHENTICATION =================
export const authService = {
  async login(email, password) {
    const data = await apiRequest('/auth/login', {
      method: 'POST',
      body: { email, password },
    });

    if (data.token) {
      localStorage.setItem('token', data.token);
      localStorage.setItem('authToken', data.token); // Also store as authToken for compatibility
      localStorage.setItem('user', JSON.stringify(data.user));
    }
    return data;
  },

  async register(userData) {
    return await apiRequest('/auth/register', {
      method: 'POST',
      body: userData,
    });
  },

  logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('authToken');
    localStorage.removeItem('user');
    localStorage.removeItem('userRole');
    localStorage.removeItem('rememberedEmail');
    localStorage.removeItem('rememberMe');
    sessionStorage.removeItem('authToken');
  },

  getCurrentUser() {
    const user = localStorage.getItem('user');
    return user ? JSON.parse(user) : null;
  },
};

// ================= STUDENT SERVICES =================
export const studentService = {
  async getDashboard(studentId) {
    // Backend expects userId from JWT token, not URL param
    return await apiRequest('/student/dashboard');
  },

  async submitBiometric(studentId, type, data) {
    return await apiRequest('/auth/biometric', {
      method: 'POST',
      body: { type, data },
    });
  },

  async markAttendanceQR(studentId, qrCode, sessionId) {
    return await apiRequest('/student/attendance/qr', {
      method: 'POST',
      body: { studentId, qrCode, sessionId },
    });
  },

  async markOnlineAttendance(sessionId, data) {
    return await apiRequest('/student/attendance/online', {
      method: 'POST',
      body: { sessionId, ...data },
    });
  },

  async submitODRequest(requestData) {
    // Handle both object and individual parameters for compatibility
    let body;
    if (typeof requestData === 'object' && !Array.isArray(requestData)) {
      body = requestData;
    } else {
      // Legacy format: (studentId, date, reason, documentUrl)
      body = {
        studentId: requestData[0],
        date: requestData[1],
        reason: requestData[2],
        documentUrl: requestData[3],
      };
    }

    // If documentUrl is a File object, convert to FormData
    if (body.documentUrl instanceof File) {
      const formData = new FormData();
      formData.append('date', body.date);
      formData.append('reason', body.reason);
      formData.append('document', body.documentUrl);
      
      return await apiRequest('/student/od-request', {
        method: 'POST',
        body: formData,
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
    }

    return await apiRequest('/student/od-request', {
      method: 'POST',
      body,
    });
  },

  async getODRequests(studentId) {
    // Backend expects userId from JWT token, not URL param
    return await apiRequest('/student/od-requests');
  },
};

// ================= TEACHER SERVICES =================
export const teacherService = {
  async getDashboard(teacherId) {
    // Backend expects userId from JWT token, not URL param
    return await apiRequest('/teacher/dashboard');
  },

  async getSubjects() {
    // Backend expects userId from JWT token
    return await apiRequest('/teacher/subjects');
  },

  async getNotifications() {
    // Backend expects userId from JWT token
    return await apiRequest('/teacher/notifications');
  },

  async getStats() {
    // Backend expects userId from JWT token
    return await apiRequest('/teacher/dashboard'); // Dashboard includes stats
  },

  async getODRequests() {
    // Backend expects userId from JWT token
    return await apiRequest('/teacher/od-requests');
  },

  async startSession(teacherId, subjectCode, subjectName, type) {
    return await apiRequest('/teacher/session/start', {
      method: 'POST',
      body: { teacherId, subjectCode, subjectName, type },
    });
  },

  async endSession(sessionId) {
    return await apiRequest(`/teacher/session/${sessionId}/end`, {
      method: 'POST',
    });
  },

  async generateQRCodes(sessionId) {
    return await apiRequest(`/teacher/session/${sessionId}/qr-codes`, {
      method: 'POST',
      body: { sessionId },
    });
  },

  async getClassStudents(subjectCode) {
    return await apiRequest(`/teacher/subject/${subjectCode}/students`);
  },
};

// ================= ADMIN SERVICES =================
export const adminService = {
  async getStats() {
    return await apiRequest('/admin/stats');
  },

  async getUsers(role) {
    const query = role ? `?role=${role}` : '';
    return await apiRequest(`/admin/users${query}`);
  },

  async createUser(userData) {
    return await apiRequest('/admin/users', {
      method: 'POST',
      body: userData,
    });
  },

  async updateUser(userId, userData) {
    return await apiRequest(`/admin/users/${userId}`, {
      method: 'PUT',
      body: userData,
    });
  },

  async deleteUser(userId) {
    return await apiRequest(`/admin/users/${userId}`, {
      method: 'DELETE',
    });
  },

  async getODRequests() {
    return await apiRequest('/admin/od-requests');
  },

  async reviewODRequest(requestId, status, comments) {
    return await apiRequest(`/admin/od-requests/${requestId}/review`, {
      method: 'POST',
      body: { status, comments },
    });
  },
};

// ================= ANALYTICS SERVICES =================
export const analyticsService = {
  async getAttendanceAnalytics(filters = {}) {
    const query = new URLSearchParams(filters).toString();
    return await apiRequest(`/analytics/attendance?${query}`);
  },
};

// Default export for backward compatibility
export default {
  auth: authService,
  student: studentService,
  teacher: teacherService,
  admin: adminService,
  analytics: analyticsService,
};
