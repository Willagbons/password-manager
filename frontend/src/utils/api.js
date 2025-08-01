import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000,
});

// Request interceptor
api.interceptors.request.use(
  (config) => {
    // Add any auth headers if needed
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor
api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    if (error.response?.status === 500) {
      console.error('Server error:', error.response.data);
    }
    return Promise.reject(error);
  }
);

// Password manager specific API functions
export const passwordAPI = {
  // Get all passwords
  getPasswords: () => api.get('/api/passwords'),
  
  // Add new password
  addPassword: (passwordData) => api.post('/api/passwords', passwordData),
  
  // Update password
  updatePassword: (id, passwordData) => api.put(`/api/passwords/${id}`, passwordData),
  
  // Delete password
  deletePassword: (id) => api.delete(`/api/passwords/${id}`),
  
  // Get decrypted password
  getDecryptedPassword: (id, masterPassword) => 
    api.post(`/api/passwords/${id}/decrypt`, { masterPassword }),
  
  // Generate password
  generatePassword: (options) => api.post('/api/generate', options),
};

export const authAPI = {
  // Initialize master password
  initMasterPassword: (password) => api.post('/api/init', { masterPassword: password }),
  
  // Verify master password
  verifyMasterPassword: (password) => api.post('/api/verify', { masterPassword: password }),
  
  // Health check
  healthCheck: () => api.get('/api/health'),
}; 