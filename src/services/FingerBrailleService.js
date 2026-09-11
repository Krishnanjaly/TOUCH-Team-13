/**
 * FingerBrailleService.js
 * 
 * Finger Braille Mapping & Flex Sensor Pattern Recognition Engine.
 * 
 * Anatomical Mapping (6 Finger Braille Standard):
 *  Dot 1 (Top Left)    -->  Left Index Finger
 *  Dot 2 (Mid Left)    -->  Left Middle Finger
 *  Dot 3 (Bot Left)    -->  Left Ring Finger
 *  Dot 4 (Top Right)   -->  Right Index Finger
 *  Dot 5 (Mid Right)   -->  Right Middle Finger
 *  Dot 6 (Bot Right)   -->  Right Ring Finger
 */

export const FINGER_MAPPING = [
  { dot: 1, hand: 'Left', finger: 'Index Finger', motor: 'Motor 1', label: 'L-Index', color: '#3b82f6' },
  { dot: 2, hand: 'Left', finger: 'Middle Finger', motor: 'Motor 2', label: 'L-Middle', color: '#6366f1' },
  { dot: 3, hand: 'Left', finger: 'Ring Finger', motor: 'Motor 3', label: 'L-Ring', color: '#8b5cf6' },
  { dot: 4, hand: 'Right', finger: 'Index Finger', motor: 'Motor 4', label: 'R-Index', color: '#ec4899' },
  { dot: 5, hand: 'Right', finger: 'Middle Finger', motor: 'Motor 5', label: 'R-Middle', color: '#f43f5e' },
  { dot: 6, hand: 'Right', finger: 'Ring Finger', motor: 'Motor 6', label: 'R-Ring', color: '#ef4444' }
];

export const ALPHABET_TRAINING_LESSONS = [
  { char: 'A', system: 'English / Bharati', dots: [1], description: 'Tap Dot 1 (Left Index Finger)' },
  { char: 'B', system: 'English / Bharati', dots: [1, 2], description: 'Tap Dot 1 & 2 (Left Index + Left Middle)' },
  { char: 'C', system: 'English / Bharati', dots: [1, 4], description: 'Tap Dot 1 & 4 (Left Index + Right Index)' },
  { char: 'D', system: 'English / Bharati', dots: [1, 4, 5], description: 'Tap Dot 1, 4, 5 (Left Index + Right Index + Right Middle)' },
  { char: 'E', system: 'English / Bharati', dots: [1, 5], description: 'Tap Dot 1 & 5 (Left Index + Right Middle)' },
  { char: 'F', system: 'English / Bharati', dots: [1, 2, 4], description: 'Tap Dot 1, 2, 4 (Left Index + Left Middle + Right Index)' },
  { char: 'G', system: 'English / Bharati', dots: [1, 2, 4, 5], description: 'Tap Dot 1, 2, 4, 5' },
  { char: 'H', system: 'English / Bharati', dots: [1, 2, 5], description: 'Tap Dot 1, 2, 5' },
  { char: 'I', system: 'English / Bharati', dots: [2, 4], description: 'Tap Dot 2 & 4 (Left Middle + Right Index)' },
  { char: 'J', system: 'English / Bharati', dots: [2, 4, 5], description: 'Tap Dot 2, 4, 5' },
  { char: 'क / ക', system: 'Bharati Braille', dots: [1, 3], description: 'Tap Dot 1 & 3 (Left Index + Left Ring)' },
  { char: 'म / മ', system: 'Bharati Braille', dots: [1, 3, 4], description: 'Tap Dot 1, 3, 4' }
];

class FingerBrailleService {
  getFingerForDot(dotNumber) {
    return FINGER_MAPPING.find(f => f.dot === dotNumber);
  }

  evaluatePattern(expectedDots, detectedFlexValues, threshold = 0.5) {
    // expectedDots: array of dot numbers 1..6 e.g. [1, 4]
    // detectedFlexValues: array of 6 float values 0.0..1.0 or booleans
    const expectedPattern = [false, false, false, false, false, false];
    expectedDots.forEach(d => {
      if (d >= 1 && d <= 6) expectedPattern[d - 1] = true;
    });

    const detectedPattern = detectedFlexValues.map(val => (typeof val === 'boolean' ? val : val >= threshold));

    let correctCount = 0;
    const fingerFeedback = [];

    FINGER_MAPPING.forEach((mapping, idx) => {
      const exp = expectedPattern[idx];
      const det = detectedPattern[idx];
      const isMatch = exp === det;

      if (isMatch) {
        correctCount++;
        fingerFeedback.push({
          ...mapping,
          status: 'correct',
          message: `${mapping.hand} ${mapping.finger}: Correct (${exp ? 'Flexed' : 'Relaxed'})`
        });
      } else {
        fingerFeedback.push({
          ...mapping,
          status: 'incorrect',
          message: exp 
            ? `Missed ${mapping.hand} ${mapping.finger}! Should be flexed.` 
            : `Extra movement on ${mapping.hand} ${mapping.finger}! Should be relaxed.`
        });
      }
    });

    const accuracy = Math.round((correctCount / 6) * 100);
    const isFullyCorrect = accuracy === 100;

    return {
      isFullyCorrect,
      accuracy,
      correctCount,
      total: 6,
      expectedPattern,
      detectedPattern,
      fingerFeedback,
      generalFeedback: isFullyCorrect
        ? "Excellent! You formed the exact Finger Braille pattern."
        : `Keep practicing! You got ${correctCount}/6 finger positions correct.`
    };
  }
}

export const fingerBrailleService = new FingerBrailleService();
export default fingerBrailleService;
