/**
 * API Service
 * Axios instance with Firebase auth token injection
 */

import axios from "axios";
import { auth } from "../config/firebase";

const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || "http://localhost:5000/api",
  timeout: 30000,
});

// Inject Firebase ID token on every request
api.interceptors.request.use(async (config) => {
  const user = auth.currentUser;
  if (user) {
    const token = await user.getIdToken();
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Global error handler
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const serverError = error.response?.data;
    const message = serverError?.error || error.message || "Request failed";
    const details = serverError?.details;
    return Promise.reject(
      new Error(details ? `${message} (${details})` : message),
    );
  },
);

export default api;
