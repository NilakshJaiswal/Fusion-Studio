import axios from 'axios';

const ACCESS_TOKEN_KEY = 'afs_access_token';

export const tokenStore = {
  get: () => localStorage.getItem(ACCESS_TOKEN_KEY),
  set: (t) => localStorage.setItem(ACCESS_TOKEN_KEY, t),
  clear: () => localStorage.removeItem(ACCESS_TOKEN_KEY),
};

const API_BASE = import.meta.env.VITE_API_URL || '';

const api = axios.create({
  baseURL: API_BASE ? `${API_BASE}/api` : '/api',
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  const token = tokenStore.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

let isRefreshing = false;
let waiters = [];

const onRefreshed = (newToken) => {
  waiters.forEach((cb) => cb(newToken));
  waiters = [];
};
const queueRequest = (cb) => { waiters.push(cb); };

let onAuthFailure = () => {};
export const setAuthFailureHandler = (fn) => { onAuthFailure = fn; };

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    const isAuthEndpoint = original?.url?.includes('/auth/refresh');

    if (error.response?.status !== 401 || original?._retried || isAuthEndpoint) {
      return Promise.reject(error);
    }

    original._retried = true;

    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        queueRequest((newToken) => {
          if (!newToken) return reject(error);
          original.headers.Authorization = `Bearer ${newToken}`;
          resolve(api(original));
        });
      });
    }

    isRefreshing = true;

    try {
      const { data } = await axios.post(`${API_BASE}/api/auth/refresh`, {}, { withCredentials: true });
      const newToken = data.accessToken;
      tokenStore.set(newToken);
      onRefreshed(newToken);
      original.headers.Authorization = `Bearer ${newToken}`;
      return api(original);
    } catch (refreshError) {
      onRefreshed(null);
      tokenStore.clear();
      onAuthFailure();
      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  }
);

export default api;
