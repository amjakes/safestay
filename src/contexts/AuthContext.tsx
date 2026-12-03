import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { authApi, type LoginPayload, type SafeStayUser } from "../api/authApi";
import { apiError, TOKEN_KEY, USER_KEY } from "../api/axios";

interface AuthContextValue {
  user: SafeStayUser | null;
  loading: boolean;
  error: string;
  login: (payload: LoginPayload) => Promise<SafeStayUser>;
  logout: () => Promise<void>;
  clearError: () => void;
  /** Starts a session from a token issued by sign-up or an emailed code. */
  signInWithToken: (token: string) => Promise<SafeStayUser>;
  setUser: (user: SafeStayUser) => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SafeStayUser | null>(() => {
    const stored = localStorage.getItem(USER_KEY);
    if (!stored) return null;
    try {
      return JSON.parse(stored) as SafeStayUser;
    } catch {
      localStorage.removeItem(USER_KEY);
      return null;
    }
  });
  const [loading, setLoading] = useState(Boolean(localStorage.getItem(TOKEN_KEY)));
  const [error, setError] = useState("");

  const clear = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setUser(null);
    setLoading(false);
  }, []);

  useEffect(() => {
    const unauthorized = () => clear();
    window.addEventListener("safestay:unauthorized", unauthorized);
    if (localStorage.getItem(TOKEN_KEY)) {
      authApi
        .currentUser()
        .then((current) => {
          setUser(current);
          localStorage.setItem(USER_KEY, JSON.stringify(current));
        })
        .catch(clear)
        .finally(() => setLoading(false));
    }
    return () => window.removeEventListener("safestay:unauthorized", unauthorized);
  }, [clear]);

  const login = useCallback(async (payload: LoginPayload) => {
    setError("");
    try {
      const result = await authApi.login(payload);
      localStorage.setItem(TOKEN_KEY, result.token);
      const current = await authApi.currentUser();
      setUser(current);
      localStorage.setItem(USER_KEY, JSON.stringify(current));
      return current;
    } catch (failure) {
      const message = apiError(failure);
      setError(message);
      throw failure;
    }
  }, []);

  const signInWithToken = useCallback(async (token: string) => {
    localStorage.setItem(TOKEN_KEY, token);
    const current = await authApi.currentUser();
    setUser(current);
    localStorage.setItem(USER_KEY, JSON.stringify(current));
    return current;
  }, []);

  const replaceUser = useCallback((next: SafeStayUser) => {
    setUser(next);
    localStorage.setItem(USER_KEY, JSON.stringify(next));
  }, []);

  const logout = useCallback(async () => {
    try {
      if (localStorage.getItem(TOKEN_KEY)) await authApi.logout();
    } finally {
      clear();
    }
  }, [clear]);

  const value = useMemo(
    () => ({ user, loading, error, login, logout, clearError: () => setError(""), signInWithToken, setUser: replaceUser }),
    [user, loading, error, login, logout, signInWithToken, replaceUser],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
