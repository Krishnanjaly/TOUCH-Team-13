/**
 * brailleEngine.mjs
 * Shared verified Braille encoding engine for TOUCH (Frontend & Backend).
 *
 * Implements:
 *  - Standard English Braille (Grade 1 / Uncontracted)
 *  - Bharati Braille for Hindi (Devanagari) & Malayalam
 *
 * Authoritative References:
 *  - National Institute for the Empowerment of Persons with Visual Disabilities (NIEPVD) Bharati Braille Standard
 *  - Liblouis Grade 1 Indic tables (hi-in-g1.utb, ml-in-g1.utb) & Bharati Braille specification
 *
 * 6-Dot Cell Indexing:
 *  Dot 1 (index 0, Top-Left)    | Dot 4 (index 3, Top-Right)
 *  Dot 2 (index 1, Mid-Left)    | Dot 5 (index 4, Mid-Right)
 *  Dot 3 (index 2, Bottom-Left) | Dot 6 (index 5, Bottom-Right)
 */

export const FINGER_MOTOR_MAP = [
  { dot: 1, hand: 'Left', finger: 'Index Finger', motor: 'M1', label: 'L-Index' },
  { dot: 2, hand: 'Left', finger: 'Middle Finger', motor: 'M2', label: 'L-Middle' },
  { dot: 3, hand: 'Left', finger: 'Ring Finger', motor: 'M3', label: 'L-Ring' },
  { dot: 4, hand: 'Right', finger: 'Index Finger', motor: 'M4', label: 'R-Index' },
  { dot: 5, hand: 'Right', finger: 'Middle Finger', motor: 'M5', label: 'R-Middle' },
  { dot: 6, hand: 'Right', finger: 'Ring Finger', motor: 'M6', label: 'R-Ring' },
];

export function dotsToPattern(dots) {
  const pattern = [0, 0, 0, 0, 0, 0];
  for (const d of dots) {
    if (d >= 1 && d <= 6) {
      pattern[d - 1] = 1;
    }
  }
  return pattern;
}

export function patternToDots(pattern) {
  const dots = [];
  for (let i = 0; i < 6; i++) {
    if (pattern[i]) dots.push(i + 1);
  }
  return dots;
}

export function patternToUnicode(pattern) {
  const bitMasks = [0x01, 0x02, 0x04, 0x08, 0x10, 0x20];
  let offset = 0;
  for (let i = 0; i < 6; i++) {
    if (pattern[i]) offset |= bitMasks[i];
  }
  return String.fromCharCode(0x2800 + offset);
}

// Special Braille Indicators
const DOTS_NUMBER_SIGN = [3, 4, 5, 6]; // ⠼
const DOTS_CAPITAL_SIGN = [6];         // ⠠
const DOTS_HALANT = [4];               // ⠈ (Bharati Virama prefix)
const DOTS_NUKTA = [5];                // ⠐ (Bharati Nukta / vocalic-R prefix)

// Shared Digit Patterns (1..9, 0 -> a..j)
const DIGIT_DOTS = {
  '1': [1],
  '2': [1, 2],
  '3': [1, 4],
  '4': [1, 4, 5],
  '5': [1, 5],
  '6': [1, 2, 4],
  '7': [1, 2, 4, 5],
  '8': [1, 2, 5],
  '9': [2, 4],
  '0': [2, 4, 5],
};

// Shared Punctuation (English & Bharati standard)
const PUNCTUATION_DOTS = {
  ' ': [],
  '\n': [],
  '\t': [],
  '.': [2, 5, 6],   // ⠲
  ',': [2],         // ⠂
  '?': [2, 3, 6],   // ⠦
  '!': [2, 3, 5],   // ⠖
  ';': [2, 3],      // ⠆
  ':': [2, 5],      // ⠒
  '-': [3, 6],      // ⠤
  '–': [3, 6],      // ⠤
  '—': [3, 6],      // ⠤
  "'": [3],         // ⠄
  '’': [3],         // ⠄
  '(': [2, 3, 5, 6],// ⠶
  ')': [2, 3, 5, 6],// ⠶
  '/': [3, 4],      // ⠌
  '।': [2, 5, 6],   // ⠲ Devanagari Danda (Purna Viram)
};

