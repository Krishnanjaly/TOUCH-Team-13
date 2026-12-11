import test from 'node:test';
import assert from 'node:assert/strict';
import {
  encodeTextToBraille,
  dotsToPattern,
  patternToDots,
  patternToUnicode,
  FINGER_MOTOR_MAP,
  detectBrailleLanguage,
  normalizeForBraille,
} from '../shared/brailleEngine.mjs';

test('6-dot pattern & Finger/Motor mapping verification', () => {
  assert.equal(FINGER_MOTOR_MAP.length, 6);
  assert.deepEqual(
    FINGER_MOTOR_MAP.map((m) => `${m.dot}:${m.motor}:${m.hand}`),
    ['1:M1:Left', '2:M2:Left', '3:M3:Left', '4:M4:Right', '5:M5:Right', '6:M6:Right']
  );

  const p = dotsToPattern([1, 3, 4]);
  assert.deepEqual(p, [1, 0, 1, 1, 0, 0]);
  assert.deepEqual(patternToDots(p), [1, 3, 4]);
  assert.equal(patternToUnicode(p), '⠍');
});

test('English Grade 1 Braille encoding with numbers and punctuation', () => {
  const res = encodeTextToBraille('Exam 25!', { system: 'english', language: 'en' });
  assert.equal(res.hasUnsupported, false);
  // E(15), x(1346), a(1), m(134), space, #(3456), 2(12), 5(15), !(235)
  assert.equal(res.unicodeText, '⠑⠭⠁⠍⠀⠼⠃⠑⠖');
  assert.deepEqual(res.cells[5].activeDots, [3, 4, 5, 6]); // Number indicator
  assert.deepEqual(res.cells[6].activeDots, [1, 2]); // 2
  assert.deepEqual(res.cells[7].activeDots, [1, 5]); // 5
});

test('Hindi Bharati Braille: vowels, matras, halant placement, nukta, conjuncts & danda', () => {
  // कि -> क (13) followed by इ (24) = ⠅⠊
  const ki = encodeTextToBraille('कि', { system: 'bharati', language: 'hi' });
  assert.equal(ki.unicodeText, '⠅⠊');

  // क्त -> Halant Dot 4 (⠈) BEFORE क (⠅), then त (⠞) = ⠈⠅⠞
  const kta = encodeTextToBraille('क्त', { system: 'bharati', language: 'hi' });
  assert.equal(kta.unicodeText, '⠈⠅⠞');

  // Special conjuncts क्ष (12345 = ⠟) and ज्ञ (156 = ⠱)
  assert.equal(encodeTextToBraille('क्ष', { system: 'bharati', language: 'hi' }).unicodeText, '⠟');
  assert.equal(encodeTextToBraille('ज्ञ', { system: 'bharati', language: 'hi' }).unicodeText, '⠱');

  // Nukta character ड़ -> Dot 5 (⠐) + ड (⠫)
  assert.equal(encodeTextToBraille('ड़', { system: 'bharati', language: 'hi' }).unicodeText, '⠐⠫');

  // Full sentence with anusvara, matra, and Danda । (256 = ⠲)
  const sent = encodeTextToBraille('आग।', { system: 'bharati', language: 'hi' });
  assert.equal(sent.unicodeText, '⠜⠛⠲');
});

test('Malayalam Bharati Braille: vowels, decomposed matras, chillu, ഴ, റ & numerals', () => {
  // Verify distinct short/long vowels എ(26=⠢), ഏ(15=⠑), ഒ(1346=⠭), ഓ(135=⠕)
  assert.equal(encodeTextToBraille('എ', { system: 'bharati', language: 'ml' }).unicodeText, '⠢');
  assert.equal(encodeTextToBraille('ഏ', { system: 'bharati', language: 'ml' }).unicodeText, '⠑');
  assert.equal(encodeTextToBraille('ഒ', { system: 'bharati', language: 'ml' }).unicodeText, '⠭');
  assert.equal(encodeTextToBraille('ഓ', { system: 'bharati', language: 'ml' }).unicodeText, '⠕');

  // Verify റ (12456 = ⠻) and ഴ (12356 = ⠷)
  assert.equal(encodeTextToBraille('റ', { system: 'bharati', language: 'ml' }).unicodeText, '⠻');
  assert.equal(encodeTextToBraille('ഴ', { system: 'bharati', language: 'ml' }).unicodeText, '⠷');

  // Decomposed െ + ാ normalizes to ൊ
  assert.equal(normalizeForBraille('ക\u0D46\u0D3E', 'ml'), 'കൊ');
  assert.equal(encodeTextToBraille('ക\u0D46\u0D3E', { system: 'bharati', language: 'ml' }).unicodeText, '⠅⠭');

  // Chillu ൻ -> Dot 4 (⠈) + ന (⠝)
  assert.equal(encodeTextToBraille('ൻ', { system: 'bharati', language: 'ml' }).unicodeText, '⠈⠝');

  // Malayalam numerals ൧൨ -> # + 1 + 2
  assert.equal(encodeTextToBraille('൧൨', { system: 'bharati', language: 'ml' }).unicodeText, '⠼⠁⠃');
});

test('Unsupported characters are explicitly flagged and never converted to unrelated dots', () => {
  const res = encodeTextToBraille('Hi 😀', { system: 'english', language: 'en' });
  assert.equal(res.hasUnsupported, true);
  assert.equal(res.unsupportedCharacters.length, 1);
  assert.equal(res.unsupportedCharacters[0].char, '😀');
  // Only H, i, and space should be in cells (no fake 'A' dot 1 cell for 😀)
  assert.equal(res.cells.length, 3);
});

test('Language detection for Braille scripts', () => {
  assert.equal(detectBrailleLanguage('മഴ'), 'ml');
  assert.equal(detectBrailleLanguage('बारिश'), 'hi');
  assert.equal(detectBrailleLanguage('Rain'), 'en');
});

