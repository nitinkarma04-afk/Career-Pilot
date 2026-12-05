import React, { createContext, useContext, useEffect, useCallback } from 'react';

export type ThemeMode = 'dark' | 'light';

interface ThemeContextType {
  theme: ThemeMode;
  toggleTheme: () => void;
  setTheme: (mode: ThemeMode) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

function applyDarkThemeToDom() {
  const root = document.documentElement;
  root.setAttribute('data-theme', 'dark');
  root.classList.remove('light');
  root.classList.add('dark');
  root.style.colorScheme = 'dark';
  root.style.backgroundColor = '#09090B';
}

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  useEffect(() => {
    applyDarkThemeToDom();
    try {
      localStorage.setItem('cp_theme', 'dark');
    } catch {
      // ignore
    }
  }, []);

  const setTheme = useCallback((_mode: ThemeMode) => {
    applyDarkThemeToDom();
  }, []);

  const toggleTheme = useCallback(() => {
    applyDarkThemeToDom();
  }, []);

  return (
    <ThemeContext.Provider value={{ theme: 'dark', toggleTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return ctx;
};
