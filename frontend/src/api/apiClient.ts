import axios from 'axios';

// Default to Android Emulator localhost mapping if not provided via .env
const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://10.0.2.2:8000';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use(
  (config) => {
    // Add auth headers or other generic config here
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error(
      '[API Error]',
      error?.response?.config?.url,
      error?.response?.status,
      error?.response?.data || error.message
    );
    return Promise.reject(error);
  }
);
