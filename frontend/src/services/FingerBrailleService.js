/**
 * FingerBrailleService.js
 *
 * Finger Braille Mapping, Multi-Language Training Curriculum,
 * Flex Sensor Calibration, Normalization & Pattern Recognition Engine.
 *
 * Anatomical Mapping (6 Finger Braille Standard):
 *  Dot 1 (Top Left)    -->  Left Index Finger  (M1)
 *  Dot 2 (Mid Left)    -->  Left Middle Finger (M2)
 *  Dot 3 (Bot Left)    -->  Left Ring Finger   (M3)
 *  Dot 4 (Top Right)   -->  Right Index Finger (M4)
 *  Dot 5 (Mid Right)   -->  Right Middle Finger(M5)
 *  Dot 6 (Bot Right)   -->  Right Ring Finger  (M6)
 */

import { getPatternForSingleChar, patternToDots } from '../../../shared/brailleEngine.mjs';

export const FINGER_MAPPING = [
  { dot: 1, hand: 'Left', finger: 'Index Finger', motor: 'M1', label: 'L-Index', color: '#3b82f6' },
  { dot: 2, hand: 'Left', finger: 'Middle Finger', motor: 'M2', label: 'L-Middle', color: '#6366f1' },
  { dot: 3, hand: 'Left', finger: 'Ring Finger', motor: 'M3', label: 'L-Ring', color: '#8b5cf6' },
  { dot: 4, hand: 'Right', finger: 'Index Finger', motor: 'M4', label: 'R-Index', color: '#ec4899' },
  { dot: 5, hand: 'Right', finger: 'Middle Finger', motor: 'M5', label: 'R-Middle', color: '#f43f5e' },
  { dot: 6, hand: 'Right', finger: 'Ring Finger', motor: 'M6', label: 'R-Ring', color: '#ef4444' },
];

function buildLesson(char, language, systemLabel, note = '') {
  const pattern = getPatternForSingleChar(char, language === 'en' ? 'english' : 'bharati') || [0, 0, 0, 0, 0, 0];
  const dots = patternToDots(pattern);
  const fingerDesc = dots
    .map((d) => {
      const m = FINGER_MAPPING[d - 1];
      return `${m.hand} ${m.finger.replace(' Finger', '')}`;
    })
    .join(' + ');

  return {
    id: `${language}_${char}`,
    char,
    language,
    system: systemLabel,
    dots,
    pattern,
    description: `Tap Dot ${dots.join(', ')} (${fingerDesc})${note ? ` — ${note}` : ''}`,
  };
}

export const TRAINING_CURRICULUM = {
  en: [
    ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map((ch) => buildLesson(ch, 'en', 'English Braille')),
  ],
  hi: [
    ...['अ', 'आ', 'इ', 'ई', 'उ', 'ऊ', 'ए', 'ऐ', 'ओ', 'औ', 'क', 'ख', 'ग', 'घ', 'च', 'ज', 'त', 'द', 'न', 'प', 'फ', 'ब', 'भ', 'म', 'य', 'र', 'ल', 'व', 'श', 'ष', 'स', 'ह'].map((ch) =>
      buildLesson(ch, 'hi', 'Bharati Braille (Hindi)')
    ),
  ],
  ml: [
    ...['അ', 'ആ', 'ഇ', 'ഈ', 'ഉ', 'ഊ', 'എ', 'ഏ', 'ഐ', 'ഒ', 'ഓ', 'ഔ', 'ക', 'ഖ', 'ഗ', 'ച', 'ജ', 'ത', 'ദ', 'ന', 'പ', 'ബ', 'ഭ', 'മ', 'യ', 'ര', 'റ', 'ല', 'ള', 'ഴ', 'വ', 'ശ', 'സ', 'ഹ', 'ൻ', 'ൾ'].map((ch) =>
      buildLesson(ch, 'ml', 'Bharati Braille (Malayalam)')
    ),
  ],
};

// Unified default list combining English, Hindi & Malayalam essentials for overview compatibility
export const ALPHABET_TRAINING_LESSONS = [
  ...TRAINING_CURRICULUM.en.slice(0, 10),
  TRAINING_CURRICULUM.hi.find((l) => l.char === 'क'),
  TRAINING_CURRICULUM.ml.find((l) => l.char === 'ക'),
  TRAINING_CURRICULUM.hi.find((l) => l.char === 'म'),
  TRAINING_CURRICULUM.ml.find((l) => l.char === 'മ'),
  TRAINING_CURRICULUM.ml.find((l) => l.char === 'ഴ'),
  TRAINING_CURRICULUM.ml.find((l) => l.char === 'റ'),
].filter(Boolean);

class FingerBrailleService {
  constructor() {
    // Default 1:1 sensor channel mapping: dot index (0..5) -> physical sensor channel (0..5), or -1 if unequipped
    this.sensorMapping = [0, 1, 2, 3, 4, 5];
    this.calibration = {
      min: [0.0, 0.0, 0.0, 0.0, 0.0, 0.0],
      max: [1.0, 1.0, 1.0, 1.0, 1.0, 1.0],
      thresholds: [0.5, 0.5, 0.5, 0.5, 0.5, 0.5],
    };
  }

