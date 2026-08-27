import React, { createContext, useContext, useState, useEffect, useTransition } from 'react';
import { User } from '../types.js';
import { api } from '../api.js';
import { translations, Language } from '../translations.js';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  isEmployee: boolean;
  language: Language;
  t: typeof translations.ar;
  setLanguage: (lang: Language) => void;
  login: (email: string, pass: string) => Promise<void>;
  logout: () => void;
  acceptInvite: (token: string, pass: string) => Promise<void>;
  isSyncingMail: boolean;
  triggerMailSync: () => Promise<{ success: boolean; syncedCount: number; unmatchedCount: number }>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(api.getToken());
  const [language, setLangState] = useState<Language>(() => {
    const saved = localStorage.getItem('suleimanmail_lang');
    return (saved === 'en' ? 'en' : 'ar') as Language;
  });
  const [isSyncingMail, setIsSyncingMail] = useState(false);
  const [, startTransition] = useTransition();

  const setLanguage = (lang: Language) => {
    setLangState(lang);
    localStorage.setItem('suleimanmail_lang', lang);
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
    if (lang === 'ar') {
      document.body.className = "bg-slate-50 text-slate-900 antialiased selection:bg-blue-600 selection:text-white font-['Cairo',sans-serif]";
    } else {
      document.body.className = "bg-slate-50 text-slate-900 antialiased selection:bg-blue-600 selection:text-white font-['Plus_Jakarta_Sans',sans-serif]";
    }
  };

  useEffect(() => {
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = language;
    if (language === 'ar') {
      document.body.className = "bg-slate-50 text-slate-900 antialiased selection:bg-blue-600 selection:text-white font-['Cairo',sans-serif]";
    } else {
      document.body.className = "bg-slate-50 text-slate-900 antialiased selection:bg-blue-600 selection:text-white font-['Plus_Jakarta_Sans',sans-serif]";
    }
  }, [language]);

  const refreshUser = async () => {
    if (api.getToken()) {
      try {
        const res = await api.getMe();
        setUser(res.user);
      } catch (err) {
        console.error('Session verify failed:', err);
        api.setToken(null);
        setToken(null);
        setUser(null);
      }
    }
  };

  useEffect(() => {
    refreshUser();
  }, []);

  const login = async (email: string, pass: string) => {
    const res = await api.login(email, pass);
    startTransition(() => {
      setToken(res.token);
      setUser(res.user);
    });
  };

  const logout = () => {
    api.setToken(null);
    setToken(null);
    setUser(null);
  };

  const acceptInvite = async (invToken: string, pass: string) => {
    const res = await api.acceptInvite(invToken, pass);
    startTransition(() => {
      setToken(res.token);
      setUser(res.user);
    });
  };

  const triggerMailSync = async () => {
    setIsSyncingMail(true);
    try {
      const res = await api.syncEmail();
      return res;
    } finally {
      setIsSyncingMail(false);
    }
  };

  const t = translations[language];
  const isAdmin = user?.role === 'admin' || user?.role === 'super_admin';
  const isSuperAdmin = user?.role === 'super_admin';
  const isEmployee = user?.role === 'employee';

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(user),
        isAdmin,
        isSuperAdmin,
        isEmployee,
        language,
        t,
        setLanguage,
        login,
        logout,
        acceptInvite,
        isSyncingMail,
        triggerMailSync,
        refreshUser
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
