import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import en from '../locales/en.json';
import hi from '../locales/hi.json';
import kn from '../locales/kn.json';
import i18n from '../i18n';

const DICTIONARIES = { en, hi, kn };
const VALID_LANGS = ['en', 'hi', 'kn'];

function normalizeLang(val) {
  if (!val || typeof val !== 'string') return 'en';
  const low = val.toLowerCase();
  if (low.startsWith('hi')) return 'hi';
  if (low.startsWith('kn')) return 'kn';
  return 'en';
}

function readStoredLang() {
  try {
    if (typeof localStorage === 'undefined') return 'en';
    const val = localStorage.getItem('vlt_lang');
    return val ? normalizeLang(val) : 'en';
  } catch {
    return 'en';
  }
}

export const LanguageContext = createContext({
  language: 'en',
  setLanguage: () => {},
  t: (key, arg2, arg3) => {
    const dict = DICTIONARIES.en;
    const raw = dict[key] ?? (typeof arg2 === 'string' ? arg2 : key);
    const vars = typeof arg2 === 'object' && arg2 !== null ? arg2 : arg3;
    if (!vars) return raw;
    return String(raw).replace(/\{\{(\w+)\}\}/g, (_, k) =>
      vars[k] !== undefined && vars[k] !== null ? String(vars[k]) : ''
    );
  },
});

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(readStoredLang);

  const syncDomAndI18n = useCallback((lang) => {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem('vlt_lang', lang);
      }
    } catch {
      /* ignore */
    }
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang;
    }
    if (i18n.language !== lang) {
      i18n.changeLanguage(lang).catch(() => {});
    }
  }, []);

  useEffect(() => {
    syncDomAndI18n(language);
  }, [language, syncDomAndI18n]);

  useEffect(() => {
    const onLangSync = (e) => {
      const next = e?.detail?.lang ? normalizeLang(e.detail.lang) : readStoredLang();
      if (VALID_LANGS.includes(next)) {
        setLanguageState(next);
      }
    };
    if (typeof window !== 'undefined') {
      window.addEventListener('vlt:lang-sync', onLangSync);
      return () => window.removeEventListener('vlt:lang-sync', onLangSync);
    }
    return undefined;
  }, []);

  const setLanguage = useCallback(
    (next) => {
      const clean = normalizeLang(next);
      if (!VALID_LANGS.includes(clean)) return;
      setLanguageState(clean);
      syncDomAndI18n(clean);
    },
    [syncDomAndI18n]
  );

  const t = useCallback(
    (key, arg2, arg3) => {
      const dict = DICTIONARIES[language] || DICTIONARIES.en;
      const fallback = typeof arg2 === 'string' ? arg2 : undefined;
      const vars = typeof arg2 === 'object' && arg2 !== null ? arg2 : arg3;

      let template = dict[key];
      if (template === undefined) {
        template = DICTIONARIES.en[key] !== undefined ? DICTIONARIES.en[key] : fallback ?? key;
      }

      if (!vars || typeof template !== 'string') return template;
      return template.replace(/\{\{(\w+)\}\}/g, (_, k) =>
        vars[k] !== undefined && vars[k] !== null ? String(vars[k]) : ''
      );
    },
    [language]
  );

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
