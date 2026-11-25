import apiClient from "./apiClient";

export const signup = (name, email, password) =>
  apiClient.post("/auth/signup", { name, email, password }).then((res) => res.data);

export const login = (email, password) =>
  apiClient.post("/auth/login", { email, password }).then((res) => res.data);

export const logout = () =>
  apiClient.post("/auth/logout").then((res) => res.data);

export const refreshSession = () =>
  apiClient.post("/auth/refresh").then((res) => res.data);

export const getMe = () =>
  apiClient.get("/auth/me").then((res) => res.data);
