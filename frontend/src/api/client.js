import axios from "axios";

/** Backend origin only — no trailing slash (axios joins paths like `/api/...`). */
function normalizeApiBase(url) {
  return String(url || "")
    .trim()
    .replace(/\/+$/, "");
}

/** Env wins; in dev, empty env → direct backend on localhost. */
function resolveApiBase() {
  const fromEnv = normalizeApiBase(import.meta.env.VITE_API_URL);
  if (fromEnv) return fromEnv;
  if (import.meta.env.DEV) return "http://localhost:5000";
  return "";
}

const bakedBase = resolveApiBase();

export const api = axios.create({
  baseURL: bakedBase,
  withCredentials: true,
});

/** Resolved backend origin, or "" if not configured. */
export function getApiBaseURL() {
  return normalizeApiBase(api.defaults.baseURL || "");
}

const TOKEN_KEY = "accessToken";

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export function setAuthHeader(token) {
  if (token) {
    api.defaults.headers.common.Authorization = `Bearer ${token}`;
  } else {
    delete api.defaults.headers.common.Authorization;
  }
}

let refreshPromise = null;

async function refreshAccessToken() {
  if (!refreshPromise) {
    refreshPromise = api
      .post("/api/auth/refresh")
      .then((res) => {
        const t = res.data?.accessToken;
        if (t) {
          setStoredToken(t);
          setAuthHeader(t);
        }
        return t;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

api.interceptors.response.use(
  (r) => r,
  async (err) => {
    const original = err.config;
    if (err.response?.status === 401 && original && !original._retry && !original.url?.includes("/api/auth/refresh")) {
      original._retry = true;
      try {
        await refreshAccessToken();
        return api(original);
      } catch {
        setStoredToken(null);
        setAuthHeader(null);
      }
    }
    return Promise.reject(err);
  }
);

export { refreshAccessToken };
