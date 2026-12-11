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

function cleanEnvSecret(val) {
  if (typeof val !== 'string') return '';
  return val.trim().replace(/^['"]|['"]$/g, '').trim();
}

function getCandidateAIProviders(requestedProvider) {
  const envProvider = (process.env.AI_PROVIDER || 'auto').toLowerCase().trim();
  const choice = (requestedProvider && requestedProvider !== 'auto' ? requestedProvider : envProvider).toLowerCase();

  const available = {
    gemini: Boolean(cleanEnvSecret(process.env.GEMINI_API_KEY)),
    groq: Boolean(cleanEnvSecret(process.env.GROQ_API_KEY)),
    openai: Boolean(cleanEnvSecret(process.env.OPENAI_API_KEY)),
    custom: Boolean(cleanEnvSecret(process.env.AI_BASE_URL)),
  };

  if (choice !== 'auto') {
    const normalized = choice === 'llama3' ? 'groq' : choice === 'ollama' ? 'custom' : choice;
    return available[normalized] ? [normalized] : [];
  }

  return ['gemini', 'groq', 'openai', 'custom'].filter((name) => available[name]);
}

function getConfiguredAIProvider(requestedProvider) {
  return getCandidateAIProviders(requestedProvider)[0] || null;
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
  const model = cleanEnvSecret(process.env.GEMINI_MODEL) || 'gemini-2.0-flash';
  const apiKey = cleanEnvSecret(process.env.GEMINI_API_KEY);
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

async function runAIProvider(providerName, trimmedText, normalizedTarget, sourceLanguage) {
  if (providerName === 'gemini') {
    return simplifyWithGemini(trimmedText, normalizedTarget, sourceLanguage);
  }
  if (providerName === 'groq') {
    return simplifyWithOpenAICompatible(
      {
        baseUrl: 'https://api.groq.com/openai/v1',
        apiKey: cleanEnvSecret(process.env.GROQ_API_KEY),
        model: cleanEnvSecret(process.env.GROQ_MODEL) || 'llama-3.1-8b-instant',
        providerName: 'groq',
      },
      trimmedText,
      normalizedTarget,
      sourceLanguage
    );
  }
  if (providerName === 'openai') {
    return simplifyWithOpenAICompatible(
      {
        baseUrl: cleanEnvSecret(process.env.OPENAI_BASE_URL) || 'https://api.openai.com/v1',
        apiKey: cleanEnvSecret(process.env.OPENAI_API_KEY),
        model: cleanEnvSecret(process.env.OPENAI_MODEL) || 'gpt-4o-mini',
        providerName: 'openai',
      },
      trimmedText,
      normalizedTarget,
      sourceLanguage
    );
  }
  return simplifyWithOpenAICompatible(
    {
      baseUrl: cleanEnvSecret(process.env.AI_BASE_URL),
      apiKey: cleanEnvSecret(process.env.AI_API_KEY),
      model: cleanEnvSecret(process.env.AI_MODEL) || 'llama3',
      providerName: 'custom',
    },
    trimmedText,
    normalizedTarget,
    sourceLanguage
  );
}

async function simplifyMessage({ text, targetLanguage = 'en', sourceLanguage = 'auto', provider = 'auto' }) {
  if (!text || typeof text !== 'string' || !text.trim()) {
    const err = new Error('Input text is required for AI simplification.');
    err.statusCode = 400;
    err.code = 'EMPTY_TEXT';
    throw err;
  }

  const normalizedTarget = ['en', 'hi', 'ml'].includes(targetLanguage) ? targetLanguage : 'en';
  const candidates = getCandidateAIProviders(provider);

  if (candidates.length === 0) {
    const err = new Error(
      'No AI LLM provider configured (GEMINI_API_KEY, GROQ_API_KEY, OPENAI_API_KEY, or AI_BASE_URL). Configure credentials in backend/.env.'
    );
    err.statusCode = 503;
    err.code = 'AI_PROVIDER_NOT_CONFIGURED';
    throw err;
  }

  const trimmedText = text.trim();
  const errors = [];
  let result = null;

  for (const candidate of candidates) {
    try {
      result = await runAIProvider(candidate, trimmedText, normalizedTarget, sourceLanguage);
      break;
    } catch (err) {
      errors.push(`${candidate}: ${err.message}`);
      console.warn(`[AI Provider] ${candidate} failed (${err.message})`);
    }
  }

  if (!result) {
    const err = new Error(`AI simplification failed (${errors.join(' | ')})`);
    err.statusCode = 502;
    err.code = 'AI_UPSTREAM_FAILED';
    throw err;
  }

  const ratio = Math.round((1 - result.simplified.length / trimmedText.length) * 100);
  return {
    original: trimmedText,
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

