/**
 * SpeechService.js
 *
 * Configurable Speech-to-Text service supporting:
 *  1. Backend Cloud/Self-Hosted STT (/api/speech/transcribe -> OpenAI Whisper, Sarvam Saaras, AI4Bharat IndicConformer)
 *  2. Browser Web Speech API (SpeechRecognition / webkitSpeechRecognition) with real microphone permission
 *  3. Explicit Demo Simulation mode (never disguised as real recognition)
 */

import { apiFetch } from './apiClient';
import languageService from './LanguageService';

const DEMO_SAMPLES = {
  en: 'Due to continuous heavy rainfall, the examination scheduled to be conducted tomorrow has been postponed until further notice.',
  hi: 'भारी बारिश के कारण कल होने वाली परीक्षा को अगली सूचना तक स्थगित कर दिया गया है।',
  ml: 'കനത്ത മഴയെത്തുടർന്ന് നാളെ നടത്താനിരുന്ന പരീക്ഷ ഇനിയൊരു അറിയിപ്പ് ഉണ്ടാകുന്നതുവരെ മാറ്റിവെച്ചിരിക്കുന്നു.',
};

class SpeechService {
  constructor() {
    this.isListening = false;
    this.isPaused = false;
    this.activeProvider = null;
    this.listeners = new Set();
    this.committedText = '';
    this.interimText = '';
    this.currentLang = 'auto';

    // Active browser handles
    this.recognition = null;
    this.mediaStream = null;
    this.mediaRecorder = null;
    this.audioChunks = [];
    this.demoCancelled = false;
  }

  getCapabilities() {
    const hasMediaDevices = typeof navigator !== 'undefined' && Boolean(navigator.mediaDevices?.getUserMedia);
    const hasMediaRecorder = typeof MediaRecorder !== 'undefined';
    const SpeechRecognitionCtor =
      typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);

