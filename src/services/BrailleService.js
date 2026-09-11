/**
 * BrailleService.js
 * 
 * Language-Specific Braille Conversion & 6-Dot Pattern Generator.
 * Supports standard English Braille and Bharati Braille (for Hindi & Malayalam).
 * 
 * 6-Dot Standard Grid:
 *  Dot 1 (Top Left)     |  Dot 4 (Top Right)
 *  Dot 2 (Mid Left)     |  Dot 5 (Mid Right)
 *  Dot 3 (Bottom Left)  |  Dot 6 (Bottom Right)
 */

// English Braille 6-dot mapping table
const ENGLISH_BRAILLE = {
  'A': [1, 0, 0, 0, 0, 0], // Dot 1
  'B': [1, 1, 0, 0, 0, 0], // Dot 1, 2
  'C': [1, 0, 0, 1, 0, 0], // Dot 1, 4
  'D': [1, 0, 0, 1, 1, 0], // Dot 1, 4, 5
  'E': [1, 0, 0, 0, 1, 0], // Dot 1, 5
  'F': [1, 1, 0, 1, 0, 0], // Dot 1, 2, 4
  'G': [1, 1, 0, 1, 1, 0], // Dot 1, 2, 4, 5
  'H': [1, 1, 0, 0, 1, 0], // Dot 1, 2, 5
  'I': [0, 1, 0, 1, 0, 0], // Dot 2, 4
  'J': [0, 1, 0, 1, 1, 0], // Dot 2, 4, 5
  'K': [1, 0, 1, 0, 0, 0], // Dot 1, 3
  'L': [1, 1, 1, 0, 0, 0], // Dot 1, 2, 3
  'M': [1, 0, 1, 1, 0, 0], // Dot 1, 3, 4
  'N': [1, 0, 1, 1, 1, 0], // Dot 1, 3, 4, 5
  'O': [1, 0, 1, 0, 1, 0], // Dot 1, 3, 5
  'P': [1, 1, 1, 1, 0, 0], // Dot 1, 2, 3, 4
  'Q': [1, 1, 1, 1, 1, 0], // Dot 1, 2, 3, 4, 5
  'R': [1, 1, 1, 0, 1, 0], // Dot 1, 2, 3, 5
  'S': [0, 1, 1, 1, 0, 0], // Dot 2, 3, 4
  'T': [0, 1, 1, 1, 1, 0], // Dot 2, 3, 4, 5
  'U': [1, 0, 1, 0, 0, 1], // Dot 1, 3, 6
  'V': [1, 1, 1, 0, 0, 1], // Dot 1, 2, 3, 6
  'W': [0, 1, 0, 1, 1, 1], // Dot 2, 4, 5, 6
  'X': [1, 0, 1, 1, 0, 1], // Dot 1, 3, 4, 6
  'Y': [1, 0, 1, 1, 1, 1], // Dot 1, 3, 4, 5, 6
  'Z': [1, 0, 1, 0, 1, 1], // Dot 1, 3, 5, 6
  ' ': [0, 0, 0, 0, 0, 0], // Space
  '.': [0, 1, 0, 0, 1, 1],
  ',': [0, 1, 0, 0, 0, 0],
  '1': [1, 0, 0, 0, 0, 0],
  '2': [1, 1, 0, 0, 0, 0],
  '3': [1, 0, 0, 1, 0, 0],
  '4': [1, 0, 0, 1, 1, 0],
  '5': [1, 0, 0, 0, 1, 0],
  '6': [1, 1, 0, 1, 0, 0],
  '7': [1, 1, 0, 1, 1, 0],
  '8': [1, 1, 0, 0, 1, 0],
  '9': [0, 1, 0, 1, 0, 0],
  '0': [0, 1, 0, 1, 1, 0]
};

