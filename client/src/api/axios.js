import axios from 'axios';
import toast from 'react-hot-toast';

const baseURL = import.meta.env.VITE_API_URL || '/api';

// Keep access token strictly in memory (never localStorage or sessionStorage)
let accessToken = null;

export const getAccessToken = () => accessToken;

export const setAccessToken = (token) => {
  accessToken = token || null;
};

export const clearAccessToken = () => {
  accessToken = null;
};

// Callback registered by AuthContext to clear user state & query cache on expired session
let sessionExpiredHandler = null;

export const registerSessionExpiredHandler = (handler) => {
  sessionExpiredHandler = handler;
  return () => {
    if (sessionExpiredHandler === handler) {
      sessionExpiredHandler = null;
    }
  };
};

/**
 * Extract a user-friendly error message from an Axios/API error response.
 */
export const getErrorMessage = (error, fallback = 'Something went wrong. Please try again.') => {
  if (!error) return fallback;
  const apiMessage = error.response?.data?.message;
  if (typeof apiMessage === 'string' && apiMessage.trim().length > 0) {
    return apiMessage;
  }
  if (typeof error.message === 'string' && error.message.trim().length > 0) {
    if (error.message === 'Network Error') {
      return 'Unable to reach the server. Please check your connection.';
    }
    return error.message;
  }
  return fallback;
};

const api = axios.create({
  baseURL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Single in-flight refresh promise shared across concurrent 401s and initial bootstrap
let refreshPromise = null;

/**
 * Call POST /auth/refresh once for any concurrent callers and store the new access token.
 */
export const refreshAccessToken = () => {
  if (!refreshPromise) {
    refreshPromise = api
      .post('/auth/refresh')
      .then((res) => {
        const nextToken = res.data?.accessToken;
        if (!nextToken) {
          throw new Error('Missing access token in refresh response');
        }
        setAccessToken(nextToken);
        return nextToken;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
};

const AUTH_EXCLUDED_PATHS = ['/auth/login', '/auth/register', '/auth/refresh'];

const isAuthExcludedRequest = (url = '') => {
  return AUTH_EXCLUDED_PATHS.some((path) => url.includes(path));
};

// Track whether a session-expired notice was already dispatched for the current failure wave
let handlingSessionExpiry = false;

const handleSessionExpired = () => {
  clearAccessToken();

  if (handlingSessionExpiry) return;
  handlingSessionExpiry = true;

  toast.error('Session expired', { id: 'session-expired' });

  if (sessionExpiredHandler) {
    sessionExpiredHandler();
  } else if (window.location.pathname !== '/login') {
    window.location.assign('/login');
  }

  setTimeout(() => {
    handlingSessionExpiry = false;
  }, 1500);
};

// Attach Bearer token to outgoing requests when available
api.interceptors.request.use(
  (config) => {
    const token = getAccessToken();
    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Intercept 401 responses to perform silent token refresh & retry
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const status = error.response?.status;

    if (
      status !== 401 ||
      !originalRequest ||
      originalRequest._retry ||
      isAuthExcludedRequest(originalRequest.url)
    ) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    try {
      const newToken = await refreshAccessToken();
      originalRequest.headers = originalRequest.headers || {};
      originalRequest.headers.Authorization = `Bearer ${newToken}`;
      return api(originalRequest);
    } catch (refreshError) {
      handleSessionExpired();
      return Promise.reject(refreshError);
    }
  }
);

export default api;
