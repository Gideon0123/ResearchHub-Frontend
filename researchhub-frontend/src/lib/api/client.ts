import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";
import { tokenStore } from "@/lib/auth/token";

declare module "axios" {
  export interface AxiosRequestConfig {
    idempotent?: boolean;
    _retry?: boolean;
  }
  export interface InternalAxiosRequestConfig {
    idempotent?: boolean;
    _retry?: boolean;
  }
}

const baseURL =
  process.env.NEXT_PUBLIC_API_BASE_URL ??
  (process.env.NODE_ENV === "development" ? "http://localhost:8080" : "");
export const api = axios.create({
  baseURL,
  withCredentials: true,
  timeout: 30000,
  headers: { Accept: "application/json" },
});

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = tokenStore.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  if (config.idempotent && !config.headers["Idempotency-Key"]) {
    config.headers["Idempotency-Key"] = crypto.randomUUID();
  }
  const csrfHeader = process.env.NEXT_PUBLIC_CSRF_HEADER;
  const csrfCookie = process.env.NEXT_PUBLIC_CSRF_COOKIE;
  if (csrfHeader && csrfCookie && typeof document !== "undefined") {
    const match = document.cookie.split("; ").find(row => row.startsWith(`${csrfCookie}=`));
    if (match) config.headers[csrfHeader] = decodeURIComponent(match.split("=").slice(1).join("="));
  }
  return config;
});

let refreshPromise: Promise<string | null> | null = null;
api.interceptors.response.use(
  response => response,
  async (error: AxiosError) => {
    const original = error.config as InternalAxiosRequestConfig | undefined;
    const url = original?.url ?? "";
    if (
      error.response?.status === 401 &&
      original &&
      !original._retry &&
      !url.includes("/auth/login") &&
      !url.includes("/auth/refresh-token") &&
      !url.includes("/auth/register")
    ) {
      original._retry = true;
      try {
        refreshPromise ??= axios
          .post(`${baseURL}/auth/refresh-token`, {}, { withCredentials: true })
          .then(res => {
            const payload = res.data?.data?.authResponse?.accessToken;
            if (payload) tokenStore.set(payload);
            return payload ?? null;
          })
          .finally(() => {
            refreshPromise = null;
          });
        const token = await refreshPromise;
        if (token) {
          original.headers.Authorization = `Bearer ${token}`;
          return api(original);
        }
      } catch {
        tokenStore.clear();
        if (typeof window !== "undefined" && window.location.pathname.startsWith("/app")) {
          window.location.assign("/login?reason=session-expired");
        }
      }
    }
    return Promise.reject(error);
  },
);

export function unwrap<T>(payload: unknown): T {
  if (payload && typeof payload === "object" && "data" in payload) {
    return (payload as { data: T }).data;
  }
  return payload as T;
}
