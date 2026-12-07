import { createContext, useContext, useState, useEffect } from 'react';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() =>
    typeof localStorage !== 'undefined' ? localStorage.getItem('vlt_token') : null
  );
  const [loading, setLoading] = useState(true);

  // Fetch current user if token exists on boot
  useEffect(() => {
    async function loadUser() {
      const storedToken = localStorage.getItem('vlt_token');
      if (!storedToken) {
        setUser(null);
        setLoading(false);
        return;
      }

      try {
        const res = await fetch('/api/auth/me', {
          headers: {
            Authorization: `Bearer ${storedToken}`,
          },
        });

        if (res.ok) {
          const data = await res.json();
          setUser(data.user);
          setToken(storedToken);
          if (data.user?.language && typeof localStorage !== 'undefined' && !localStorage.getItem('vlt_lang')) {
            localStorage.setItem('vlt_lang', data.user.language);
            window.dispatchEvent(new CustomEvent('vlt:lang-sync', { detail: { lang: data.user.language } }));
          }
        } else {
          // Invalid or expired token
          localStorage.removeItem('vlt_token');
          setToken(null);
          setUser(null);
        }
      } catch (err) {
        console.error('Failed to authenticate stored session:', err);
      } finally {
        setLoading(false);
      }
    }

    loadUser();
  }, []);

  const parseAuthResponse = async (res, fallbackError) => {
    let data = {};
    try {
      data = await res.json();
    } catch {
      throw new Error(
        res.status >= 500
          ? 'Backend server is unreachable. Please make sure the server is running on port 3001.'
          : fallbackError
      );
    }

    if (!res.ok) {
      throw new Error(data.error || fallbackError);
    }
    return data;
  };

  const login = async (identifier, password) => {
    let res;
    try {
      res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, password }),
      });
    } catch {
      throw new Error('Unable to connect to the server. Make sure the backend is running.');
    }

    const data = await parseAuthResponse(res, 'Failed to sign in');
    localStorage.setItem('vlt_token', data.token);
    setToken(data.token);
    setUser(data.user);
    if (data.user?.language && typeof localStorage !== 'undefined' && !localStorage.getItem('vlt_lang')) {
      localStorage.setItem('vlt_lang', data.user.language);
      window.dispatchEvent(new CustomEvent('vlt:lang-sync', { detail: { lang: data.user.language } }));
    }
    return data.user;
  };

  const register = async (userData) => {
    let res;
    try {
      res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(userData),
      });
    } catch {
      throw new Error('Unable to connect to the server. Make sure the backend is running.');
    }

    const data = await parseAuthResponse(res, 'Registration failed');
    localStorage.setItem('vlt_token', data.token);
    setToken(data.token);
    setUser(data.user);
    if (data.user?.language && typeof localStorage !== 'undefined') {
      localStorage.setItem('vlt_lang', data.user.language);
      window.dispatchEvent(new CustomEvent('vlt:lang-sync', { detail: { lang: data.user.language } }));
    }
    return data.user;
  };

  const updateProfile = async (profileData) => {
    if (!token) throw new Error('Not authenticated');

    const res = await fetch('/api/profile', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(profileData),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Failed to update profile');
    }

    setUser(data.user);
    return data;
  };

  const logout = () => {
    localStorage.removeItem('vlt_token');
    setToken(null);
    setUser(null);
  };

  const value = {
    user,
    token,
    loading,
    isAuthenticated: !!user,
    login,
    register,
    updateProfile,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

