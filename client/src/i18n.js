import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './locales/en.json';
import hi from './locales/hi.json';
import kn from './locales/kn.json';

const resources = {
  en: { translation: en },
  hi: { translation: hi },
  kn: { translation: kn },
};

let savedLanguage = 'en';
try {
  if (typeof localStorage !== 'undefined') {
    const stored = localStorage.getItem('vlt_lang');
    if (stored === 'hi' || stored === 'kn' || stored === 'en') savedLanguage = stored;
  }
} catch {
  /* ignore */
}

i18n.use(initReactI18next).init({
  resources,
  lng: savedLanguage,
  fallbackLng: 'en',
  interpolation: {
    escapeValue: false,
  },
});

export default i18n;
