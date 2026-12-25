'use client';

import { createContext, useCallback, useEffect, useState, type ReactNode } from 'react';

export type Theme = 'dark' | 'light';

import { THEME_KEY, THEME_INIT } from '../lib/theme-init';
export { THEME_KEY, THEME_INIT };

type ThemeContextValue = {
  theme: Theme;
  setTheme: (theme: Theme) => void;
};

const ThemeContext = createContext<ThemeContextValue>({ theme: 'dark', setTheme: () => {} });

function apply(theme: Theme) {
  const root = document.documentElement;
  root.classList.remove('light');
  root.classList.remove('dark');
  root.classList.add(theme);
  root.style.colorScheme = theme;
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {}
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>('dark');

  useEffect(() => {
    let stored: string | null = null;
    try {
      stored = localStorage.getItem(THEME_KEY);
    } catch {}
    const initial: Theme =
      stored === 'light' || stored === 'dark'
        ? stored
        : document.documentElement.classList.contains('light')
          ? 'light'
          : 'dark';
    setThemeState(initial);
    // Christmas mode is dark only: never paint the light theme on top of it,
    // and never write the stored choice while it is on
    if (document.documentElement.getAttribute('data-xmas') === '1') {
      document.documentElement.classList.remove('light');
      document.documentElement.classList.add('dark');
      document.documentElement.style.colorScheme = 'dark';
      return;
    }
    document.documentElement.classList.toggle('light', initial === 'light');
    document.documentElement.style.colorScheme = initial;
  }, []);

  const setTheme = useCallback((next: Theme) => {
    apply(next);
    setThemeState(next);
  }, []);

  return <ThemeContext.Provider value={{ theme, setTheme }}>{children}</ThemeContext.Provider>;
}
