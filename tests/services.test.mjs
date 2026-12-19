import test from 'node:test';
import assert from 'node:assert/strict';
import fingerBrailleService from '../frontend/src/services/FingerBrailleService.js';
import languageService from '../frontend/src/services/LanguageService.js';
import {
  OUTPUT_LANGUAGE_STORAGE_KEY,
  getBrailleSystemForLanguage,
  getInitialOutputLanguageState,
  loadSavedOutputLanguage,
  saveOutputLanguage,
} from '../frontend/src/utils/outputLanguageStorage.js';
import {
  mapRawReadingsToTenFingers,
  filterSensorSamples,
  normalizeTenFingers,
  detectSensorPolarity,
  compareExpectedVsActualFingers,
  buildIndividualFingerFeedback,
  recognizeGestureFromFrames,
} from '../frontend/src/services/GestureRecognitionService.js';
import {
  SUPPLIED_ALPHABET_CHART_CHARS,
  getDefaultTemplatesForLanguage,
} from '../frontend/src/data/gestureTemplates.js';

test('LanguageService detects EN, HI, ML and restricts output languages', () => {
  assert.equal(languageService.detectLanguage('Heavy rain tomorrow'), 'en');
  assert.equal(languageService.detectLanguage('कल परीक्षा है'), 'hi');
  assert.equal(languageService.detectLanguage('നാളെ പരീക്ഷയാണ്'), 'ml');

  languageService.setOutputLanguage('ml');
  assert.equal(languageService.outputLanguage, 'ml');
  languageService.setOutputLanguage('fr'); // Unsupported output falls back to ml
  assert.equal(languageService.outputLanguage, 'ml');
});

test('Flex sensor calibration, normalization & threshold evaluation', () => {
  fingerBrailleService.setSensorMapping([0, 1, 2, 3, 4, 5]);
  fingerBrailleService.setCalibration({
    min: [100, 100, 100, 100, 100, 100],
    max: [900, 900, 900, 900, 900, 900],
    thresholds: [0.5, 0.5, 0.5, 0.5, 0.5, 0.5],
  });

  // Raw readings matching Dots 1 & 4 ('C') flexed (~800), others relaxed (~150)
  const norm = fingerBrailleService.normalizeFlexValues([800, 150, 150, 820, 120, 140]);
  assert.ok(norm[0] > 0.8);
  assert.ok(norm[1] < 0.2);
  assert.ok(norm[3] > 0.8);

  const evalExact = fingerBrailleService.evaluatePattern([1, 4], norm);
  assert.equal(evalExact.isFullyCorrect, true);
  assert.equal(evalExact.accuracy, 100);
  assert.equal(evalExact.correctCount, 6);

  const evalPartial = fingerBrailleService.evaluatePattern([1, 2, 4], norm);
  assert.equal(evalPartial.isFullyCorrect, false);
  assert.equal(evalPartial.correctCount, 5);
  assert.equal(evalPartial.accuracy, Math.round((5 / 6) * 100));
});

test('Configurable sensor-to-finger mapping supports hardware with fewer than 6 flex sensors', () => {
  // Only channels 0 and 1 physically equipped (Dots 1 & 2)
  fingerBrailleService.setSensorMapping([0, 1, -1, -1, -1, -1]);
  fingerBrailleService.setCalibration({
    min: [0, 0, 0, 0, 0, 0],
    max: [1, 1, 1, 1, 1, 1],
    thresholds: [0.5, 0.5, 0.5, 0.5, 0.5, 0.5],
  });

  const norm = fingerBrailleService.normalizeFlexValues([0.9, 0.85]);
  assert.equal(norm[0], 0.9);
  assert.equal(norm[1], 0.85);
  assert.equal(norm[2], null);

  const evalRes = fingerBrailleService.evaluatePattern([1, 2], norm);
  assert.equal(evalRes.total, 2);
  assert.equal(evalRes.isFullyCorrect, true);
  assert.equal(evalRes.accuracy, 100);
  assert.equal(evalRes.fingerFeedback[2].status, 'unmapped');

  // Restore default 1:1 mapping
  fingerBrailleService.setSensorMapping([0, 1, 2, 3, 4, 5]);
});

