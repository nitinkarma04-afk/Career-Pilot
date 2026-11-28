import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';
import { User, StudentProfile } from '../types';

interface RegisterParams {
  name: string;
  email: string;
  password: string;
  passwordConfirm?: string;
  termsAccepted?: boolean;
  targetRole?: string;
}

interface AuthContextType {
  user: User | null;
  profile: StudentProfile | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<any>;
  register: (
    nameOrParams: string | RegisterParams,
    email?: string,
    password?: string,
    targetRole?: string
  ) => Promise<any>;
  logout: () => void;
  refreshProfile: () => Promise<void>;
  updateUser: (userData: Partial<User>) => void;
  updateProfile: (profileData: Partial<StudentProfile>) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('cp_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('cp_token'));
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    const initAuth = async () => {
      if (token) {
        try {
          const res = await api.get('/auth/me');
          if (res.data.success) {
            setUser(res.data.user);
            setProfile(res.data.profile);
            localStorage.setItem('cp_user', JSON.stringify(res.data.user));
          }
        } catch (err) {
          console.error('Auth verification failed:', err);
          logout();
        }
      }
      setIsLoading(false);
    };

    initAuth();
  }, [token]);

  const refreshProfile = async () => {
    if (!token) return;
    try {
      const res = await api.get('/profile');
      if (res.data.success) {
        setProfile(res.data.profile);
      }
    } catch (err) {
      console.error('Failed to refresh profile:', err);
    }
  };

  const updateUser = (userData: Partial<User>) => {
    setUser((prev) => {
      if (!prev) return null;
      const updated = { ...prev, ...userData };
      localStorage.setItem('cp_user', JSON.stringify(updated));
      return updated;
    });
  };

  const updateProfile = (profileData: Partial<StudentProfile>) => {
    setProfile((prev) => {
      if (!prev) return profileData as StudentProfile;
      return { ...prev, ...profileData };
    });
  };

  const login = async (email: string, password: string) => {
    const res = await api.post('/auth/login', { email, password });
    if (res.data.success) {
      setToken(res.data.token);
      setUser(res.data.user);
      localStorage.setItem('cp_token', res.data.token);
      localStorage.setItem('cp_user', JSON.stringify(res.data.user));
      if (res.data.profile) {
        setProfile(res.data.profile);
      } else {
        await refreshProfile();
      }
      return res.data;
    }
    return res.data;
  };

  const register = async (
    nameOrParams: string | RegisterParams,
    email?: string,
    password?: string,
    targetRole?: string
  ) => {
    let payload: any;
    if (typeof nameOrParams === 'object') {
      payload = nameOrParams;
    } else {
      payload = {
        name: nameOrParams,
        email,
        password,
        targetRole
      };
    }

    const res = await api.post('/auth/register', payload);
    if (res.data.success) {
      setToken(res.data.token);
      setUser(res.data.user);
      localStorage.setItem('cp_token', res.data.token);
      localStorage.setItem('cp_user', JSON.stringify(res.data.user));
      if (res.data.profile) {
        setProfile(res.data.profile);
      }
      return res.data;
    }
    return res.data;
  };

  const logout = () => {
    api.post('/auth/logout').catch(() => {});
    setToken(null);
    setUser(null);
    setProfile(null);
    localStorage.removeItem('cp_token');
    localStorage.removeItem('cp_user');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        token,
        isAuthenticated: !!token && !!user,
        isLoading,
        login,
        register,
        logout,
        refreshProfile,
        updateUser,
        updateProfile
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
