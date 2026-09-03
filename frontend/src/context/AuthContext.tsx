import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  apiRequest,
  clearStoredAuth,
  getStoredToken,
  getStoredUser,
  USER_STORAGE_KEY,
  TOKEN_STORAGE_KEY,
} from '../services/api';
import { AuthResponse, AuthUser } from '../types/auth';
import { ProfileUpdatePayload } from '../types/user';

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<AuthUser>;
  register: (username: string, email: string, password: string) => Promise<AuthUser>;
  logout: () => void;
  setUser: (user: AuthUser) => void;
  updateProfile: (payload: ProfileUpdatePayload) => Promise<AuthUser>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function persist(user: AuthUser, token: string): void {
  localStorage.setItem(TOKEN_STORAGE_KEY, token);
  localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const setUser = useCallback((next: AuthUser) => {
    setUserState(next);
    localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(next));
  }, []);

  useEffect(() => {
    const storedToken = getStoredToken();

    if (!storedToken) {
      setLoading(false);
      return;
    }

    const storedUser = getStoredUser();
    if (storedUser) {
      setUserState(storedUser);
    }

    let cancelled = false;
    apiRequest<{ user: AuthUser }>('/auth/me')
      .then((response) => {
        if (!cancelled) {
          setUserState(response.user);
          setToken(storedToken);
          localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(response.user));
        }
      })
      .catch((error: unknown) => {
        if (cancelled) {
          return;
        }
        if (error instanceof Error && 'status' in error) {
          const status = (error as { status: number }).status;
          if (status === 401 || status === 403) {
            clearStoredAuth();
            setUserState(null);
            setToken(null);
          }
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(
    async (email: string, password: string): Promise<AuthUser> => {
      const response = await apiRequest<AuthResponse>('/auth/login', {
        method: 'POST',
        body: { email, password },
      });
      setUserState(response.user);
      setToken(response.token);
      persist(response.user, response.token);
      return response.user;
    },
    []
  );

  const register = useCallback(
    async (username: string, email: string, password: string): Promise<AuthUser> => {
      const response = await apiRequest<AuthResponse>('/auth/register', {
        method: 'POST',
        body: { username, email, password },
      });
      setUserState(response.user);
      setToken(response.token);
      persist(response.user, response.token);
      return response.user;
    },
    []
  );

  const logout = useCallback((): void => {
    clearStoredAuth();
    setUserState(null);
    setToken(null);
  }, []);

  const updateProfile = useCallback(
    async (payload: ProfileUpdatePayload): Promise<AuthUser> => {
      const response = await apiRequest<{ user: AuthUser }>('/users/me', {
        method: 'PUT',
        body: payload,
      });
      setUser(response.user);
      return response.user;
    },
    [setUser]
  );

  const refreshUser = useCallback(async (): Promise<void> => {
    const response = await apiRequest<{ user: AuthUser }>('/auth/me');
    setUser(response.user);
  }, [setUser]);

  const value = useMemo(
    () => ({ user, token, loading, login, register, logout, setUser, updateProfile, refreshUser }),
    [user, token, loading, login, register, logout, setUser, updateProfile, refreshUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider.');
  }
  return context;
}