test('Global output language preference persists and reloads via localStorage', () => {
  const store = new Map();
  const mockStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
  };

  // Initial state when no preference exists yet
  const emptyInit = getInitialOutputLanguageState(mockStorage);
  assert.equal(emptyInit.hasSavedOutputLanguage, false);
  assert.equal(loadSavedOutputLanguage(mockStorage), null);

  // Save valid output languages and simulate startup reload
  assert.equal(saveOutputLanguage('hi', mockStorage), 'hi');
  assert.equal(store.get(OUTPUT_LANGUAGE_STORAGE_KEY), 'hi');
  const reloadedHi = getInitialOutputLanguageState(mockStorage);
  assert.equal(reloadedHi.hasSavedOutputLanguage, true);
  assert.equal(reloadedHi.outputLanguage, 'hi');
  assert.equal(getBrailleSystemForLanguage(reloadedHi.outputLanguage), 'bharati');

  // Switching to English updates storage and Braille system
  assert.equal(saveOutputLanguage('en', mockStorage), 'en');
  const reloadedEn = getInitialOutputLanguageState(mockStorage);
  assert.equal(reloadedEn.hasSavedOutputLanguage, true);
  assert.equal(reloadedEn.outputLanguage, 'en');
  assert.equal(getBrailleSystemForLanguage(reloadedEn.outputLanguage), 'english');

  // Invalid language code should not overwrite stored preference
  assert.equal(saveOutputLanguage('fr', mockStorage), null);
  assert.equal(loadSavedOutputLanguage(mockStorage), 'en');
});

test('GestureTemplateLibrary provides 30 supplied chart characters marked unverified until calibrated', () => {
  assert.equal(SUPPLIED_ALPHABET_CHART_CHARS.length, 30);
  const templates = getDefaultTemplatesForLanguage('en');
  assert.equal(templates.length, 30);
  assert.equal(templates.find((t) => t.character === 'A').gestureType, 'static');
  assert.equal(templates.find((t) => t.character === 'J').gestureType, 'dynamic');
  assert.equal(templates.find((t) => t.character === 'Z').gestureType, 'dynamic');
  assert.equal(templates[0].verified, false);
  assert.equal(templates[0].calibrationRequired, true);
  assert.equal(templates[0].fingerPositions.left.index.minBend, null);
});

