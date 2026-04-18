import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { apiRequest } from '../api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(localStorage.getItem('mdp_token'));
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('mdp_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [loading, setLoading] = useState(Boolean(token));

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }

    apiRequest('/auth/me', { token })
      .then((data) => setUser(data.user))
      .catch(() => logout())
      .finally(() => setLoading(false));
  }, [token]);

  async function login(credentials) {
    const data = await apiRequest('/auth/login', { method: 'POST', body: credentials });
    setToken(data.token);
    setUser(data.user);
    localStorage.setItem('mdp_token', data.token);
    localStorage.setItem('mdp_user', JSON.stringify(data.user));
  }

  function logout() {
    setToken(null);
    setUser(null);
    localStorage.removeItem('mdp_token');
    localStorage.removeItem('mdp_user');
  }

  const value = useMemo(
    () => ({ token, user, login, logout, loading, setUser }),
    [token, user, loading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth deve ser usado dentro de AuthProvider');
  return context;
}
