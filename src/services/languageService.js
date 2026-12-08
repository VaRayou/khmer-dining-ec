/**
 * Language preference persistence (EN / KM).
 * Kept in the service layer so UI components never touch localStorage directly.
 */
const LANG_KEY = 'yeak_lang';

export const languageService = {
  getLanguage: () => {
    try {
      const saved = localStorage.getItem(LANG_KEY);
      return saved === 'km' ? 'km' : 'en';
    } catch {
      return 'en';
    }
  },
  setLanguage: (lang) => {
    const clean = lang === 'km' ? 'km' : 'en';
    try {
      localStorage.setItem(LANG_KEY, clean);
    } catch {
      // ignore storage errors
    }
    return clean;
  },
};
