/**
 * speechProvider.js
 * Configurable backend Speech-to-Text provider layer.
 * Supports OpenAI Whisper, Sarvam AI Saaras, and AI4Bharat IndicConformer endpoints.
 * Never returns fake sample transcripts when unconfigured.
 */

const MIME_TO_EXT = {
  'audio/webm': 'webm',
  'audio/webm;codecs=opus': 'webm',
  'audio/ogg': 'ogg',
  'audio/ogg;codecs=opus': 'ogg',
  'audio/mp4': 'mp4',
  'audio/mpeg': 'mp3',
  'audio/wav': 'wav',
  'audio/x-wav': 'wav',
};

function getConfiguredSpeechProvider(requestedProvider) {
  const envProvider = (process.env.SPEECH_PROVIDER || 'auto').toLowerCase();
  const choice = (requestedProvider && requestedProvider !== 'auto' ? requestedProvider : envProvider).toLowerCase();

  if (choice === 'openai' || (choice === 'auto' && process.env.OPENAI_API_KEY)) {
    if (process.env.OPENAI_API_KEY) return 'openai';
  }
  if (choice === 'sarvam' || (choice === 'auto' && process.env.SARVAM_API_KEY)) {
    if (process.env.SARVAM_API_KEY) return 'sarvam';
  }
  if (choice === 'ai4bharat' || (choice === 'auto' && process.env.AI4BHARAT_API_URL)) {
    if (process.env.AI4BHARAT_API_URL) return 'ai4bharat';
  }
  return null;
}

function normalizeLanguageCode(lang) {
  if (!lang || lang === 'auto') return undefined;
  const lower = String(lang).toLowerCase();
  if (lower.startsWith('ml') || lower.includes('malayalam')) return 'ml';
  if (lower.startsWith('hi') || lower.includes('hindi')) return 'hi';
  if (lower.startsWith('en') || lower.includes('english')) return 'en';
  return lower.slice(0, 2);
}

async function transcribeWithOpenAI(audioBuffer, mimeType, language) {
  const ext = MIME_TO_EXT[mimeType] || 'webm';
  const form = new FormData();
  const blob = new Blob([audioBuffer], { type: mimeType || 'audio/webm' });
  form.append('file', blob, `speech.${ext}`);
  form.append('model', process.env.OPENAI_WHISPER_MODEL || 'whisper-1');
  form.append('response_format', 'verbose_json');

  const normLang = normalizeLanguageCode(language);
  if (normLang) {
    form.append('language', normLang);
  }

  const baseUrl = (process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, '');
  const res = await fetch(`${baseUrl}/audio/transcriptions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
    },
    body: form,
    signal: AbortSignal.timeout(30000),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error?.message || `OpenAI Whisper HTTP ${res.status}`);
  }

  return {
    text: (data.text || '').trim(),
    detectedLanguage: normalizeLanguageCode(data.language) || normLang || 'en',
    provider: 'openai-whisper',
    confidence: null,
  };
}

async function transcribeWithSarvam(audioBuffer, mimeType, language) {
  const ext = MIME_TO_EXT[mimeType] || 'wav';
  const form = new FormData();
  const blob = new Blob([audioBuffer], { type: mimeType || 'audio/wav' });
  form.append('file', blob, `speech.${ext}`);
  form.append('model', process.env.SARVAM_STT_MODEL || 'saaras:v2');

  const normLang = normalizeLanguageCode(language);
  if (normLang) {
    const map = { ml: 'ml-IN', hi: 'hi-IN', en: 'en-IN' };
    form.append('language_code', map[normLang] || 'unknown');
  }

  const res = await fetch(process.env.SARVAM_API_URL || 'https://api.sarvam.ai/speech-to-text', {
    method: 'POST',
    headers: {
      'api-subscription-key': process.env.SARVAM_API_KEY,
    },
    body: form,
    signal: AbortSignal.timeout(30000),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.message || data?.error || `Sarvam STT HTTP ${res.status}`);
  }

  return {
    text: (data.transcript || data.text || '').trim(),
    detectedLanguage: normalizeLanguageCode(data.language_code) || normLang || 'auto',
    provider: 'sarvam-saaras',
    confidence: data.confidence ?? null,
  };
}

async function transcribeWithAI4Bharat(audioBuffer, mimeType, language) {
  const endpoint = process.env.AI4BHARAT_API_URL;
  const normLang = normalizeLanguageCode(language) || 'hi';
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(process.env.AI4BHARAT_API_KEY ? { Authorization: `Bearer ${process.env.AI4BHARAT_API_KEY}` } : {}),
    },
    body: JSON.stringify({
      audioContent: audioBuffer.toString('base64'),
      mimeType: mimeType || 'audio/wav',
      language: normLang,
    }),
    signal: AbortSignal.timeout(30000),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || `AI4Bharat STT HTTP ${res.status}`);
  }

  return {
    text: (data.text || data.transcript || '').trim(),
    detectedLanguage: normalizeLanguageCode(data.language) || normLang,
    provider: 'ai4bharat-indicconformer',
    confidence: data.confidence ?? null,
  };
}

async function transcribeAudio({ audioBuffer, mimeType = 'audio/webm', language = 'auto', provider }) {
  if (!audioBuffer || audioBuffer.length === 0) {
    const err = new Error('No audio data received.');
    err.statusCode = 400;
    err.code = 'EMPTY_AUDIO';
    throw err;
  }

  const activeProvider = getConfiguredSpeechProvider(provider);
  if (!activeProvider) {
    const err = new Error(
      'No server speech-to-text API key configured (OPENAI_API_KEY, SARVAM_API_KEY, or AI4BHARAT_API_URL). Use Browser Web Speech API or configure a speech provider in backend/.env.'
    );
    err.statusCode = 503;
    err.code = 'SPEECH_PROVIDER_NOT_CONFIGURED';
    throw err;
  }

  if (activeProvider === 'openai') {
    return transcribeWithOpenAI(audioBuffer, mimeType, language);
  }
  if (activeProvider === 'sarvam') {
    return transcribeWithSarvam(audioBuffer, mimeType, language);
  }
  return transcribeWithAI4Bharat(audioBuffer, mimeType, language);
}

function getSpeechProviderStatus() {
  return {
    configuredProvider: getConfiguredSpeechProvider('auto'),
    available: {
      openai: Boolean(process.env.OPENAI_API_KEY),
      sarvam: Boolean(process.env.SARVAM_API_KEY),
      ai4bharat: Boolean(process.env.AI4BHARAT_API_URL),
    },
  };
}

module.exports = {
  transcribeAudio,
  getSpeechProviderStatus,
};

