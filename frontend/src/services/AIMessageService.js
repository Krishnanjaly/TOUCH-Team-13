/**
 * AIMessageService.js
 * 
 * AI-Based Message Processing & Simplification.
 * Formats long, verbose or complex sentences into concise, easily readable messages
 * optimized for deafblind tactile transmission while strictly preserving vital information.
 * Modular layer designed to easily connect to Llama 3, Gemini API, or custom LLM endpoints.
 */

class AIMessageService {
  constructor() {
    this.modelName = "TOUCH-Llama3-8B-TactileSimplified (Local Mock)";
  }

  async simplifyMessage(originalText, targetLanguage = "en") {
    // Simulate AI inference latency
    await new Promise(resolve => setTimeout(resolve, 800));

    if (!originalText || originalText.trim() === '') {
      return { original: '', simplified: '', meaningPreserved: true };
    }

    let simplified = originalText;

    // Pattern-based rules + multilingual detection for demo
    const lower = originalText.toLowerCase();
    
    // Check for rain / exam postponement keywords across languages (EN, HI, ML, ES, FR, TA, AR)
    if (
      lower.includes("rain") || lower.includes("rainy") || lower.includes("മഴ") || lower.includes("बारिश") ||
      lower.includes("lluvias") || lower.includes("pluies") || lower.includes("மழை") || lower.includes("الأمطار")
    ) {
      if (targetLanguage === 'hi') {
        simplified = "कल की परीक्षा बारिश के कारण स्थगित।";
      } else if (targetLanguage === 'ml') {
        simplified = "മഴ കാരണം നാളത്തെ പരീക്ഷ മാറ്റി.";
      } else {
        simplified = "Tomorrow's exam is postponed due to heavy rain.";
      }
    } 
    // Train / Gate announcements
    else if (
      lower.includes("train") || lower.includes("gate") || lower.includes("ട്രെയിൻ") || lower.includes("ट्रेन") ||
      lower.includes("tren") || lower.includes("கெய்ட்")
    ) {
      if (targetLanguage === 'hi') {
        simplified = "गेट नंबर चार पर ट्रेन की घोषणा तक प्रतीक्षा करें।";
      } else if (targetLanguage === 'ml') {
        simplified = "ഗേറ്റ് നാലിൽ കാത്തിരിക്കുക.";
      } else {
        simplified = "Wait near Gate 4 for train announcement.";
      }
    } 
    // Doctor / Room announcements
    else if (
      lower.includes("doctor") || lower.includes("room") || lower.includes("ഡോക്ടർ") || lower.includes("डॉक्टर") ||
      lower.includes("médecin") || lower.includes("médico")
    ) {
      if (targetLanguage === 'hi') {
        simplified = "डॉक्टर 10 मिनट में रूम 3 में मिलेंगे।";
      } else if (targetLanguage === 'ml') {
        simplified = "10 മിനിറ്റിൽ ഡോക്ടർ റൂം 3-ൽ എത്തും.";
      } else {
        simplified = "Doctor available in Room 3 in 10 minutes.";
      }
    } 
    else {
      // General translation / simplification fallback
      if (targetLanguage === 'hi') {
        simplified = "संदेश सरलीकृत: " + originalText;
      } else if (targetLanguage === 'ml') {
        simplified = "ലളിതമാക്കിയ സന്ദേശം: " + originalText;
      } else {
        simplified = originalText
          .replace(/due to the fact that/gi, "because")
          .replace(/in order to/gi, "to")
          .replace(/scheduled for tomorrow morning/gi, "tomorrow")
          .replace(/has been postponed/gi, "postponed");
      }
    }

    return {
      original: originalText,
      simplified: simplified,
      meaningPreserved: true,
      modelUsed: this.modelName,
      compressionRatio: `${Math.round((1 - simplified.length / originalText.length) * 100)}% reduced`
    };
  }
}

export const aiMessageService = new AIMessageService();
export default aiMessageService;
