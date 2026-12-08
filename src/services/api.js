import axios from 'axios';

// Centralized Axios instance for Django REST Framework backend with JWT authentication
const api = axios.create({
  baseURL: (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_BASE_URL) || 'http://127.0.0.1:8000/api',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000,
});

const isOfflineMockToken = (token) => {
  if (!token || typeof token !== 'string') return false;
  if (token.startsWith('jwt_token_') || token.startsWith('demo_')) return true;
  const parts = token.split('.');
  if (parts.length === 3) {
    try {
      return atob(parts[2]).startsWith('jwt_sig_');
    } catch {
      return false;
    }
  }
  return false;
};

// Request interceptor to attach real JWT Bearer tokens (skips local offline mock tokens)
api.interceptors.request.use(
  (config) => {
    try {
      const token = typeof localStorage !== 'undefined' ? localStorage.getItem('eshopper_token') : null;
      if (token && !isOfflineMockToken(token)) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch {
      // Ignore localStorage access errors
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: automatically handles JWT refresh on 401
let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response && error.response.status === 401 && !originalRequest._retry) {
      const refreshToken = typeof localStorage !== 'undefined' ? localStorage.getItem('eshopper_refresh_token') : null;

      // Do not try to refresh on login/register endpoints themselves or when no refresh token exists
      if (originalRequest.url?.includes('/auth/login') || originalRequest.url?.includes('/auth/register') || !refreshToken) {
        try {
          localStorage.removeItem('eshopper_token');
          localStorage.removeItem('eshopper_refresh_token');
        } catch {
          // Ignore storage errors
        }
        return Promise.reject(error);
      }

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            return api(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const res = await axios.post(
          `${api.defaults.baseURL}/auth/token/refresh/`,
          { refresh: refreshToken },
          { headers: { 'Content-Type': 'application/json' } }
        );

        const newAccessToken = res.data?.data?.access || res.data?.data?.token;
        if (newAccessToken) {
          localStorage.setItem('eshopper_token', newAccessToken);
          if (res.data?.data?.refresh) {
            localStorage.setItem('eshopper_refresh_token', res.data.data.refresh);
          }
          api.defaults.headers.common.Authorization = `Bearer ${newAccessToken}`;
          processQueue(null, newAccessToken);
          originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
          return api(originalRequest);
        }
      } catch (refreshErr) {
        processQueue(refreshErr, null);
        try {
          localStorage.removeItem('eshopper_token');
          localStorage.removeItem('eshopper_refresh_token');
          localStorage.removeItem('eshopper_user');
        } catch {
          // Ignore storage errors
        }
        return Promise.reject(refreshErr);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

export default api;

