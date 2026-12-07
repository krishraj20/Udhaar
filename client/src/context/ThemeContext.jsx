import { createContext, useContext, useState, useEffect, useCallback } from 'react';

export const ThemeContext = createContext({
  theme: 'light',
  palette: 'pastel',
  setTheme: () => {},
  setPalette: () => {},
  toggleTheme: () => {},
});

const VALID_THEMES = ['light', 'dark'];
const VALID_PALETTES = ['pastel', 'mono', 'ocean', 'sage'];

function readPref(key, allowed, fallback) {
  try {
    const val = typeof localStorage !== 'undefined' ? localStorage.getItem(key) : null;
    return val && allowed.includes(val) ? val : fallback;
  } catch {
    return fallback;
  }
}

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(() => readPref('vlt_theme', VALID_THEMES, 'light'));
  const [palette, setPaletteState] = useState(() => readPref('vlt_palette', VALID_PALETTES, 'pastel'));

  useEffect(() => {
    try {
      localStorage.setItem('vlt_theme', theme);
    } catch {
      /* ignore */
    }
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.theme = theme;
      document.documentElement.style.colorScheme = theme;
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem('vlt_palette', palette);
    } catch {
      /* ignore */
    }
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.palette = palette;
    }
  }, [palette]);

  const setTheme = useCallback((next, triggerEl = null) => {
    if (!VALID_THEMES.includes(next)) return;
    const apply = () => setThemeState(next);

    if (typeof document === 'undefined' || !triggerEl) {
      apply();
      return;
    }

    const reduce =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const doc = document;

    if (!doc.startViewTransition || reduce) {
      apply();
      return;
    }

    try {
      const rect = triggerEl.getBoundingClientRect();
      const x = rect.left + rect.width / 2;
      const y = rect.top + rect.height / 2;
      const end = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y)
      );
      doc.startViewTransition(apply).ready.then(() => {
        document.documentElement.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${end}px at ${x}px ${y}px)`] },
          { duration: 580, easing: 'cubic-bezier(.65,0,.35,1)', pseudoElement: '::view-transition-new(root)' }
        );
      }).catch(() => {});
    } catch {
      apply();
    }
  }, []);

  const toggleTheme = useCallback(
    (triggerEl = null) => {
      setTheme(theme === 'dark' ? 'light' : 'dark', triggerEl);
    },
    [theme, setTheme]
  );

  const setPalette = useCallback((next) => {
    if (VALID_PALETTES.includes(next)) {
      setPaletteState(next);
    }
  }, []);

  return (
    <ThemeContext.Provider value={{ theme, palette, setTheme, setPalette, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
