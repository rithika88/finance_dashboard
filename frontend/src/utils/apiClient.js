import axios from "axios";

export const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000/api";

const apiClient = axios.create({
  baseURL: API_URL,
  withCredentials: true,
});

let refreshPromise = null;

const AUTH_BYPASS_PATHS = ["/auth/login", "/auth/signup", "/auth/refresh", "/auth/logout"];

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const status = error.response?.status;
    const url = originalRequest?.url || "";

    const shouldSkipRefresh =
      status !== 401 ||
      !originalRequest ||
      originalRequest._retry ||
      AUTH_BYPASS_PATHS.some((path) => url.includes(path));

    if (shouldSkipRefresh) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    try {
      if (!refreshPromise) {
        refreshPromise = apiClient
          .post("/auth/refresh")
          .finally(() => {
            refreshPromise = null;
          });
      }
      await refreshPromise;
      return apiClient(originalRequest);
    } catch (refreshError) {
      window.dispatchEvent(new Event("moneta:auth-expired"));
      return Promise.reject(refreshError);
    }
  }
);

export default apiClient;

