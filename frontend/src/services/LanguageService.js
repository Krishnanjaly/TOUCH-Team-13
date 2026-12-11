/**
 * LanguageService.js
 *
 * Manages independent Input Speech Language and Output Braille Language configurations.
 * - Input Language: Auto Detect, English, Hindi, Malayalam, and broader global options.
 * - Output Language: Strictly restricted to Malayalam, Hindi, and English for TOUCH tactile Braille output.
 */

export const SUPPORTED_OUTPUT_LANGUAGES = [
  { code: 'ml', name: 'Malayalam', nativeName: 'മലയാളം', flag: '🌴', bcp47: 'ml-IN' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिंदी', flag: '🇮🇳', bcp47: 'hi-IN' },
  { code: 'en', name: 'English', nativeName: 'English', flag: '🇬🇧', bcp47: 'en-IN' },
];

export const SUPPORTED_LANGUAGES = SUPPORTED_OUTPUT_LANGUAGES;

export const INPUT_OPTIONS = [
  { code: 'auto', name: 'Any Language (Auto Detect)', nativeName: 'Auto Detect', flag: '✨', bcp47: 'en-IN' },
  { code: 'en', name: 'English', nativeName: 'English', flag: '🇬🇧', bcp47: 'en-IN' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिंदी', flag: '🇮🇳', bcp47: 'hi-IN' },
  { code: 'ml', name: 'Malayalam', nativeName: 'മലയാളം', flag: '🌴', bcp47: 'ml-IN' },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்', flag: '🇮🇳', bcp47: 'ta-IN' },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు', flag: '🇮🇳', bcp47: 'te-IN' },
  { code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ', flag: '🇮🇳', bcp47: 'kn-IN' },
  { code: 'bn', name: 'Bengali', nativeName: 'বাংলা', flag: '🇮🇳', bcp47: 'bn-IN' },
  { code: 'mr', name: 'Marathi', nativeName: 'मराठी', flag: '🇮🇳', bcp47: 'mr-IN' },
  { code: 'es', name: 'Spanish', nativeName: 'Español', flag: '🇪🇸', bcp47: 'es-ES' },
  { code: 'fr', name: 'French', nativeName: 'Français', flag: '🇫🇷', bcp47: 'fr-FR' },
  { code: 'de', name: 'German', nativeName: 'Deutsch', flag: '🇩🇪', bcp47: 'de-DE' },
  { code: 'ar', name: 'Arabic', nativeName: 'العربية', flag: '🇸🇦', bcp47: 'ar-SA' },
  { code: 'zh', name: 'Mandarin', nativeName: '中文', flag: '🇨🇳', bcp47: 'zh-CN' },
  { code: 'ja', name: 'Japanese', nativeName: '日本語', flag: '🇯🇵', bcp47: 'ja-JP' },
  { code: 'ru', name: 'Russian', nativeName: 'Русский', flag: '🇷🇺', bcp47: 'ru-RU' },
];

class LanguageService {
  constructor() {
    this.inputLanguage = 'auto';
    this.outputLanguage = 'ml';
    this.detectedLanguage = 'en';
    this.listeners = new Set();
  }

  setInputLanguage(langCode) {
    this.inputLanguage = langCode || 'auto';
    this.notify();
  }

  setOutputLanguage(langCode) {
    if (['ml', 'hi', 'en'].includes(langCode)) {
      this.outputLanguage = langCode;
    } else {
      this.outputLanguage = 'ml';
    }
    this.notify();
  }

  getBcp47Tag(langCode = this.inputLanguage) {
    const found = INPUT_OPTIONS.find((l) => l.code === langCode);
    return found?.bcp47 || 'en-IN';
  }

  getLanguageLabel(code) {
    const found = INPUT_OPTIONS.find((l) => l.code === code) || SUPPORTED_OUTPUT_LANGUAGES.find((l) => l.code === code);
    return found ? found.name : code?.toUpperCase() || 'Unknown';
  }

  detectLanguage(sampleText) {
    if (!sampleText || typeof sampleText !== 'string') return this.detectedLanguage;

    if (/[\u0D00-\u0D7F]/.test(sampleText)) {
      this.detectedLanguage = 'ml';
    } else if (/[\u0900-\u097F]/.test(sampleText)) {
      this.detectedLanguage = 'hi';
    } else if (/[\u0B80-\u0BFF]/.test(sampleText)) {
      this.detectedLanguage = 'ta';
    } else if (/[\u0C00-\u0C7F]/.test(sampleText)) {
      this.detectedLanguage = 'te';
    } else if (/[\u0C80-\u0CFF]/.test(sampleText)) {
      this.detectedLanguage = 'kn';
    } else if (/[\u0980-\u09FF]/.test(sampleText)) {
      this.detectedLanguage = 'bn';
    } else if (/[\u0600-\u06FF]/.test(sampleText)) {
      this.detectedLanguage = 'ar';
    } else if (/[\u4E00-\u9FFF]/.test(sampleText)) {
      this.detectedLanguage = 'zh';
    } else if (/[\u3040-\u30FF]/.test(sampleText)) {
      this.detectedLanguage = 'ja';
    } else if (/[\u0400-\u04FF]/.test(sampleText)) {
      this.detectedLanguage = 'ru';
    } else {
      this.detectedLanguage = 'en';
    }

    this.notify();
    return this.detectedLanguage;
  }

  getActiveInputLang() {
    if (this.inputLanguage === 'auto') {
      return this.detectedLanguage;
    }
    return this.inputLanguage;
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  notify() {
    const data = {
      inputLanguage: this.inputLanguage,
      outputLanguage: this.outputLanguage,
      detectedLanguage: this.detectedLanguage,
      activeInput: this.getActiveInputLang(),
    };
    this.listeners.forEach((fn) => fn(data));
  }
}

export const languageService = new LanguageService();
export default languageService;
