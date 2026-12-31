import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';

const THEME_KEY = 'devbrief_theme';

export const THEMES = [
  {
    id: 'sage',
    label: 'Sage Green',
    description: 'Signature semi-green AI workspace',
    swatches: ['#285943', '#789B82', '#F6F5EF'],
  },
  {
    id: 'ocean',
    label: 'Ocean Blue',
    description: 'Crisp modern blue and cool slate',
    swatches: ['#1E3A8A', '#3B82F6', '#F4F7FB'],
  },
  {
    id: 'sand',
    label: 'Warm Sand',
    description: 'Editorial charcoal and warm cream',
    swatches: ['#5A4332', '#9B7B62', '#FAF6F0'],
  },
  {
    id: 'dark',
    label: 'Midnight',
    description: 'Low-glare dark workspace mode',
    swatches: ['#86B499', '#19261F', '#0E1512'],
  },
];

const VALID_IDS = new Set(THEMES.map((t) => t.id));

function loadInitialTheme() {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved && VALID_IDS.has(saved)) return saved;
  } catch {
    // ignore storage errors
  }
  return 'sage';
}

const ThemeContext = createContext({
  theme: 'sage',
  setTheme: () => {},
  themes: THEMES,
});

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(loadInitialTheme);

  const setTheme = useCallback((nextId) => {
    if (!VALID_IDS.has(nextId)) return;
    setThemeState(nextId);
    try {
      localStorage.setItem(THEME_KEY, nextId);
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  return (
    <ThemeContext.Provider value={{ theme, setTheme, themes: THEMES }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
