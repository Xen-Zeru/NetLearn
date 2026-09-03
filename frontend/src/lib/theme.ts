import { useCallback, useEffect, useState } from 'react';

export type Theme = 'dark' | 'light';

const THEME_KEY = 'netlearn_theme';

export function getInitialTheme(): Theme {
  if (typeof window === 'undefined') {
    return 'dark';
  }
  return window.localStorage.getItem(THEME_KEY) === 'light' ? 'light' : 'dark';
}

/**
 * Theme hook. Dark is the default; the chosen theme is persisted in
 * localStorage and applied as a `light` class on <html>.
 */
export function useTheme() {
  const [theme, setTheme] = useState<Theme>(getInitialTheme);

  useEffect(() => {
    document.documentElement.classList.toggle('light', theme === 'light');
    window.localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  const toggle = useCallback(() => {
    setTheme((current) => (current === 'dark' ? 'light' : 'dark'));
  }, []);

  return { theme, toggle };
}
