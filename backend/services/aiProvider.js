/**
 * aiProvider.js
 * Configurable backend LLM provider for tactile message simplification & translation.
 * Supports Gemini API, OpenAI API, Groq (Llama 3), and custom OpenAI-compatible endpoints (e.g., Ollama).
 * Never fabricates LLM results when unconfigured.
 */

const LANGUAGE_NAMES = {
  en: 'English',
  hi: 'Hindi (Devanagari script)',
  ml: 'Malayalam (Malayalam script)',
};

function getConfiguredAIProvider(requestedProvider) {
  const envProvider = (process.env.AI_PROVIDER || 'auto').toLowerCase();
  const choice = (requestedProvider && requestedProvider !== 'auto' ? requestedProvider : envProvider).toLowerCase();

  if ((choice === 'gemini' || choice === 'auto') && process.env.GEMINI_API_KEY) {
    return 'gemini';
  }
  if ((choice === 'groq' || choice === 'llama3' || choice === 'auto') && process.env.GROQ_API_KEY) {
    return 'groq';
  }
  if ((choice === 'openai' || choice === 'auto') && process.env.OPENAI_API_KEY) {
    return 'openai';
  }
  if ((choice === 'custom' || choice === 'ollama' || choice === 'auto') && process.env.AI_BASE_URL) {
    return 'custom';
  }
  return null;
}

function buildSystemPrompt(targetLanguage) {
  const targetName = LANGUAGE_NAMES[targetLanguage] || 'English';
  return [
    'You are an assistive communication AI for deafblind users who read Finger Braille on a 6-motor tactile glove.',
    'Task: Simplify the user message into short, clear, direct sentences optimized for tactile Braille reading.',
    `Target Output Language: ${targetName} (code: ${targetLanguage}).`,
    'STRICT RULES:',
    '1. Identify the source language code ("en", "hi", "ml", or ISO-639-1 code).',
    '2. Preserve 100% of vital information: names, numbers, dates, times, room/gate/platform numbers, warnings, locations, and instructions.',
    '3. Do NOT invent, assume, or add any information not present in the original message.',
    '4. Remove filler words and verbose phrasing so the message is concise and easy to feel in Braille.',
    `5. Write the simplified text strictly in ${targetName}. Translate accurately if the original is in another language.`,
    '6. Return ONLY valid JSON with keys: {"detectedLanguage":"...","simplified":"...","meaningPreserved":true}.',
  ].join('\n');
}

function parseJsonResponse(rawContent, fallbackLang) {
  if (!rawContent || typeof rawContent !== 'string') {
    throw new Error('Empty response from AI provider.');
  }
  const cleaned = rawContent
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```$/i, '')
    .trim();

  try {
    const parsed = JSON.parse(cleaned);
    if (parsed && typeof parsed.simplified === 'string' && parsed.simplified.trim()) {
      return {
        detectedLanguage: parsed.detectedLanguage || fallbackLang || 'en',
        simplified: parsed.simplified.trim(),
        meaningPreserved: parsed.meaningPreserved !== false,
      };
    }
  } catch {
    // Fallback: extract JSON substring if wrapped in prose
    const match = cleaned.match(/\{[\s\S]*\}/);
    if (match) {
      try {
        const parsed = JSON.parse(match[0]);
        if (parsed?.simplified) {
          return {
            detectedLanguage: parsed.detectedLanguage || fallbackLang || 'en',
            simplified: String(parsed.simplified).trim(),
            meaningPreserved: parsed.meaningPreserved !== false,
          };
        }
      } catch {
        // ignore
      }
    }
  }

  return {
    detectedLanguage: fallbackLang || 'en',
    simplified: cleaned,
    meaningPreserved: true,
  };
}

async function simplifyWithGemini(text, targetLanguage, sourceLanguage) {
  const model = process.env.GEMINI_MODEL || 'gemini-2.0-flash';
  const apiKey = process.env.GEMINI_API_KEY;
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: buildSystemPrompt(targetLanguage) }] },
      contents: [{ role: 'user', parts: [{ text }] }],
      generationConfig: {
        temperature: 0.1,
        responseMimeType: 'application/json',
      },
    }),
    signal: AbortSignal.timeout(25000),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error?.message || `Gemini HTTP ${res.status}`);
  }

  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  const parsed = parseJsonResponse(rawText, sourceLanguage);
  return { ...parsed, modelUsed: `gemini:${model}`, provider: 'gemini' };
}

async function simplifyWithOpenAICompatible({ baseUrl, apiKey, model, providerName }, text, targetLanguage, sourceLanguage) {
  const res = await fetch(`${baseUrl.replace(/\/$/, '')}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}),
    },
    body: JSON.stringify({
      model,
      temperature: 0.1,
      messages: [
        { role: 'system', content: buildSystemPrompt(targetLanguage) },
        { role: 'user', content: text },
      ],
    }),
    signal: AbortSignal.timeout(25000),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error?.message || `${providerName} HTTP ${res.status}`);
  }

  const rawText = data?.choices?.[0]?.message?.content;
  const parsed = parseJsonResponse(rawText, sourceLanguage);
  return { ...parsed, modelUsed: `${providerName}:${model}`, provider: providerName };
}

