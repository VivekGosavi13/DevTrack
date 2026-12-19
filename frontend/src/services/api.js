import axios from 'axios';

export const UNAUTHORIZED_EVENT = 'devtrack:unauthorized';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
  timeout: 20000,
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const data = error.response?.data;
    const url = error.config?.url || '';

    // The boot-time session check is expected to fail for signed-out visitors.
    const isSessionProbe = url.includes('/auth/me');
    if (status === 401 && !isSessionProbe) {
      window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
    }

    const message =
      data?.message ||
      (error.code === 'ECONNABORTED'
        ? 'The server took too long to respond'
        : error.message === 'Network Error'
          ? 'Cannot reach the API. Is the backend running on port 5000?'
          : 'Something went wrong');

    return Promise.reject(Object.assign(error, { message, fieldErrors: data?.errors || [], status }));
  }
);

export default api;
