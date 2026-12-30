import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { loginWithGoogleCredential } from '../api/auth';
import {
  apiGet,
  apiPost,
  clearToken,
  getToken,
  setOnUnauthorized,
  setToken,
} from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(getToken()));
  const [sessionExpired, setSessionExpired] = useState(false);

  useEffect(() => {
    setOnUnauthorized(() => {
      setUser(null);
      setSessionExpired(true);
    });
    return () => setOnUnauthorized(null);
  }, []);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      return;
    }

    let active = true;
    const controller = new AbortController();

    async function loadCurrentUser() {
      try {
        const me = await apiGet('/auth/me', { signal: controller.signal });
        if (active) {
          setUser(me);
        }
      } catch (err) {
        if (active && err?.name !== 'AbortError') {
          clearToken();
          setUser(null);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadCurrentUser();

    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  const login = useCallback(async (email, password) => {
    const data = await apiPost(
      '/auth/login',
      { email, password },
      { auth: false },
    );
    setToken(data.access_token);
    const me = await apiGet('/auth/me');
    setUser(me);
    setSessionExpired(false);
    return me;
  }, []);

  const loginWithGoogle = useCallback(async (credential, role) => {
    const data = await loginWithGoogleCredential(credential, role);
    setToken(data.access_token);
    const me = await apiGet('/auth/me');
    setUser(me);
    setSessionExpired(false);
    return me;
  }, []);

  const register = useCallback(
    async ({ email, password, role }) => {
      await apiPost(
        '/auth/register',
        { email, password, role },
        { auth: false },
      );
      return login(email, password);
    },
    [login],
  );

  const logout = useCallback(() => {
    clearToken();
    setUser(null);
    setSessionExpired(false);
  }, []);

  const clearSessionExpired = useCallback(() => {
    setSessionExpired(false);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        sessionExpired,
        clearSessionExpired,
        login,
        loginWithGoogle,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
