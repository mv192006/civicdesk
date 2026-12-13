import axios from 'axios';

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || '/api' });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('civicdesk_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// If the token expires, send the user back to login
api.interceptors.response.use(
  (res) => res,
  (err) => {
    const isAuthCall = err.config?.url?.includes('/auth/login') || err.config?.url?.includes('/auth/register');
    if (err.response?.status === 401 && !isAuthCall) {
      localStorage.removeItem('civicdesk_token');
      if (!window.location.pathname.startsWith('/login')) window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

// Turns any axios error into a readable message
export const errMsg = (e) =>
  e.response?.data?.message || (e.request && !e.response ? 'Cannot reach the server. Check that the API is running.' : e.message) || 'Something went wrong';

export default api;