// Standard English Braille (Grade 1)
const ENGLISH_LETTERS_DOTS = {
  a: [1],
  b: [1, 2],
  c: [1, 4],
  d: [1, 4, 5],
  e: [1, 5],
  f: [1, 2, 4],
  g: [1, 2, 4, 5],
  h: [1, 2, 5],
  i: [2, 4],
  j: [2, 4, 5],
  k: [1, 3],
  l: [1, 2, 3],
  m: [1, 3, 4],
  n: [1, 3, 4, 5],
  o: [1, 3, 5],
  p: [1, 2, 3, 4],
  q: [1, 2, 3, 4, 5],
  r: [1, 2, 3, 5],
  s: [2, 3, 4],
  t: [2, 3, 4, 5],
  u: [1, 3, 6],
  v: [1, 2, 3, 6],
  w: [2, 4, 5, 6],
  x: [1, 3, 4, 6],
  y: [1, 3, 4, 5, 6],
  z: [1, 3, 5, 6],
};

// Hindi (Devanagari) Bharati Braille Tables
const HINDI_VOWELS_MULTI = {
  'अ': [[1]],
  'आ': [[3, 4, 5]],
  'इ': [[2, 4]],
  'ई': [[3, 5]],
  'उ': [[1, 3, 6]],
  'ऊ': [[1, 2, 5, 6]],
  'ऋ': [DOTS_NUKTA, [1, 2, 3, 5]],
  'ऌ': [DOTS_NUKTA, [1, 2, 3]],
  'ऎ': [[2, 6]],
  'ए': [[1, 5]],
  'ऐ': [[3, 4]],
  'ऒ': [[1, 3, 4, 6]],
  'ओ': [[1, 3, 5]],
  'औ': [[2, 4, 6]],
  // Dependent vowel signs (Matras)
  'ा': [[3, 4, 5]],
  'ि': [[2, 4]],
  'ी': [[3, 5]],
  'ु': [[1, 3, 6]],
  'ू': [[1, 2, 5, 6]],
  'ृ': [DOTS_NUKTA, [1, 2, 3, 5]],
  'ॢ': [DOTS_NUKTA, [1, 2, 3]],
  'ॆ': [[2, 6]],
  'े': [[1, 5]],
  'ै': [[3, 4]],
  'ॊ': [[1, 3, 4, 6]],
  'ो': [[1, 3, 5]],
  'ौ': [[2, 4, 6]],
  // Signs
  'ँ': [[3]],
  'ं': [[5, 6]],
  'ः': [[6]],
};

const HINDI_CONSONANTS_DOTS = {
  'क': [1, 3],
  'ख': [4, 6],
  'ग': [1, 2, 4, 5],
  'घ': [1, 2, 6],
  'ङ': [3, 4, 6],
  'च': [1, 4],
  'छ': [1, 6],
  'ज': [2, 4, 5],
  'झ': [3, 5, 6],
  'ञ': [2, 5],
  'ट': [2, 3, 4, 5, 6],
  'ठ': [2, 4, 5, 6],
  'ड': [1, 2, 4, 6],
  'ढ': [1, 2, 3, 4, 5, 6],
  'ण': [3, 4, 5, 6],
  'त': [2, 3, 4, 5],
  'थ': [1, 4, 5, 6],
  'द': [1, 4, 5],
  'ध': [2, 3, 4, 6],
  'न': [1, 3, 4, 5],
  'ऩ': [1, 3, 4, 5],
  'प': [1, 2, 3, 4],
  'फ': [1, 2, 4],
  'ब': [1, 2],
  'भ': [4, 5],
  'म': [1, 3, 4],
  'य': [1, 3, 4, 5, 6],
  'र': [1, 2, 3, 5],
  'ऱ': [1, 2, 4, 5, 6],
  'ल': [1, 2, 3],
  'ळ': [4, 5, 6],
  'व': [1, 2, 3, 6],
  'श': [1, 4, 6],
  'ष': [1, 2, 3, 4, 6],
  'स': [2, 3, 4],
  'ह': [1, 2, 5],
};

