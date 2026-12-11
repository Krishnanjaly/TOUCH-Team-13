/**
 * BrailleService.js
 *
 * Language-Specific Braille Conversion & 6-Dot Pattern Generator.
 * Delegates to the shared verified Bharati & English Braille engine (shared/brailleEngine.mjs).
 */

import {
  encodeTextToBraille,
  getPatternForSingleChar,
  patternToUnicode,
  patternToDots,
  dotsToPattern,
  normalizeForBraille,
  detectBrailleLanguage,
} from '../../../shared/brailleEngine.mjs';

class BrailleService {
  constructor() {
    this.selectedSystem = 'bharati'; // 'english' | 'bharati'
  }

  setBrailleSystem(system) {
    this.selectedSystem = system === 'english' ? 'english' : 'bharati';
  }

  getBrailleSystem() {
    return this.selectedSystem;
  }

  /**
   * Returns 6-element [0|1] pattern for a single character, or null if unsupported.
   * Never silently replaces unsupported characters with an unrelated pattern.
   */
  getPatternForChar(char, system = this.selectedSystem) {
    if (!char) return [0, 0, 0, 0, 0, 0];
    return getPatternForSingleChar(char, system);
  }

  /**
   * Full encoding pipeline:
   * Input text -> Language normalization -> Braille encoding -> 6-dot pattern cells + unsupported report.
   */
  encodeText(text, options = {}) {
    const system = options.system || this.selectedSystem;
    const language = options.language || 'auto';
    const useCapitalSign = Boolean(options.useCapitalSign);
    return encodeTextToBraille(text, { system, language, useCapitalSign });
  }

  /**
   * Backwards-compatible helper returning array of cell objects for UI sliders & displays.
   */
  textToBraillePatterns(text, system = this.selectedSystem, language = 'auto') {
    const encoded = this.encodeText(text, { system, language });
    return encoded.cells;
  }

  getUnicodeBrailleSymbol(pattern) {
    return patternToUnicode(pattern);
  }

  patternToDots(pattern) {
    return patternToDots(pattern);
  }

  dotsToPattern(dots) {
    return dotsToPattern(dots);
  }

  normalize(text, language = 'auto') {
    return normalizeForBraille(text, language);
  }

  detectLanguage(text) {
    return detectBrailleLanguage(text);
  }
}

export const brailleService = new BrailleService();
export default brailleService;
