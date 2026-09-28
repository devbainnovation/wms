import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { ENV } from '@/config/env.config';

/**
 * Global Axios Client configured with base URL, timeouts, and auth interceptors.
 */
export const apiClient = axios.create({
  baseURL: ENV.API_BASE_URL,
  timeout: ENV.API_TIMEOUT,
  headers: {
    'Accept': 'application/json',
    'Content-Type': 'application/json',
  },
});

/**
 * Request Interceptor: Automatically attaches Bearer Token from localStorage.
 */
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem(ENV.AUTH_TOKEN_KEY);
      if (token && config.headers) {
        config.headers.Authorization = `Bearer ${token.trim()}`;
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

/**
 * Response Interceptor: Handles token rotation (`x-new-token`) and 401 Unauthorized redirects.
 */
apiClient.interceptors.response.use(
  (response) => {
    // Check if backend rotated/refreshed token
    const newToken = response.headers['x-new-token'] || response.headers['X-New-Token'];
    if (newToken && typeof window !== 'undefined') {
      localStorage.setItem(ENV.AUTH_TOKEN_KEY, newToken);
    }
    return response;
  },
  (error: AxiosError) => {
    if (error.response?.status === 401) {
      if (typeof window !== 'undefined') {
        // Clear auth token and stored session
        localStorage.removeItem(ENV.AUTH_TOKEN_KEY);
        localStorage.removeItem(ENV.USER_SESSION_KEY);

        // Redirect to login if not already on the login page
        if (!window.location.pathname.startsWith('/login')) {
          window.location.href = '/login?session_expired=true';
        }
      }
    }
    return Promise.reject(error);
  }
);