// Bharati Braille mapping table (National Braille Code for Indian Languages)
const BHARATI_BRAILLE = {
  // Swar / Vowels (Hindi Devanagari & Malayalam equivalents)
  'अ': [1, 0, 0, 0, 0, 0], // अ / അ (Dot 1)
  'അ': [1, 0, 0, 0, 0, 0],
  'आ': [0, 1, 0, 1, 0, 1], // आ / ആ (Dot 3, 4, 5 -> or standard Bharati 1,3,5 / 3,4,5)
  'ആ': [0, 1, 0, 1, 0, 1],
  'इ': [0, 1, 0, 1, 0, 0], // इ / ഇ (Dot 2, 4)
  'ഇ': [0, 1, 0, 1, 0, 0],
  'ई': [0, 1, 0, 0, 1, 0], // ई / ഈ
  'ഈ': [0, 1, 0, 0, 1, 0],
  'उ': [1, 0, 1, 0, 0, 1], // उ / ഉ (Dot 1, 3, 6)
  'ഉ': [1, 0, 1, 0, 0, 1],
  'ए': [1, 0, 0, 0, 1, 0], // ए / എ (Dot 1, 5)
  'എ': [1, 0, 0, 0, 1, 0],
  'ओ': [1, 0, 1, 0, 1, 0], // ओ / ഒ (Dot 1, 3, 5)
  'ഒ': [1, 0, 1, 0, 1, 0],

  // Vyanjan / Consonants
  'क': [1, 0, 1, 0, 0, 0], // क / ക (K - Dot 1, 3)
  'ക': [1, 0, 1, 0, 0, 0],
  'ख': [1, 0, 0, 0, 0, 1], // ख / ഖ (Kh)
  'ഖ': [1, 0, 0, 0, 0, 1],
  'ग': [1, 1, 0, 1, 1, 0], // ग / ഗ (G - Dot 1, 2, 4, 5)
  'ഗ': [1, 1, 0, 1, 1, 0],
  'च': [1, 0, 0, 1, 0, 0], // च / ച (C - Dot 1, 4)
  'ച': [1, 0, 0, 1, 0, 0],
  'ज': [0, 1, 0, 1, 1, 0], // ज / ജ (J - Dot 2, 4, 5)
  'ജ': [0, 1, 0, 1, 1, 0],
  'त': [0, 1, 1, 1, 1, 0], // त / ത (T - Dot 2, 3, 4, 5)
  'ത': [0, 1, 1, 1, 1, 0],
  'द': [1, 0, 0, 1, 1, 0], // द / ദ (D - Dot 1, 4, 5)
  'ദ': [1, 0, 0, 1, 1, 0],
  'न': [1, 0, 1, 1, 1, 0], // न / ന (N - Dot 1, 3, 4, 5)
  'ന': [1, 0, 1, 1, 1, 0],
  'प': [1, 1, 1, 1, 0, 0], // प / പ (P - Dot 1, 2, 3, 4)
  'പ': [1, 1, 1, 1, 0, 0],
  'फ': [1, 1, 0, 1, 0, 0], // फ / ഫ (F - Dot 1, 2, 4)
  'ഫ': [1, 1, 0, 1, 0, 0],
  'ब': [1, 1, 0, 0, 0, 0], // ब / ബ (B - Dot 1, 2)
  'ബ': [1, 1, 0, 0, 0, 0],
  'म': [1, 0, 1, 1, 0, 0], // म / മ (M - Dot 1, 3, 4)
  'മ': [1, 0, 1, 1, 0, 0],
  'य': [1, 0, 1, 1, 1, 1], // य / യ (Y - Dot 1, 3, 4, 5, 6)
  'യ': [1, 0, 1, 1, 1, 1],
  'र': [1, 1, 1, 0, 1, 0], // र / ര (R - Dot 1, 2, 3, 5)
  'ര': [1, 1, 1, 0, 1, 0],
  'ल': [1, 1, 1, 0, 0, 0], // ल / ല (L - Dot 1, 2, 3)
  'ല': [1, 1, 1, 0, 0, 0],
  'व': [1, 1, 1, 0, 0, 1], // व / വ (V - Dot 1, 2, 3, 6)
  'വ': [1, 1, 1, 0, 0, 1],
  'स': [0, 1, 1, 1, 0, 0], // स / സ (S - Dot 2, 3, 4)
  'സ': [0, 1, 1, 1, 0, 0],
  'ह': [1, 1, 0, 0, 1, 0], // ह / ഹ (H - Dot 1, 2, 5)
  'ഹ': [1, 1, 0, 0, 1, 0],
  'ഴ': [0, 1, 1, 0, 1, 1]  // Special Malayalam 'Zha'
};

class BrailleService {
  constructor() {
    this.selectedSystem = 'bharati'; // 'english' or 'bharati'
  }

  setBrailleSystem(system) {
    this.selectedSystem = system;
  }

  getPatternForChar(char, system = this.selectedSystem) {
    if (!char) return [0, 0, 0, 0, 0, 0];
    const upper = char.toUpperCase();

    if (system === 'bharati') {
      if (BHARATI_BRAILLE[char]) return BHARATI_BRAILLE[char];
      if (ENGLISH_BRAILLE[upper]) return ENGLISH_BRAILLE[upper];
    } else {
      if (ENGLISH_BRAILLE[upper]) return ENGLISH_BRAILLE[upper];
      if (BHARATI_BRAILLE[char]) return BHARATI_BRAILLE[char];
    }

    // Default fallback pattern
    return [1, 0, 0, 0, 0, 0];
  }

  textToBraillePatterns(text, system = this.selectedSystem) {
    if (!text) return [];
    const characters = Array.from(text);
    return characters.map(char => {
      const pattern = this.getPatternForChar(char, system);
      const activeDots = [];
      pattern.forEach((active, index) => {
        if (active) activeDots.push(index + 1);
      });

      return {
        char,
        pattern, // 6 boolean array
        activeDots, // array of active dot numbers (1..6)
        unicode: this.getUnicodeBrailleSymbol(pattern)
      };
    });
  }

  getUnicodeBrailleSymbol(pattern) {
    // Braille Unicode Block offset U+2800
    // Dot 1=0x01, Dot 2=0x02, Dot 3=0x04, Dot 4=0x08, Dot 5=0x10, Dot 6=0x20
    const bitMasks = [0x01, 0x02, 0x04, 0x08, 0x10, 0x20];
    let offset = 0;
    pattern.forEach((val, idx) => {
      if (val) offset |= bitMasks[idx];
    });
    return String.fromCharCode(0x2800 + offset);
  }
}

export const brailleService = new BrailleService();
export default brailleService;