  getLessonsByLanguage(language = 'en') {
    return TRAINING_CURRICULUM[language] || TRAINING_CURRICULUM.en;
  }

  getFingerForDot(dotNumber) {
    return FINGER_MAPPING.find((f) => f.dot === dotNumber);
  }

  setSensorMapping(mapping) {
    if (Array.isArray(mapping) && mapping.length === 6) {
      this.sensorMapping = mapping.map((v) => (v >= -1 && v <= 5 ? Number(v) : -1));
    }
  }

  getSensorMapping() {
    return [...this.sensorMapping];
  }

  setCalibration(calibration) {
    this.calibration = {
      min: calibration.min ? [...calibration.min] : [...this.calibration.min],
      max: calibration.max ? [...calibration.max] : [...this.calibration.max],
      thresholds: calibration.thresholds ? [...calibration.thresholds] : [...this.calibration.thresholds],
    };
  }

  getCalibration() {
    return {
      min: [...this.calibration.min],
      max: [...this.calibration.max],
      thresholds: [...this.calibration.thresholds],
    };
  }

  calibrateRelaxed(rawReadings) {
    if (!Array.isArray(rawReadings)) return;
    this.calibration.min = this.calibration.min.map((prev, i) =>
      rawReadings[i] !== undefined ? Number(rawReadings[i]) : prev
    );
  }

  calibrateFlexed(rawReadings) {
    if (!Array.isArray(rawReadings)) return;
    this.calibration.max = this.calibration.max.map((prev, i) =>
      rawReadings[i] !== undefined ? Number(rawReadings[i]) : prev
    );
  }

  setGlobalThreshold(threshold) {
    const clamped = Math.max(0.1, Math.min(0.95, Number(threshold) || 0.5));
    this.calibration.thresholds = [clamped, clamped, clamped, clamped, clamped, clamped];
  }

  /**
   * Normalizes raw sensor readings (e.g. 0..1023 ADC or 0..1 float) and applies configurable
   * sensor-to-finger mapping so hardware with fewer than 6 sensors works cleanly.
   */
  normalizeFlexValues(rawValues = []) {
    return this.sensorMapping.map((channelIdx, dotIdx) => {
      if (channelIdx < 0 || rawValues[channelIdx] === undefined) {
        return null; // Unmapped / unequipped sensor channel
      }
      const raw = Number(rawValues[channelIdx]);
      if (Number.isNaN(raw)) return 0;

      const min = this.calibration.min[channelIdx] ?? 0;
      const max = this.calibration.max[channelIdx] ?? 1;
      const span = max - min;
      if (Math.abs(span) < 1e-6) {
        return raw >= 0.5 ? 1 : 0;
      }
      const norm = (raw - min) / span;
      return Math.max(0, Math.min(1, norm));
    });
  }

  evaluatePattern(expectedDots, detectedFlexValues, thresholdOverride = null) {
    const expectedPattern = [false, false, false, false, false, false];
    expectedDots.forEach((d) => {
      if (d >= 1 && d <= 6) expectedPattern[d - 1] = true;
    });

    const detectedPattern = detectedFlexValues.map((val, idx) => {
      if (val === null || val === undefined) return false;
      if (typeof val === 'boolean') return val;
      const th = thresholdOverride !== null ? thresholdOverride : (this.calibration.thresholds[idx] ?? 0.5);
      return Number(val) >= th;
    });

    let evaluatedCount = 0;
    let correctCount = 0;
    const fingerFeedback = [];

    FINGER_MAPPING.forEach((mapping, idx) => {
      const isMapped = detectedFlexValues[idx] !== null && detectedFlexValues[idx] !== undefined;
      const exp = expectedPattern[idx];
      const det = detectedPattern[idx];

      if (!isMapped) {
        fingerFeedback.push({
          ...mapping,
          status: 'unmapped',
          message: `${mapping.hand} ${mapping.finger}: No physical flex sensor mapped`,
        });
        return;
      }

      evaluatedCount++;
      const isMatch = exp === det;

      if (isMatch) {
        correctCount++;
        fingerFeedback.push({
          ...mapping,
          status: 'correct',
          message: `${mapping.hand} ${mapping.finger}: Correct (${exp ? 'Flexed' : 'Relaxed'})`,
        });
      } else {
        fingerFeedback.push({
          ...mapping,
          status: 'incorrect',
          message: exp
            ? `Missed ${mapping.hand} ${mapping.finger}! Should be flexed.`
            : `Extra flex on ${mapping.hand} ${mapping.finger}! Should be relaxed.`,
        });
      }
    });

    const denom = evaluatedCount || 6;
    const accuracy = Math.round((correctCount / denom) * 100);
    const isFullyCorrect = evaluatedCount > 0 && correctCount === evaluatedCount;

    return {
      isFullyCorrect,
      accuracy,
      correctCount,
      total: denom,
      expectedPattern,
      detectedPattern,
      fingerFeedback,
      generalFeedback: isFullyCorrect
        ? 'Excellent! You formed the exact Finger Braille pattern.'
        : `Keep practicing! You got ${correctCount}/${denom} finger positions correct.`,
    };
  }
}

export const fingerBrailleService = new FingerBrailleService();
export default fingerBrailleService;
