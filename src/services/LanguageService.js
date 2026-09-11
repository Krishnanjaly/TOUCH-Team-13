/**
 * LanguageService.js
 * 
 * Manages independent Input Speech Language and Output Braille Language configurations.
 * Supports English, Hindi, and Malayalam, auto-detection, and language metadata.
 */

export const SUPPORTED_LANGUAGES = [
  { code: 'en', name: 'English', nativeName: 'English', flag: '🇬🇧' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिंदी', flag: '🇮🇳' },
  { code: 'ml', name: 'Malayalam', nativeName: 'മലയാളം', flag: '🌴' }
];

export const INPUT_OPTIONS = [
  { code: 'auto', name: 'Auto Detect', nativeName: 'Auto Detect', flag: '✨' },
  ...SUPPORTED_LANGUAGES
];

class LanguageService {
  constructor() {
    this.inputLanguage = 'auto';
    this.outputLanguage = 'ml'; // Default Malayalam as requested for TOUCH primary region or user choice
    this.detectedLanguage = 'ml';
    this.listeners = new Set();
  }

  setInputLanguage(langCode) {
    this.inputLanguage = langCode;
    this.notify();
  }

  setOutputLanguage(langCode) {
    this.outputLanguage = langCode;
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