// Precomposed Devanagari Nukta characters -> [Nukta(Dot 5), Base]
const HINDI_NUKTA_BASE = {
  'क़': 'क',
  'ख़': 'ख',
  'ग़': 'ग',
  'ज़': 'ज',
  'ड़': 'ड',
  'ढ़': 'ढ',
  'फ़': 'फ',
  'य़': 'य',
};

const HINDI_DIGITS = {
  '०': '0', '१': '1', '२': '2', '३': '3', '४': '4',
  '५': '5', '६': '6', '७': '7', '८': '8', '९': '9',
};

// Malayalam Bharati Braille Tables
const MALAYALAM_VOWELS_MULTI = {
  'അ': [[1]],
  'ആ': [[3, 4, 5]],
  'ഇ': [[2, 4]],
  'ഈ': [[3, 5]],
  'ഉ': [[1, 3, 6]],
  'ഊ': [[1, 2, 5, 6]],
  'ഋ': [DOTS_NUKTA, [1, 2, 3, 5]],
  'ഌ': [DOTS_NUKTA, [1, 2, 3]],
  'എ': [[2, 6]],
  'ഏ': [[1, 5]],
  'ഐ': [[3, 4]],
  'ഒ': [[1, 3, 4, 6]],
  'ഓ': [[1, 3, 5]],
  'ഔ': [[2, 4, 6]],
  // Dependent vowel signs (Matras)
  'ാ': [[3, 4, 5]],
  'ി': [[2, 4]],
  'ീ': [[3, 5]],
  'ു': [[1, 3, 6]],
  'ൂ': [[1, 2, 5, 6]],
  'ൃ': [DOTS_NUKTA, [1, 2, 3, 5]],
  'െ': [[2, 6]],
  'േ': [[1, 5]],
  'ൈ': [[3, 4]],
  'ൊ': [[1, 3, 4, 6]],
  'ോ': [[1, 3, 5]],
  'ൌ': [[2, 4, 6]],
  'ൗ': [[2, 4, 6]], // AU length mark
  // Signs
  'ം': [[5, 6]],
  'ഃ': [[6]],
};

const MALAYALAM_CONSONANTS_DOTS = {
  'ക': [1, 3],
  'ഖ': [4, 6],
  'ഗ': [1, 2, 4, 5],
  'ഘ': [1, 2, 6],
  'ങ': [3, 4, 6],
  'ച': [1, 4],
  'ഛ': [1, 6],
  'ജ': [2, 4, 5],
  'ഝ': [3, 5, 6],
  'ഞ': [2, 5],
  'ട': [2, 3, 4, 5, 6],
  'ഠ': [2, 4, 5, 6],
  'ഡ': [1, 2, 4, 6],
  'ഢ': [1, 2, 3, 4, 5, 6],
  'ണ': [3, 4, 5, 6],
  'ത': [2, 3, 4, 5],
  'ഥ': [1, 4, 5, 6],
  'ദ': [1, 4, 5],
  'ധ': [2, 3, 4, 6],
  'ന': [1, 3, 4, 5],
  'ഩ': [1, 3, 4, 5],
  'പ': [1, 2, 3, 4],
  'ഫ': [1, 2, 4],
  'ബ': [1, 2],
  'ഭ': [4, 5],
  'മ': [1, 3, 4],
  'യ': [1, 3, 4, 5, 6],
  'ര': [1, 2, 3, 5],
  'റ': [1, 2, 4, 5, 6],
  'ല': [1, 2, 3],
  'ള': [4, 5, 6],
  'ഴ': [1, 2, 3, 5, 6],
  'വ': [1, 2, 3, 6],
  'ശ': [1, 4, 6],
  'ഷ': [1, 2, 3, 4, 6],
  'സ': [2, 3, 4],
  'ഹ': [1, 2, 5],
};

