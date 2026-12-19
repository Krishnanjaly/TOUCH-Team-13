/**
 * gestureTemplates.js
 *
 * Gesture Template Library for TOUCH Practice Mode.
 * Supports:
 *  - The 30-character TOUCH supplied gesture chart sequence:
 *    A, B, C, CH, D, E, F, G, H, I, J, K, L, LL, M, N, Ñ, O, P, Q, R, RR, S, T, U, V, W, X, Y, Z
 *  - Hindi & Malayalam Bharati Braille characters from FingerBrailleService
 *
 * IMPORTANT:
 * - Unverified finger bending ranges remain `null` (`verified: false`, `calibrationRequired: true`)
 *   until recorded from physical ESP32 glove sensors or supplied verified chart data.
 * - Never fabricates identical dummy bending percentages across characters or substitutes ASL signs.
 */

import { encodeTextToBraille, patternToDots, getPatternForSingleChar } from '../../../shared/brailleEngine.mjs';
import { TRAINING_CURRICULUM } from '../services/FingerBrailleService.js';

export const SUPPLIED_ALPHABET_CHART_CHARS = [
  'A', 'B', 'C', 'CH', 'D', 'E', 'F', 'G', 'H', 'I',
  'J', 'K', 'L', 'LL', 'M', 'N', 'Ñ', 'O', 'P', 'Q',
  'R', 'RR', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z',
];

// Characters requiring motion trajectory / sequential states rather than a single static hold
export const DYNAMIC_GESTURE_CHARS = new Set(['CH', 'J', 'LL', 'Ñ', 'RR', 'Z']);

export const FINGER_STATE_LABELS = {
  fully_extended: 'Fully Extended',
  partially_bent: 'Partially Bent',
  fully_bent: 'Fully Bent',
  curved: 'Curved',
  relaxed: 'Relaxed',
  not_required: 'Not Required',
  reference_pending: 'Calibration / Chart Required',
};

export const GESTURE_TEMPLATES_STORAGE_KEY = 'touch_gesture_templates_v1';

function createEmptyFingerSpec() {
  return {
    state: 'reference_pending',
    minBend: null,
    maxBend: null,
  };
}

function createEmptyHandSpec() {
  return {
    thumb: createEmptyFingerSpec(),
    index: createEmptyFingerSpec(),
    middle: createEmptyFingerSpec(),
    ring: createEmptyFingerSpec(),
    little: createEmptyFingerSpec(),
  };
}

function resolveBrailleForChar(char, language) {
  if (language === 'en') {
    const clean = String(char);
    if (clean.length === 1) {
      const pat = getPatternForSingleChar(clean, 'english');
      if (pat) {
        return {
          brailleSupported: true,
          cells: [{ char: clean, pattern: pat, dots: patternToDots(pat) }],
          primaryPattern: pat,
          primaryDots: patternToDots(pat),
          allDotGroups: [patternToDots(pat)],
        };
      }
      return {
        brailleSupported: false,
        cells: [],
        primaryPattern: [0, 0, 0, 0, 0, 0],
        primaryDots: [],
        allDotGroups: [],
      };
    }
    const encoded = encodeTextToBraille(clean, { system: 'english', language: 'en' });
    const firstCell = encoded.cells?.[0];
    return {
      brailleSupported: !encoded.hasUnsupported && encoded.cells.length > 0,
      cells: encoded.cells || [],
      primaryPattern: firstCell?.pattern || [0, 0, 0, 0, 0, 0],
      primaryDots: firstCell?.activeDots || [],
      allDotGroups: (encoded.cells || []).map((c) => c.activeDots || []),
    };
  }

  const pat = getPatternForSingleChar(char, 'bharati');
  const encoded = pat ? null : encodeTextToBraille(char, { system: 'bharati', language });
  const pattern = pat || encoded?.cells?.[0]?.pattern || [0, 0, 0, 0, 0, 0];
  const dots = patternToDots(pattern);
  return {
    brailleSupported: Boolean(pat || (encoded && !encoded.hasUnsupported && encoded.cells.length > 0)),
    cells: pat ? [{ char, pattern, dots }] : encoded?.cells || [],
    primaryPattern: pattern,
    primaryDots: dots,
    allDotGroups: dots.length ? [dots] : [],
  };
}

function buildUnverifiedTemplate(char, language, brailleMeta) {
  const isDynamic = DYNAMIC_GESTURE_CHARS.has(String(char).toUpperCase());
  return {
    characterId: `${language}_${char}`,
    character: char,
    language,
    gestureType: isDynamic ? 'dynamic' : 'static',
    referenceAsset: null, // Populate when local image slice from the supplied chart is available
    requiredHand: 'configurable',
    braille: brailleMeta,
    fingerPositions: {
      left: createEmptyHandSpec(),
      right: createEmptyHandSpec(),
    },
    orientation: null,
    movementSequence: null,
    tolerance: 12,
    verified: false,
    calibrationRequired: true,
    templateVersion: '1.0-unverified',
  };
}

export function getDefaultTemplatesForLanguage(language = 'en') {
  const charList =
    language === 'en'
      ? SUPPLIED_ALPHABET_CHART_CHARS
      : (TRAINING_CURRICULUM[language] || TRAINING_CURRICULUM.en).map((l) => l.char);

  return charList.map((char) => {
    const brailleMeta = resolveBrailleForChar(char, language);
    return buildUnverifiedTemplate(char, language, brailleMeta);
  });
}

export function loadGestureTemplateLibrary(
  language = 'en',
  storage = typeof window !== 'undefined' ? window.localStorage : null
) {
  const defaults = getDefaultTemplatesForLanguage(language);
  if (!storage || typeof storage.getItem !== 'function') return defaults;

  try {
    const raw = storage.getItem(GESTURE_TEMPLATES_STORAGE_KEY);
    if (!raw) return defaults;
    const savedMap = JSON.parse(raw);
    if (!savedMap || typeof savedMap !== 'object') return defaults;

    return defaults.map((tpl) => {
      const override = savedMap[tpl.characterId];
      if (!override || typeof override !== 'object') return tpl;
      return {
        ...tpl,
        ...override,
        braille: tpl.braille,
        fingerPositions: override.fingerPositions || tpl.fingerPositions,
      };
    });
  } catch {
    return defaults;
  }
}

export function saveCharacterTemplateOverride(
  template,
  storage = typeof window !== 'undefined' ? window.localStorage : null
) {
  if (!template?.characterId || !storage || typeof storage.setItem !== 'function') return false;
  try {
    const existingRaw = storage.getItem(GESTURE_TEMPLATES_STORAGE_KEY);
    const savedMap = existingRaw ? JSON.parse(existingRaw) : {};
    savedMap[template.characterId] = {
      ...template,
      updatedAt: new Date().toISOString(),
    };
    storage.setItem(GESTURE_TEMPLATES_STORAGE_KEY, JSON.stringify(savedMap));
    return true;
  } catch {
    return false;
  }
}
