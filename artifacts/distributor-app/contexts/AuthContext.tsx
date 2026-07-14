import AsyncStorage from '@react-native-async-storage/async-storage';
import { setAuthTokenGetter } from '@workspace/api-client-react';
import { createContext, useContext, useEffect, useState, ReactNode } from 'react';

const TOKEN_KEY = 'ninsa_token';

interface AuthContextValue {
  token: string | null;
  isAuthLoading: boolean;
  saveToken: (token: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  token: null,
  isAuthLoading: true,
  saveToken: async () => {},
  logout: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);

  useEffect(() => {
    AsyncStorage.getItem(TOKEN_KEY)
      .then(t => setToken(t))
      .finally(() => setIsAuthLoading(false));
  }, []);

  useEffect(() => {
    // Capture the token in a closure so the getter always returns the current value
    const captured = token;
    setAuthTokenGetter(captured ? () => captured : null);
  }, [token]);

  const saveToken = async (t: string) => {
    await AsyncStorage.setItem(TOKEN_KEY, t);
    setToken(t);
  };

  const logout = async () => {
    await AsyncStorage.removeItem(TOKEN_KEY);
    setAuthTokenGetter(null);
    setToken(null);
  };

  return (
    <AuthContext.Provider value={{ token, isAuthLoading, saveToken, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