// Malayalam Chillu Letters -> [Dot 4, Consonant]
const MALAYALAM_CHILLU_BASE = {
  'ൺ': 'ണ',
  'ൻ': 'ന',
  'ർ': 'റ',
  'ൽ': 'ല',
  'ൾ': 'ള',
  'ൿ': 'ക',
};

const MALAYALAM_DIGITS = {
  '൦': '0', '൧': '1', '൨': '2', '൩': '3', '൪': '4',
  '൫': '5', '൬': '6', '൭': '7', '൮': '8', '൯': '9',
};

function makeCell(dots, sourceChar, role = 'character') {
  const pattern = dotsToPattern(dots);
  const activeDots = patternToDots(pattern);
  const motors = activeDots.map(d => FINGER_MOTOR_MAP[d - 1].motor);
  return {
    char: sourceChar,
    pattern,
    activeDots,
    motors,
    unicode: patternToUnicode(pattern),
    role,
    supported: true,
  };
}

/**
 * Normalize Indic input text before Bharati Braille encoding.
 * - Normalizes Unicode to NFC
 * - Collapses decomposed Malayalam two-part vowel signs (െ+ാ -> ൊ, േ+ാ -> ോ, െ+ൗ -> ൌ)
 */
export function normalizeForBraille(text, language = 'auto') {
  if (!text || typeof text !== 'string') return '';
  let normalized = text.normalize('NFC');
  if (language === 'ml' || language === 'auto' || /[\u0D00-\u0D7F]/.test(normalized)) {
    normalized = normalized
      .replace(/ൊ/g, 'ൊ')
      .replace(/ോ/g, 'ോ')
      .replace(/ൌ/g, 'ൌ');
  }
  return normalized;
}

export function detectBrailleLanguage(text) {
  if (!text) return 'en';
  if (/[\u0D00-\u0D7F]/.test(text)) return 'ml';
  if (/[\u0900-\u097F]/.test(text)) return 'hi';
  return 'en';
}

/**
 * Encode input text into a sequence of verified 6-dot Braille cells.
 *
 * @param {string} text - Input text to encode
 * @param {object} options
 * @param {'english'|'bharati'} options.system - Braille encoding standard
 * @param {'en'|'hi'|'ml'|'auto'} options.language - Language hint
 * @param {boolean} options.useCapitalSign - Emit Dot 6 before uppercase English letters (default false)
 * @returns {{
 *   normalizedText: string,
 *   system: string,
 *   language: string,
 *   cells: Array,
 *   unicodeText: string,
 *   unsupportedCharacters: Array<{char: string, index: number, codePoint: string}>,
 *   hasUnsupported: boolean
 * }}
 */