test('GestureRecognitionService handles reversed polarity, per-finger feedback, static/dynamic validation, and unverified template safety', () => {
  // 1. 6-channel firmware maps to Left/Right Index, Middle, Ring; Thumb & Little stay null
  const tenFromSix = mapRawReadingsToTenFingers([3200, 500, 500, 3100, 450, 480]);
  assert.equal(tenFromSix.length, 10);
  assert.equal(tenFromSix[0], null);
  assert.equal(tenFromSix[1], 3200);
  assert.equal(tenFromSix[9], null);

  // 2. Reversed sensor polarity calibration (bending decreases raw ADC value)
  assert.equal(detectSensorPolarity(3500, 500), 'inverted');
  assert.equal(detectSensorPolarity(500, 3500), 'normal');
  const invertedCal = {
    isCalibrated: true,
    straightRaw: [null, 3500, 3500, 3500, null, null, 3500, 3500, 3500, null],
    bentRaw: [null, 500, 500, 500, null, null, 500, 500, 500, null],
    mpuBias: { gx: 0, gy: 0, gz: 0 },
  };
  const invNorm = normalizeTenFingers(mapRawReadingsToTenFingers([800, 3500, 3500, 3500, 3500, 3500]), invertedCal);
  assert.equal(invNorm[1], 90);
  assert.equal(invNorm[2], 0);

  // 3. Unverified template refuses to fabricate recognition match score
  const defaultTemplates = getDefaultTemplatesForLanguage('en');
  const unverifiedTemplate = defaultTemplates[0];
  const unverifiedRes = recognizeGestureFromFrames({
    sampleFrames: [{ tenRaw: mapRawReadingsToTenFingers([3200, 500, 500, 500, 500, 500]), mpu: { available: false }, timestamp: 100 }],
    calibration: {
      isCalibrated: true,
      straightRaw: [null, 500, 500, 500, null, null, 500, 500, 500, null],
      bentRaw: [null, 3500, 3500, 3500, null, null, 3500, 3500, 3500, null],
      mpuBias: { gx: 0, gy: 0, gz: 0 },
    },
    template: unverifiedTemplate,
    allTemplates: defaultTemplates,
  });
  assert.equal(unverifiedRes.status, 'low_confidence');
  assert.equal(unverifiedRes.matchScore, null);

  // 4. Verified template per-finger comparison and specific finger correction feedback
  const verifiedA = {
    ...unverifiedTemplate,
    verified: true,
    calibrationRequired: false,
    tolerance: 12,
    fingerPositions: {
      left: {
        thumb: { state: 'not_required', minBend: null, maxBend: null },
        index: { state: 'fully_bent', minBend: 75, maxBend: 100 },
        middle: { state: 'fully_extended', minBend: 0, maxBend: 20 },
        ring: { state: 'fully_extended', minBend: 0, maxBend: 20 },
        little: { state: 'not_required', minBend: null, maxBend: null },
      },
      right: {
        thumb: { state: 'not_required', minBend: null, maxBend: null },
        index: { state: 'fully_extended', minBend: 0, maxBend: 20 },
        middle: { state: 'fully_extended', minBend: 0, maxBend: 20 },
        ring: { state: 'fully_extended', minBend: 0, maxBend: 20 },
        little: { state: 'not_required', minBend: null, maxBend: null },
      },
    },
  };

  const normalCal = {
    isCalibrated: true,
    straightRaw: [null, 500, 500, 500, null, null, 500, 500, 500, null],
    bentRaw: [null, 3500, 3500, 3500, null, null, 3500, 3500, 3500, null],
    mpuBias: { gx: 0, gy: 0, gz: 0 },
  };

  const wrongMiddleRes = recognizeGestureFromFrames({
    sampleFrames: [
      { tenRaw: mapRawReadingsToTenFingers([3200, 3100, 500, 500, 500, 500]), mpu: { available: true, accel: { x: 0, y: 0, z: 9.8 }, gyro: { x: 0, y: 0, z: 0 } }, timestamp: 100 },
      { tenRaw: mapRawReadingsToTenFingers([3200, 3100, 500, 500, 500, 500]), mpu: { available: true, accel: { x: 0, y: 0, z: 9.8 }, gyro: { x: 0, y: 0, z: 0 } }, timestamp: 250 },
    ],
    calibration: normalCal,
    template: verifiedA,
    allTemplates: [verifiedA],
  });
  assert.equal(wrongMiddleRes.status, 'incorrect');
  assert.equal(wrongMiddleRes.comparisons[2].status, 'TOO BENT');
  assert.match(wrongMiddleRes.feedback.headline, /Straighten your left middle finger/i);

  const exactRes = recognizeGestureFromFrames({
    sampleFrames: [
      { tenRaw: mapRawReadingsToTenFingers([3200, 500, 500, 500, 500, 500]), mpu: { available: true, accel: { x: 0, y: 0, z: 9.8 }, gyro: { x: 0, y: 0, z: 0 } }, timestamp: 100 },
      { tenRaw: mapRawReadingsToTenFingers([3200, 500, 500, 500, 500, 500]), mpu: { available: true, accel: { x: 0, y: 0, z: 9.8 }, gyro: { x: 0, y: 0, z: 0 } }, timestamp: 250 },
    ],
    calibration: normalCal,
    template: verifiedA,
    allTemplates: [verifiedA],
  });
  assert.equal(exactRes.status, 'correct');
  assert.equal(exactRes.detectedChar, 'A');
  assert.ok(exactRes.matchScore >= 80);

  // 5. Waiting state feedback when no sensor readings received
  const noDataFeedback = buildIndividualFingerFeedback({
    comparisons: compareExpectedVsActualFingers(verifiedA, Array(10).fill(null)),
    template: verifiedA,
    calibration: normalCal,
    hasSensorData: false,
  });
  assert.equal(noDataFeedback.headline, 'Waiting for sensor readings.');
});

