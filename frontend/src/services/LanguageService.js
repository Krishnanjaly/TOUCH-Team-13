/**
 * LanguageService.js
 * 
 * Manages independent Input Speech Language and Output Braille Language configurations.
 * - Input Language: Supports ANY language worldwide (Auto Detect + comprehensive language list).
 * - Output Language: Strictly restricted to Malayalam, Hindi, and English for TOUCH tactile Braille output.
 */

// Strictly supported output languages for TOUCH 6-dot Braille glove
export const SUPPORTED_OUTPUT_LANGUAGES = [
  { code: 'ml', name: 'Malayalam', nativeName: 'മലയാളം', flag: '🌴' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिंदी', flag: '🇮🇳' },
  { code: 'en', name: 'English', nativeName: 'English', flag: '🇬🇧' }
];

// Backwards compatibility export
export const SUPPORTED_LANGUAGES = SUPPORTED_OUTPUT_LANGUAGES;

// Input speech languages - Supports ANY language worldwide
export const INPUT_OPTIONS = [
  { code: 'auto', name: 'Any Language (Auto Detect)', nativeName: 'Auto Detect', flag: '✨' },
  { code: 'en', name: 'English', nativeName: 'English', flag: '🇬🇧' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिंदी', flag: '🇮🇳' },
  { code: 'ml', name: 'Malayalam', nativeName: 'മലയാളം', flag: '🌴' },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்', flag: '🇮🇳' },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు', flag: '🇮🇳' },
  { code: 'kn', name: 'Kannada', nativeName: 'കന്നഡ / ಕನ್ನಡ', flag: '🇮🇳' },
  { code: 'bn', name: 'Bengali', nativeName: 'বাংলা', flag: '🇮🇳' },
  { code: 'mr', name: 'Marathi', nativeName: 'मराठी', flag: '🇮🇳' },
  { code: 'es', name: 'Spanish', nativeName: 'Español', flag: '🇪🇸' },
  { code: 'fr', name: 'French', nativeName: 'Français', flag: '🇫🇷' },
  { code: 'de', name: 'German', nativeName: 'Deutsch', flag: '🇩🇪' },
  { code: 'ar', name: 'Arabic', nativeName: 'العربية', flag: '🇸🇦' },
  { code: 'zh', name: 'Mandarin', nativeName: '中文', flag: '🇨🇳' },
  { code: 'ja', name: 'Japanese', nativeName: '日本語', flag: '🇯🇵' },
  { code: 'ru', name: 'Russian', nativeName: 'Русский', flag: '🇷🇺' }
];

class LanguageService {
  constructor() {
    this.inputLanguage = 'auto'; // Supports any input language
    this.outputLanguage = 'ml';  // Output ONLY in Malayalam, Hindi, or English (Default: Malayalam)
    this.detectedLanguage = 'auto';
    this.listeners = new Set();
  }

  setInputLanguage(langCode) {
    this.inputLanguage = langCode;
    this.notify();
  }

  setOutputLanguage(langCode) {
    // Strictly restrict output language to ml, hi, or en
    if (['ml', 'hi', 'en'].includes(langCode)) {
      this.outputLanguage = langCode;
    } else {
      this.outputLanguage = 'ml';
    }
    this.notify();
  }

  detectLanguage(sampleText) {
    if (!sampleText) return this.detectedLanguage;
    
    // Devanagari Unicode Range check for Hindi
    if (/[\u0900-\u097F]/.test(sampleText)) {
      this.detectedLanguage = 'hi';
    } 
    // Malayalam Unicode Range check
    else if (/[\u0D00-\u0D7F]/.test(sampleText)) {
      this.detectedLanguage = 'ml';
    } 
    // Tamil
    else if (/[\u0B80-\u0BFF]/.test(sampleText)) {
      this.detectedLanguage = 'ta';
    }
    // Arabic
    else if (/[\u0600-\u06FF]/.test(sampleText)) {
      this.detectedLanguage = 'ar';
    }
    else {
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
      activeInput: this.getActiveInputLang()
    };
    this.listeners.forEach(fn => fn(data));
  }
}

export const languageService = new LanguageService();
export default languageService;

