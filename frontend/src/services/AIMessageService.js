/**
 * AIMessageService.js
 *
 * Calls backend LLM endpoint (/api/ai/simplify) to simplify & translate messages
 * while strictly preserving critical details (names, numbers, dates, places, warnings).
 * Never pretends simulated fallback text is a real LLM response.
 */

import { apiFetch } from './apiClient';
import languageService from './LanguageService';

class AIMessageService {
  async simplifyMessage(originalText, targetLanguage = 'en', options = {}) {
    const {
      sourceLanguage = 'auto',
      provider = 'auto',
      allowDemoFallback = false,
    } = options;

    if (!originalText || !originalText.trim()) {
      return {
        original: '',
        simplified: '',
        detectedLanguage: 'en',
        targetLanguage,
        meaningPreserved: true,
        isSimulated: false,
      };
    }

    const detectedSource = sourceLanguage === 'auto'
      ? languageService.detectLanguage(originalText)
      : sourceLanguage;

    try {
      const data = await apiFetch('/api/ai/simplify', {
        method: 'POST',
        body: JSON.stringify({
          text: originalText.trim(),
          targetLanguage,
          sourceLanguage: detectedSource,
          provider,
        }),
      });

      return {
        original: data.original || originalText.trim(),
        simplified: data.simplified,
        detectedLanguage: data.detectedLanguage || detectedSource,
        targetLanguage: data.targetLanguage || targetLanguage,
        meaningPreserved: data.meaningPreserved !== false,
        modelUsed: data.modelUsed,
        provider: data.provider,
        compressionRatio: data.compressionRatio,
        isSimulated: false,
      };
    } catch (err) {
      if (allowDemoFallback && (err.code === 'AI_PROVIDER_NOT_CONFIGURED' || err.name === 'TypeError')) {
        return this._buildExplicitDemoSimplification(originalText.trim(), targetLanguage, detectedSource);
      }
      throw err;
    }
  }

  _buildExplicitDemoSimplification(originalText, targetLanguage, detectedSource) {
    let simplified = originalText
      .replace(/due to the fact that/gi, 'because')
      .replace(/due to continuous/gi, 'because of')
      .replace(/scheduled to be conducted/gi, 'scheduled')
      .replace(/in order to/gi, 'to')
      .replace(/until further notice/gi, 'until a new date is announced')
      .replace(/\s+/g, ' ')
      .trim();

    if (targetLanguage === 'hi' && !/[\u0900-\u097F]/.test(simplified)) {
      simplified = `[Demo Fallback - Real LLM unconfigured] ${simplified}`;
    } else if (targetLanguage === 'ml' && !/[\u0D00-\u0D7F]/.test(simplified)) {
      simplified = `[Demo Fallback - Real LLM unconfigured] ${simplified}`;
    }

    const ratio = Math.round((1 - simplified.length / originalText.length) * 100);
    return {
      original: originalText,
      simplified,
      detectedLanguage: detectedSource,
      targetLanguage,
      meaningPreserved: true,
      modelUsed: 'Demo Rule-Based Fallback (Configure LLM API key in backend/.env)',
      provider: 'demo-fallback',
      compressionRatio: ratio >= 0 ? `${ratio}% reduced` : `${Math.abs(ratio)}% expanded`,
      isSimulated: true,
    };
  }
}

export const aiMessageService = new AIMessageService();
export default aiMessageService;
