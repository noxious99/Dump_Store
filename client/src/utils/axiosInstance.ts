import axios, { AxiosError } from "axios";
import { ApiError } from "./apiError";

// No default Content-Type: axios sets application/json for object payloads
// and multipart/form-data (with boundary) for FormData automatically.
const axiosInstance = axios.create({
  baseURL: import.meta.env.VITE_BACKEND_URL,
});

// The app registers what "signed out by the server" means. A callback instead
// of importing the store keeps this file free of a circular import.
let onUnauthorized: (() => void) | null = null;
export const setUnauthorizedHandler = (handler: () => void) => {
  onUnauthorized = handler;
};

// Attach auth token to every request
axiosInstance.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("ACCESS_TOKEN");
    if (token) {
      config.headers["x-auth-token"] = `${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

axiosInstance.interceptors.response.use(
  (response) => response,
  (error: AxiosError<{ msg?: string; message?: string }>) => {
    if (!error.response) {
      return Promise.reject(new ApiError("Can't reach the server. Check your connection and try again."));
    }
    const { status, data } = error.response;
    // A 401 on a request that carried a token means the session has ended
    if (status === 401 && localStorage.getItem("ACCESS_TOKEN")) onUnauthorized?.();
    return Promise.reject(new ApiError(data?.msg || data?.message || "Something went wrong", status));
  }
);
export default axiosInstance;
