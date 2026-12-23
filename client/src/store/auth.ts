import { create } from "zustand";
import { api, ApiRequestError, type User } from "../api/client";

/**
 * Auth token storage (Phase 1):
 * - Source of truth is in-memory Zustand state (token/user).
 * - A localStorage fallback is used so a refresh keeps the session on this device.
 * - No secrets are logged. Logout clears both memory and localStorage.
 * - Future phases can swap the persistence layer (e.g. more secure storage) behind this store.
 */
const TOKEN_KEY = "kongosa.token";

function readStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

function writeStoredToken(token: string | null) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // Ignore storage failures (private mode / blocked storage). Memory state still works.
  }
}

type AuthState = {
  token: string | null;
  user: User | null;
  status: "idle" | "loading" | "ready" | "error";
  error: string | null;
  hydrate: () => Promise<void>;
  login: (username: string, password: string) => Promise<void>;
  register: (username: string, displayName: string, password: string) => Promise<void>;
  logout: () => void;
  clearError: () => void;
};

export const useAuthStore = create<AuthState>((set, get) => ({
  token: null,
  user: null,
  status: "idle",
  error: null,

  hydrate: async () => {
    const token = readStoredToken();
    if (!token) {
      set({ token: null, user: null, status: "ready", error: null });
      return;
    }
    set({ status: "loading", error: null, token });
    try {
      const res = await api.me(token);
      set({ token, user: res.user, status: "ready", error: null });
    } catch (err) {
      writeStoredToken(null);
      const message =
        err instanceof ApiRequestError && err.status === 401
          ? null
          : err instanceof Error
            ? err.message
            : "Could not restore session";
      set({ token: null, user: null, status: "ready", error: message });
    }
  },

  login: async (username, password) => {
    set({ status: "loading", error: null });
    try {
      const res = await api.login({ username, password });
      writeStoredToken(res.token);
      set({ token: res.token, user: res.user, status: "ready", error: null });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not sign in";
      set({ status: "error", error: message });
      throw err;
    }
  },

  register: async (username, displayName, password) => {
    set({ status: "loading", error: null });
    try {
      const res = await api.register({ username, displayName, password });
      writeStoredToken(res.token);
      set({ token: res.token, user: res.user, status: "ready", error: null });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not create account";
      set({ status: "error", error: message });
      throw err;
    }
  },

  logout: () => {
    writeStoredToken(null);
    set({ token: null, user: null, status: "ready", error: null });
  },

  clearError: () => {
    if (get().error) set({ error: null, status: get().user ? "ready" : "idle" });
  },
}));