export function encodeTextToBraille(text, options = {}) {
  const {
    system = 'bharati',
    language = 'auto',
    useCapitalSign = false,
  } = options;

  if (!text || typeof text !== 'string') {
    return {
      normalizedText: '',
      system,
      language: language === 'auto' ? 'en' : language,
      cells: [],
      unicodeText: '',
      unsupportedCharacters: [],
      hasUnsupported: false,
    };
  }

  const effectiveLang = language === 'auto' ? detectBrailleLanguage(text) : language;
  const normalizedText = normalizeForBraille(text, effectiveLang);
  const chars = Array.from(normalizedText);

  const cells = [];
  const unsupportedCharacters = [];
  let inNumericMode = false;

  const pushUnsupported = (ch, idx) => {
    const codePoint = 'U+' + ch.codePointAt(0).toString(16).toUpperCase().padStart(4, '0');
    unsupportedCharacters.push({ char: ch, index: idx, codePoint });
  };

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];

    // Zero-width joiners/non-joiners in Indic text do not produce tactile cells
    if (ch === '\u200D' || ch === '\u200C') {
      continue;
    }

    // 1. Numerals (ASCII, Devanagari, Malayalam)
    const asciiDigit = DIGIT_DOTS[ch]
      ? ch
      : HINDI_DIGITS[ch] || MALAYALAM_DIGITS[ch] || null;

    if (asciiDigit !== null) {
      if (!inNumericMode) {
        cells.push(makeCell(DOTS_NUMBER_SIGN, '#', 'number_indicator'));
        inNumericMode = true;
      }
      cells.push(makeCell(DIGIT_DOTS[asciiDigit], ch, 'digit'));
      continue;
    }

    // Non-digit resets numeric mode
    inNumericMode = false;

    // 2. Spaces & Punctuation
    if (PUNCTUATION_DOTS[ch] !== undefined) {
      const role = ch.trim() === '' ? 'space' : 'punctuation';
      cells.push(makeCell(PUNCTUATION_DOTS[ch], ch, role));
      continue;
    }

    if (ch === '॥') {
      cells.push(makeCell(PUNCTUATION_DOTS['।'], ch, 'punctuation'));
      cells.push(makeCell(PUNCTUATION_DOTS['।'], ch, 'punctuation'));
      continue;
    }

    if (ch === '"') {
      cells.push(makeCell([2, 3, 6], ch, 'punctuation'));
      continue;
    }

    // 3. Malayalam Script (Bharati Braille)
    if (/[\u0D00-\u0D7F]/.test(ch)) {
      if (system === 'english') {
        pushUnsupported(ch, i);
        continue;
      }

      // Special conjunct: ക്ഷ (ക + ് + ഷ) -> Dots 1-2-3-4-5
      if (ch === 'ക' && chars[i + 1] === '്' && chars[i + 2] === 'ഷ') {
        cells.push(makeCell([1, 2, 3, 4, 5], 'ക്ഷ', 'conjunct'));
        i += 2;
        continue;
      }

      // Chillu letters -> Dot 4 + Base Consonant
      if (MALAYALAM_CHILLU_BASE[ch]) {
        const base = MALAYALAM_CHILLU_BASE[ch];
        cells.push(makeCell(DOTS_HALANT, ch, 'chillu_indicator'));
        cells.push(makeCell(MALAYALAM_CONSONANTS_DOTS[base], ch, 'chillu_base'));
        continue;
      }

      // Malayalam Consonant
      if (MALAYALAM_CONSONANTS_DOTS[ch]) {
        // Check for Virama/Chandrakkala immediately following consonant
        if (chars[i + 1] === '്') {
          cells.push(makeCell(DOTS_HALANT, ch + '്', 'halant_indicator'));
          cells.push(makeCell(MALAYALAM_CONSONANTS_DOTS[ch], ch, 'pure_consonant'));
          i += 1;
          continue;
        }
        cells.push(makeCell(MALAYALAM_CONSONANTS_DOTS[ch], ch, 'consonant'));
        continue;
      }

      // Malayalam Vowels / Matras / Signs
      if (MALAYALAM_VOWELS_MULTI[ch]) {
        for (const dots of MALAYALAM_VOWELS_MULTI[ch]) {
          cells.push(makeCell(dots, ch, 'vowel'));
        }
        continue;
      }

      // Standalone virama
      if (ch === '്') {
        cells.push(makeCell(DOTS_HALANT, ch, 'halant_indicator'));
        continue;
      }

      pushUnsupported(ch, i);
      continue;
    }

    // 4. Devanagari / Hindi Script (Bharati Braille)
    if (/[\u0900-\u097F]/.test(ch)) {
      if (system === 'english') {
        pushUnsupported(ch, i);
        continue;
      }

      // Special Bharati conjuncts: क्ष (क + ् + ष) and ज्ञ (ज + ् + ञ)
      if (ch === 'क' && chars[i + 1] === '्' && chars[i + 2] === 'ष') {
        cells.push(makeCell([1, 2, 3, 4, 5], 'क्ष', 'conjunct'));
        i += 2;
        continue;
      }
      if (ch === 'ज' && chars[i + 1] === '्' && chars[i + 2] === 'ञ') {
        cells.push(makeCell([1, 5, 6], 'ज्ञ', 'conjunct'));
        i += 2;
        continue;
      }

      // Precomposed Nukta consonants (e.g., ड़, ढ़, ज़, फ़)
      if (HINDI_NUKTA_BASE[ch]) {
        const base = HINDI_NUKTA_BASE[ch];
        if (chars[i + 1] === '्') {
          cells.push(makeCell(DOTS_HALANT, ch + '्', 'halant_indicator'));
          cells.push(makeCell(DOTS_NUKTA, ch, 'nukta_indicator'));
          cells.push(makeCell(HINDI_CONSONANTS_DOTS[base], ch, 'pure_consonant'));
          i += 1;
        } else {
          cells.push(makeCell(DOTS_NUKTA, ch, 'nukta_indicator'));
          cells.push(makeCell(HINDI_CONSONANTS_DOTS[base], ch, 'consonant'));
        }
        continue;
      }

      // Devanagari Consonant (also handles trailing Nukta 093C and Halant 094D)
      if (HINDI_CONSONANTS_DOTS[ch]) {
        const hasNukta = chars[i + 1] === '़';
        const afterNuktaIdx = hasNukta ? i + 2 : i + 1;
        const hasHalant = chars[afterNuktaIdx] === '्';

        if (hasHalant) {
          cells.push(makeCell(DOTS_HALANT, ch + (hasNukta ? '़' : '') + '्', 'halant_indicator'));
        }
        if (hasNukta) {
          cells.push(makeCell(DOTS_NUKTA, ch + '़', 'nukta_indicator'));
        }
        cells.push(makeCell(HINDI_CONSONANTS_DOTS[ch], ch, hasHalant ? 'pure_consonant' : 'consonant'));
        i = hasHalant ? afterNuktaIdx : (hasNukta ? i + 1 : i);
        continue;
      }

      // Hindi Vowels / Matras / Signs
      if (HINDI_VOWELS_MULTI[ch]) {
        for (const dots of HINDI_VOWELS_MULTI[ch]) {
          cells.push(makeCell(dots, ch, 'vowel'));
        }
        continue;
      }

      if (ch === '्') {
        cells.push(makeCell(DOTS_HALANT, ch, 'halant_indicator'));
        continue;
      }

      if (ch === '़') {
        cells.push(makeCell(DOTS_NUKTA, ch, 'nukta_indicator'));
        continue;
      }

      pushUnsupported(ch, i);
      continue;
    }

    // 5. English ASCII Letters
    const lower = ch.toLowerCase();
    if (ENGLISH_LETTERS_DOTS[lower]) {
      if (useCapitalSign && ch !== lower && ch === ch.toUpperCase()) {
        cells.push(makeCell(DOTS_CAPITAL_SIGN, ch, 'capital_indicator'));
      }
      cells.push(makeCell(ENGLISH_LETTERS_DOTS[lower], ch, 'letter'));
      continue;
    }

    // Anything else is explicitly unsupported
    pushUnsupported(ch, i);
  }

  return {
    normalizedText,
    system,
    language: effectiveLang,
    cells,
    unicodeText: cells.map(c => c.unicode).join(''),
    unsupportedCharacters,
    hasUnsupported: unsupportedCharacters.length > 0,
  };
}

/**
 * Lookup pattern for a single character (returns null if unsupported, never fakes a dot pattern).
 */
export function getPatternForSingleChar(char, system = 'bharati') {
  if (!char) return null;
  const res = encodeTextToBraille(char, { system, language: 'auto' });
  if (res.hasUnsupported || res.cells.length === 0) {
    return null;
  }
  // Return first primary cell pattern (e.g., for single letter/vowel/consonant)
  return res.cells[res.cells.length - 1].pattern;
}