async function simplifyMessage({ text, targetLanguage = 'en', sourceLanguage = 'auto', provider = 'auto' }) {
  if (!text || typeof text !== 'string' || !text.trim()) {
    const err = new Error('Input text is required for AI simplification.');
    err.statusCode = 400;
    err.code = 'EMPTY_TEXT';
    throw err;
  }

  const normalizedTarget = ['en', 'hi', 'ml'].includes(targetLanguage) ? targetLanguage : 'en';
  const activeProvider = getConfiguredAIProvider(provider);

  if (!activeProvider) {
    const err = new Error(
      'No AI LLM provider configured (GEMINI_API_KEY, GROQ_API_KEY, OPENAI_API_KEY, or AI_BASE_URL). Configure credentials in backend/.env.'
    );
    err.statusCode = 503;
    err.code = 'AI_PROVIDER_NOT_CONFIGURED';
    throw err;
  }

  let result;
  if (activeProvider === 'gemini') {
    result = await simplifyWithGemini(text.trim(), normalizedTarget, sourceLanguage);
  } else if (activeProvider === 'groq') {
    result = await simplifyWithOpenAICompatible(
      {
        baseUrl: 'https://api.groq.com/openai/v1',
        apiKey: process.env.GROQ_API_KEY,
        model: process.env.GROQ_MODEL || 'llama-3.1-8b-instant',
        providerName: 'groq',
      },
      text.trim(),
      normalizedTarget,
      sourceLanguage
    );
  } else if (activeProvider === 'openai') {
    result = await simplifyWithOpenAICompatible(
      {
        baseUrl: process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1',
        apiKey: process.env.OPENAI_API_KEY,
        model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
        providerName: 'openai',
      },
      text.trim(),
      normalizedTarget,
      sourceLanguage
    );
  } else {
    result = await simplifyWithOpenAICompatible(
      {
        baseUrl: process.env.AI_BASE_URL,
        apiKey: process.env.AI_API_KEY || '',
        model: process.env.AI_MODEL || 'llama3',
        providerName: 'custom',
      },
      text.trim(),
      normalizedTarget,
      sourceLanguage
    );
  }

  const ratio = Math.round((1 - result.simplified.length / text.trim().length) * 100);
  return {
    original: text.trim(),
    simplified: result.simplified,
    detectedLanguage: result.detectedLanguage,
    targetLanguage: normalizedTarget,
    meaningPreserved: result.meaningPreserved,
    modelUsed: result.modelUsed,
    provider: result.provider,
    compressionRatio: ratio >= 0 ? `${ratio}% reduced` : `${Math.abs(ratio)}% expanded`,
  };
}

function getAIProviderStatus() {
  return {
    configuredProvider: getConfiguredAIProvider('auto'),
    available: {
      gemini: Boolean(process.env.GEMINI_API_KEY),
      groq: Boolean(process.env.GROQ_API_KEY),
      openai: Boolean(process.env.OPENAI_API_KEY),
      custom: Boolean(process.env.AI_BASE_URL),
    },
  };
}

module.exports = {
  simplifyMessage,
  getAIProviderStatus,
};