    return {
      microphoneSupported: hasMediaDevices,
      mediaRecorderSupported: hasMediaDevices && hasMediaRecorder,
      webSpeechSupported: Boolean(SpeechRecognitionCtor),
    };
  }

  async checkBackendProvider() {
    try {
      const health = await apiFetch('/api/health', { method: 'GET' });
      return health?.providers?.speech?.configuredProvider || null;
    } catch {
      return null;
    }
  }

  async requestMicrophonePermission() {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      const err = new Error('Microphone capture is not supported in this browser or context (HTTPS/localhost required).');
      err.code = 'UNSUPPORTED_BROWSER';
      throw err;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      return stream;
    } catch (err) {
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        const permErr = new Error('Microphone permission was denied. Please allow microphone access in your browser settings.');
        permErr.code = 'PERMISSION_DENIED';
        throw permErr;
      }
      if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        const devErr = new Error('No microphone hardware was detected on this device.');
        devErr.code = 'NO_MICROPHONE';
        throw devErr;
      }
      throw err;
    }
  }

  /**
   * Starts real speech capture (or explicit demo simulation if provider === 'demo').
   * @param {object} options
   * @param {'auto'|'en'|'hi'|'ml'} options.lang
   * @param {'auto'|'backend'|'webspeech'|'demo'} options.provider
   * @param {function} options.onUpdate
   */
  async startListening({ lang = 'auto', provider = 'auto', onUpdate } = {}) {
    if (this.isListening) {
      await this.stopListening();
    }

    this.currentLang = lang || 'auto';
    this.committedText = '';
    this.interimText = '';
    this.isPaused = false;
    this.demoCancelled = false;

    const emit = (payload) => {
      if (onUpdate) onUpdate(payload);
      this.notifyListeners(payload);
    };

    // 1. Explicit Demo Simulation (only when requested)
    if (provider === 'demo') {
      this.isListening = true;
      this.activeProvider = 'demo-simulation';
      emit({ status: 'listening', provider: this.activeProvider, isSimulated: true, text: '' });

      const sampleLang = lang === 'auto' ? 'en' : (DEMO_SAMPLES[lang] ? lang : 'en');
      const words = DEMO_SAMPLES[sampleLang].split(' ');
      const acc = [];

      for (let i = 0; i < words.length; i++) {
        if (this.demoCancelled || !this.isListening) break;
        while (this.isPaused && !this.demoCancelled && this.isListening) {
          await new Promise((r) => setTimeout(r, 150));
        }
        if (this.demoCancelled || !this.isListening) break;
        await new Promise((r) => setTimeout(r, 180));
        acc.push(words[i]);
        this.committedText = acc.join(' ');
        const detected = languageService.detectLanguage(this.committedText);
        emit({
          status: 'recognizing',
          provider: this.activeProvider,
          isSimulated: true,
          text: this.committedText,
          detectedLanguage: detected,
          isFinal: i === words.length - 1,
        });
      }

      this.isListening = false;
      const finalLang = languageService.detectLanguage(this.committedText);
      const finalPayload = {
        status: 'stopped',
        provider: this.activeProvider,
        isSimulated: true,
        text: this.committedText,
        detectedLanguage: finalLang,
        isFinal: true,
      };
      emit(finalPayload);
      return finalPayload;
    }

    // 2. Determine real provider: backend cloud/self-hosted STT vs Browser Web Speech API
    let chosen = provider;
    if (chosen === 'auto') {
      const backendStt = await this.checkBackendProvider();
      chosen = backendStt ? 'backend' : 'webspeech';
    }

    if (chosen === 'backend') {
      return this._startBackendRecording({ lang, emit });
    }

    return this._startWebSpeech({ lang, emit });
  }

  async _startBackendRecording({ lang, emit }) {
    const caps = this.getCapabilities();
    if (!caps.mediaRecorderSupported) {
      const err = new Error('Audio recording (MediaRecorder) is not supported by this browser.');
      err.code = 'UNSUPPORTED_BROWSER';
      throw err;
    }

    this.mediaStream = await this.requestMicrophonePermission();
    this.audioChunks = [];
    const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
      ? 'audio/webm;codecs=opus'
      : (MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : '');

    this.mediaRecorder = mimeType
      ? new MediaRecorder(this.mediaStream, { mimeType })
      : new MediaRecorder(this.mediaStream);

    this.mediaRecorder.ondataavailable = (event) => {
      if (event.data && event.data.size > 0) {
        this.audioChunks.push(event.data);
      }
    };

    this.isListening = true;
    this.activeProvider = 'backend-stt';
    this.mediaRecorder.start(500);
    emit({
      status: 'listening',
      provider: this.activeProvider,
      isSimulated: false,
      text: '',
      message: 'Microphone active. Speak now, then click Stop & Transcribe.',
    });

    return { status: 'listening', provider: this.activeProvider, isSimulated: false };
  }

  async _startWebSpeech({ lang, emit }) {
    const SpeechRecognitionCtor =
      typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);

    if (!SpeechRecognitionCtor) {
      const err = new Error(
        'Browser Web Speech API is not supported in this browser and no backend STT API key is configured. Use Chrome/Edge or configure OPENAI_API_KEY / SARVAM_API_KEY in backend/.env.'
      );
      err.code = 'UNSUPPORTED_BROWSER';
      throw err;
    }

    // Ensure real microphone permission first and close probe stream immediately
    const probeStream = await this.requestMicrophonePermission();
    probeStream.getTracks().forEach((t) => t.stop());

    const recognition = new SpeechRecognitionCtor();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = lang === 'auto' ? languageService.getBcp47Tag(languageService.outputLanguage) : languageService.getBcp47Tag(lang);

    this.recognition = recognition;
    this.isListening = true;
    this.activeProvider = 'web-speech-api';

    emit({
      status: 'listening',
      provider: this.activeProvider,
      isSimulated: false,
      text: this.committedText,
    });

    recognition.onresult = (event) => {
      let interim = '';
      let addedFinal = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        const transcript = res[0]?.transcript || '';
        if (res.isFinal) {
          addedFinal += transcript + ' ';
        } else {
          interim += transcript;
        }
      }
      if (addedFinal) {
        this.committedText = `${this.committedText} ${addedFinal}`.trim();
      }
      this.interimText = interim.trim();
      const combined = [this.committedText, this.interimText].filter(Boolean).join(' ').trim();
      const detected = combined ? languageService.detectLanguage(combined) : (lang === 'auto' ? 'en' : lang);

      emit({
        status: 'recognizing',
        provider: this.activeProvider,
        isSimulated: false,
        text: combined,
        detectedLanguage: detected,
        isFinal: !this.interimText,
      });
    };

    recognition.onerror = (event) => {
      let friendly = `Speech recognition error: ${event.error}`;
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        friendly = 'Microphone permission denied by browser.';
      } else if (event.error === 'no-speech') {
        friendly = 'No speech detected. Please speak clearly near the microphone.';
      } else if (event.error === 'audio-capture') {
        friendly = 'Microphone audio capture failed.';
      } else if (event.error === 'network') {
        friendly = 'Browser speech recognition service network error.';
      }
      emit({
        status: 'error',
        provider: this.activeProvider,
        isSimulated: false,
        error: friendly,
        code: event.error,
        text: this.committedText,
      });
    };

    recognition.onend = () => {
      // If user only paused, keep paused state; otherwise finalize
      if (!this.isPaused && this.isListening) {
        this.isListening = false;
        const finalText = [this.committedText, this.interimText].filter(Boolean).join(' ').trim();
        const detected = finalText ? languageService.detectLanguage(finalText) : (lang === 'auto' ? 'en' : lang);
        emit({
          status: 'stopped',
          provider: this.activeProvider,
          isSimulated: false,
          text: finalText,
          detectedLanguage: detected,
          isFinal: true,
        });
      }
    };

    recognition.start();
    return { status: 'listening', provider: this.activeProvider, isSimulated: false };
  }

  pauseListening() {
    if (!this.isListening || this.isPaused) return;
    this.isPaused = true;

    if (this.mediaRecorder && this.mediaRecorder.state === 'recording') {
      this.mediaRecorder.pause();
    }
    if (this.recognition) {
      try {
        this.recognition.stop();
      } catch {
        // ignore
      }
    }
    this.notifyListeners({ status: 'paused', provider: this.activeProvider, text: this.committedText });
  }

  resumeListening() {
    if (!this.isListening || !this.isPaused) return;
    this.isPaused = false;

    if (this.mediaRecorder && this.mediaRecorder.state === 'paused') {
      this.mediaRecorder.resume();
    }
    if (this.recognition && this.activeProvider === 'web-speech-api') {
      try {
        this.recognition.start();
      } catch {
        // ignore if already running
      }
    }
    this.notifyListeners({ status: 'listening', provider: this.activeProvider, text: this.committedText });
  }

  async stopListening() {
    this.demoCancelled = true;
    this.isPaused = false;

    // Backend MediaRecorder transcription flow
    if (this.mediaRecorder && this.activeProvider === 'backend-stt') {
      const recorder = this.mediaRecorder;
      const stream = this.mediaStream;
      this.mediaRecorder = null;
      this.mediaStream = null;
      this.isListening = false;

      const blob = await new Promise((resolve) => {
        recorder.onstop = () => {
          const type = recorder.mimeType || 'audio/webm';
          resolve(new Blob(this.audioChunks, { type }));
        };
        if (recorder.state !== 'inactive') {
          if (recorder.state === 'recording' && typeof recorder.requestData === 'function') {
            try {
              recorder.requestData();
            } catch {
              // ignore if unsupported
            }
          }
          recorder.stop();
        } else {
          resolve(new Blob(this.audioChunks, { type: recorder.mimeType || 'audio/webm' }));
        }
      });

      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
      }

      if (blob.size === 0) {
        const payload = { status: 'stopped', provider: 'backend-stt', isSimulated: false, text: '' };
        this.notifyListeners(payload);
        return payload;
      }

      this.notifyListeners({ status: 'transcribing', provider: 'backend-stt', isSimulated: false });

      const base64 = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(String(reader.result || ''));
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });

      const res = await apiFetch('/api/speech/transcribe', {
        method: 'POST',
        body: JSON.stringify({
          audioBase64: base64,
          mimeType: blob.type || 'audio/webm',
          language: this.currentLang,
        }),
      });

      this.committedText = res.text || '';
      const detected = res.detectedLanguage || languageService.detectLanguage(this.committedText);
      const payload = {
        status: 'stopped',
        provider: res.provider || 'backend-stt',
        isSimulated: false,
        text: this.committedText,
        detectedLanguage: detected,
        isFinal: true,
      };
      this.notifyListeners(payload);
      return payload;
    }

    // Browser Web Speech API stop: briefly allow final result/onend to flush
    if (this.recognition) {
      const rec = this.recognition;
      this.recognition = null;
      this.isListening = false;
      await new Promise((resolve) => {
        let settled = false;
        const done = () => {
          if (!settled) {
            settled = true;
            resolve();
          }
        };
        const prevOnEnd = rec.onend;
        rec.onend = (...args) => {
          if (typeof prevOnEnd === 'function') {
            try {
              prevOnEnd(...args);
            } catch {
              // ignore
            }
          }
          done();
        };
        setTimeout(done, 450);
        try {
          rec.stop();
        } catch {
          done();
        }
      });
    }

    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach((t) => t.stop());
      this.mediaStream = null;
    }

    this.isListening = false;
    const finalText = [this.committedText, this.interimText].filter(Boolean).join(' ').trim();
    const detected = finalText ? languageService.detectLanguage(finalText) : (this.currentLang === 'auto' ? 'en' : this.currentLang);
    const payload = {
      status: 'stopped',
      provider: this.activeProvider,
      isSimulated: this.activeProvider === 'demo-simulation',
      text: finalText,
      detectedLanguage: detected,
      isFinal: true,
    };
    this.notifyListeners(payload);
    return payload;
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  notifyListeners(data) {
    this.listeners.forEach((fn) => fn(data));
  }
}

export const speechService = new SpeechService();
export default speechService;
