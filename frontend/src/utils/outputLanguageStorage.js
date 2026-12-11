export const OUTPUT_LANGUAGE_STORAGE_KEY = 'touch_output_language';
export const VALID_OUTPUT_LANGUAGES = ['en', 'hi', 'ml'];
export const DEFAULT_OUTPUT_LANGUAGE = 'ml';

export function isValidOutputLanguage(lang) {
  return typeof lang === 'string' && VALID_OUTPUT_LANGUAGES.includes(lang);
}

export function getBrailleSystemForLanguage(lang) {
  return lang === 'en' ? 'english' : 'bharati';
}

export function getOutputLanguageMeta(lang) {
  switch (lang) {
    case 'en':
      return { code: 'en', name: 'English', nativeName: 'English', shortLabel: 'EN' };
    case 'hi':
      return { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', shortLabel: 'HI' };
    case 'ml':
    default:
      return { code: 'ml', name: 'Malayalam', nativeName: 'മലയാളം', shortLabel: 'ML' };
  }
}

export function loadSavedOutputLanguage(storage = typeof window !== 'undefined' ? window.localStorage : null) {
  if (!storage || typeof storage.getItem !== 'function') return null;
  try {
    const saved = storage.getItem(OUTPUT_LANGUAGE_STORAGE_KEY);
    return isValidOutputLanguage(saved) ? saved : null;
  } catch {
    return null;
  }
}

export function saveOutputLanguage(lang, storage = typeof window !== 'undefined' ? window.localStorage : null) {
  if (!isValidOutputLanguage(lang)) return null;
  if (storage && typeof storage.setItem === 'function') {
    try {
      storage.setItem(OUTPUT_LANGUAGE_STORAGE_KEY, lang);
    } catch {
      // ignore storage quota errors
    }
  }
  return lang;
}

export function getInitialOutputLanguageState(storage = typeof window !== 'undefined' ? window.localStorage : null) {
  const saved = loadSavedOutputLanguage(storage);
  return {
    outputLanguage: saved || DEFAULT_OUTPUT_LANGUAGE,
    hasSavedOutputLanguage: Boolean(saved),
  };
}
