import test from 'node:test';
import assert from 'node:assert/strict';
import fingerBrailleService from '../frontend/src/services/FingerBrailleService.js';
import languageService from '../frontend/src/services/LanguageService.js';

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

