/**
 * GestureRecognitionService.js
 *
 * Sensor-based Gesture Processing, Comparison, Finger Feedback, and Recognition Engine:
 *   10 Flex Slots (6 currently mapped on TOUCH_ESP32.ino ADC1; Thumb/Little expandable)
 *   + MPU6050 (Accel m/s² + Gyro °/s)
 *   -> Median / Trimmed-Mean Noise Filtering
 *   -> Polarity-Aware Personalized Calibration (Straight / Bent / MPU Bias)
 *   -> Per-Finger Expected vs Actual Comparison & Specific Finger Correction Feedback
 *   -> Static Hold & Dynamic Sequence Recognition (never fabricates sensor readings or scores)
 */

import { FINGER_STATE_LABELS } from '../data/gestureTemplates.js';

export const TEN_FINGER_SLOTS = [
  { id: 'L_THUMB', hand: 'Left', key: 'thumb', finger: 'Thumb', short: 'T', dot: null, defaultChannel: -1 },
  { id: 'L_INDEX', hand: 'Left', key: 'index', finger: 'Index', short: 'I', dot: 1, defaultChannel: 0 },
  { id: 'L_MIDDLE', hand: 'Left', key: 'middle', finger: 'Middle', short: 'M', dot: 2, defaultChannel: 1 },
  { id: 'L_RING', hand: 'Left', key: 'ring', finger: 'Ring', short: 'R', dot: 3, defaultChannel: 2 },
  { id: 'L_LITTLE', hand: 'Left', key: 'little', finger: 'Little', short: 'P', dot: null, defaultChannel: -1 },
  { id: 'R_THUMB', hand: 'Right', key: 'thumb', finger: 'Thumb', short: 'T', dot: null, defaultChannel: -1 },
  { id: 'R_INDEX', hand: 'Right', key: 'index', finger: 'Index', short: 'I', dot: 4, defaultChannel: 3 },
  { id: 'R_MIDDLE', hand: 'Right', key: 'middle', finger: 'Middle', short: 'M', dot: 5, defaultChannel: 4 },
  { id: 'R_RING', hand: 'Right', key: 'ring', finger: 'Ring', short: 'R', dot: 6, defaultChannel: 5 },
  { id: 'R_LITTLE', hand: 'Right', key: 'little', finger: 'Little', short: 'P', dot: null, defaultChannel: -1 },
];

export const MPU_MOUNT_OPTIONS = [
  { id: 'unassigned', label: 'Unassigned / Configurable' },
  { id: 'dorsum_left', label: 'Left Hand Dorsum (Back)' },
  { id: 'dorsum_right', label: 'Right Hand Dorsum (Back)' },
  { id: 'wrist_left', label: 'Left Wrist' },
  { id: 'wrist_right', label: 'Right Wrist' },
];

export const GESTURE_CALIBRATION_STORAGE_KEY = 'touch_gesture_calibration_v1';
export const MPU_MOUNT_STORAGE_KEY = 'touch_mpu_mount_position';

export function createDefaultCalibration() {
  return {
    straightRaw: Array(10).fill(null),
    bentRaw: Array(10).fill(null),
    polarity: Array(10).fill('uncalibrated'), // 'normal' | 'inverted' | 'uncalibrated'
    mpuBias: null, // { gx, gy, gz }
    neutralAccel: null, // { x, y, z }
    calibratedAt: null,
    isCalibrated: false,
  };
}

export function loadStoredCalibration(storage = typeof window !== 'undefined' ? window.localStorage : null) {
  const fallback = createDefaultCalibration();
  if (!storage || typeof storage.getItem !== 'function') return fallback;
  try {
    const raw = storage.getItem(GESTURE_CALIBRATION_STORAGE_KEY);
    if (!raw) return fallback;
    return { ...fallback, ...JSON.parse(raw) };
  } catch {
    return fallback;
  }
}

export function saveStoredCalibration(calibration, storage = typeof window !== 'undefined' ? window.localStorage : null) {
  if (!storage || typeof storage.setItem !== 'function') return;
  try {
    storage.setItem(GESTURE_CALIBRATION_STORAGE_KEY, JSON.stringify(calibration));
  } catch {
    // ignore storage quota errors
  }
}

export function detectSensorPolarity(straightRaw, bentRaw) {
  if (straightRaw === null || straightRaw === undefined || bentRaw === null || bentRaw === undefined) {
    return 'uncalibrated';
  }
  const diff = Number(bentRaw) - Number(straightRaw);
  if (Math.abs(diff) < 5) return 'uncalibrated';
  return diff < 0 ? 'inverted' : 'normal';
}

/**
 * Maps ESP32 raw ADC array (6 channels on current TOUCH_ESP32.ino, or 10 if expanded)
 * into the 10-finger UI array without inventing readings for unequipped channels.
 */
export function mapRawReadingsToTenFingers(rawArray = []) {
  if (!Array.isArray(rawArray) || rawArray.length === 0) {
    return Array(10).fill(null);
  }

  if (rawArray.length >= 10) {
    return rawArray.slice(0, 10).map((val) => (Number.isFinite(Number(val)) ? Number(val) : null));
  }

  return TEN_FINGER_SLOTS.map((slot) => {
    if (slot.defaultChannel < 0 || rawArray[slot.defaultChannel] === undefined || rawArray[slot.defaultChannel] === null) {
      return null;
    }
    const num = Number(rawArray[slot.defaultChannel]);
    return Number.isFinite(num) ? num : null;
  });
}

/**
 * Trimmed-mean / median filter across sequential sensor frames to suppress ADC and gyro noise.
 */
export function filterSensorSamples(sampleFrames = []) {
  if (!Array.isArray(sampleFrames) || sampleFrames.length === 0) {
    return {
      tenRaw: Array(10).fill(null),
      mpu: { available: false, accel: null, gyro: null },
    };
  }

  const tenRaw = Array(10)
    .fill(null)
    .map((_, fingerIdx) => {
      const vals = sampleFrames
        .map((frame) => frame.tenRaw?.[fingerIdx])
        .filter((v) => v !== null && v !== undefined && Number.isFinite(Number(v)))
        .map(Number)
        .sort((a, b) => a - b);

      if (vals.length === 0) return null;
      if (vals.length >= 3) {
        const inner = vals.slice(1, vals.length - 1);
        return Math.round(inner.reduce((s, v) => s + v, 0) / inner.length);
      }
      return Math.round(vals.reduce((s, v) => s + v, 0) / vals.length);
    });

  const validMpus = sampleFrames.map((f) => f.mpu).filter((m) => m && m.available && m.accel && m.gyro);
  if (validMpus.length === 0) {
    return { tenRaw, mpu: { available: false, accel: null, gyro: null } };
  }

  const avgAxis = (group, key) =>
    Number((validMpus.reduce((s, m) => s + (Number(m[group]?.[key]) || 0), 0) / validMpus.length).toFixed(2));

  return {
    tenRaw,
    mpu: {
      available: true,
      accel: { x: avgAxis('accel', 'x'), y: avgAxis('accel', 'y'), z: avgAxis('accel', 'z') },
      gyro: { x: avgAxis('gyro', 'x'), y: avgAxis('gyro', 'y'), z: avgAxis('gyro', 'z') },
    },
  };
}

/**
 * Normalizes 10-finger raw readings into bending percentages (0..100), handling both
 * normal and reversed (inverted) voltage-divider sensor polarity cleanly.
 */
export function normalizeTenFingers(tenRaw = [], calibration = createDefaultCalibration()) {
  return tenRaw.map((raw, idx) => {
    if (raw === null || raw === undefined || Number.isNaN(Number(raw))) return null;
    const min = calibration?.straightRaw?.[idx];
    const max = calibration?.bentRaw?.[idx];
    if (min === null || min === undefined || max === null || max === undefined) {
      return null;
    }
    const span = Number(max) - Number(min);
    if (Math.abs(span) < 5) {
      return null;
    }
    // Negative span handles reversed sensor polarity cleanly
    const pct = ((Number(raw) - Number(min)) / span) * 100;
    return Math.round(Math.max(0, Math.min(100, pct)));
  });
}

/**
 * Analyses a time-series of frames for dynamic gesture trajectory vs steady hold.
 */
export function analyzeMovementSequence(sampleFrames = [], calibration = createDefaultCalibration()) {
  if (!Array.isArray(sampleFrames) || sampleFrames.length === 0) {
    return {
      frameCount: 0,
      durationMs: 0,
      peakAngularSpeed: null,
      accelDelta: null,
      dynamicMotionDetected: false,
      steadyHold: false,
      initialPct: Array(10).fill(null),
      finalPct: Array(10).fill(null),
    };
  }

  const firstTs = sampleFrames[0].timestamp || 0;
  const lastTs = sampleFrames[sampleFrames.length - 1].timestamp || 0;
  const durationMs = Math.max(0, lastTs - firstTs);

  const initialFiltered = filterSensorSamples(sampleFrames.slice(0, Math.min(2, sampleFrames.length)));
  const finalFiltered = filterSensorSamples(sampleFrames.slice(Math.max(0, sampleFrames.length - 2)));
  const initialPct = normalizeTenFingers(initialFiltered.tenRaw, calibration);
  const finalPct = normalizeTenFingers(finalFiltered.tenRaw, calibration);

  let flexShiftMax = 0;
  for (let i = 0; i < 10; i++) {
    if (initialPct[i] !== null && finalPct[i] !== null) {
      flexShiftMax = Math.max(flexShiftMax, Math.abs(finalPct[i] - initialPct[i]));
    }
  }

  const mpus = sampleFrames.map((f) => f.mpu).filter((m) => m && m.available && m.gyro && m.accel);
  let peakAngularSpeed = null;
  let accelDelta = null;

  if (mpus.length > 0) {
    const bias = calibration?.mpuBias || { gx: 0, gy: 0, gz: 0 };
    const speeds = mpus.map((m) => {
      const gx = Number(m.gyro.x) - (bias.gx || 0);
      const gy = Number(m.gyro.y) - (bias.gy || 0);
      const gz = Number(m.gyro.z) - (bias.gz || 0);
      return Math.sqrt(gx * gx + gy * gy + gz * gz);
    });
    peakAngularSpeed = Number(Math.max(...speeds).toFixed(1));

    const firstAcc = mpus[0].accel;
    const accMags = mpus.map((m) =>
      Math.sqrt(
        (m.accel.x - firstAcc.x) ** 2 +
        (m.accel.y - firstAcc.y) ** 2 +
        (m.accel.z - firstAcc.z) ** 2
      )
    );
    accelDelta = Number(Math.max(...accMags).toFixed(2));
  }

  const dynamicMotionDetected =
    (peakAngularSpeed !== null && peakAngularSpeed >= 22) ||
    (accelDelta !== null && accelDelta >= 1.2) ||
    flexShiftMax >= 18;

  const steadyHold =
    peakAngularSpeed !== null ? peakAngularSpeed < 22 && flexShiftMax < 15 : flexShiftMax < 15;

  return {
    frameCount: sampleFrames.length,
    durationMs,
    peakAngularSpeed,
    accelDelta,
    flexShiftMax,
    dynamicMotionDetected,
    steadyHold,
    initialPct,
    finalPct,
  };
}

/**
 * Compares all 10 actual normalized finger percentages against a character's template specs.
 * Possible statuses:
 *   MATCH | TOO STRAIGHT | TOO BENT | INCORRECT POSITION | NOT REQUIRED | WAITING FOR DATA
 */
export function compareExpectedVsActualFingers(template, actualPctTen = Array(10).fill(null)) {
  const tolerance = Number(template?.tolerance ?? 12);

  return TEN_FINGER_SLOTS.map((slot, idx) => {
    const handKey = slot.hand === 'Left' ? 'left' : 'right';
    const spec = template?.fingerPositions?.[handKey]?.[slot.key] || {
      state: 'reference_pending',
      minBend: null,
      maxBend: null,
    };
    const expectedLabel = FINGER_STATE_LABELS[spec.state] || spec.state || 'Reference Pending';
    const hasBounds = spec.minBend !== null && spec.minBend !== undefined && spec.maxBend !== null && spec.maxBend !== undefined;
    const expectedRangeText = hasBounds ? `${spec.minBend}–${spec.maxBend}%` : 'Pending cal.';
    const actualPct = actualPctTen[idx] !== undefined ? actualPctTen[idx] : null;

    if (spec.state === 'not_required') {
      return {
        ...slot,
        expectedState: spec.state,
        expectedLabel,
        expectedRangeText: 'Optional',
        actualPct,
        status: 'NOT REQUIRED',
        errorDirection: null,
      };
    }

    if (!template?.verified || !hasBounds || actualPct === null) {
      return {
        ...slot,
        expectedState: spec.state,
        expectedLabel,
        expectedRangeText,
        actualPct,
        status: 'WAITING FOR DATA',
        errorDirection: null,
      };
    }

    const minAllowed = Math.max(0, Number(spec.minBend) - tolerance);
    const maxAllowed = Math.min(100, Number(spec.maxBend) + tolerance);

    if (actualPct >= minAllowed && actualPct <= maxAllowed) {
      return {
        ...slot,
        expectedState: spec.state,
        expectedLabel,
        expectedRangeText,
        actualPct,
        status: 'MATCH',
        errorDirection: null,
      };
    }

    if (actualPct < minAllowed) {
      return {
        ...slot,
        expectedState: spec.state,
        expectedLabel,
        expectedRangeText,
        actualPct,
        status: slot.key === 'thumb' ? 'INCORRECT POSITION' : 'TOO STRAIGHT',
        errorDirection: 'bend_more',
      };
    }

    return {
      ...slot,
      expectedState: spec.state,
      expectedLabel,
      expectedRangeText,
      actualPct,
      status: slot.key === 'thumb' ? 'INCORRECT POSITION' : 'TOO BENT',
      errorDirection: 'straighten',
    };
  });
}

/**
 * Generates exact, finger-specific corrective feedback derived strictly from sensor comparisons.
 */
export function buildIndividualFingerFeedback({
  comparisons = [],
  template,
  calibration,
  hasSensorData = false,
  motionAnalysis = null,
}) {
  if (!hasSensorData) {
    return {
      headline: 'Waiting for sensor readings.',
      items: [],
    };
  }

  if (!calibration?.isCalibrated) {
    return {
      headline: 'Calibrate straight and bent finger positions before comparing.',
      items: [],
    };
  }

  if (!template?.verified) {
    return {
      headline: `Waiting for verified template data for "${template?.character || ''}". Record reference ranges from the glove or load verified chart bounds.`,
      items: [],
    };
  }

  const issues = [];
  for (const row of comparisons) {
    const label = `${row.hand.toLowerCase()} ${row.finger.toLowerCase()}`;
    if (row.status === 'TOO STRAIGHT') {
      issues.push({
        fingerId: row.id,
        severity: 'error',
        text: `Your ${label} finger needs to bend more (${row.actualPct}% vs ${row.expectedRangeText}).`,
      });
    } else if (row.status === 'TOO BENT') {
      issues.push({
        fingerId: row.id,
        severity: 'error',
        text: `Straighten your ${label} finger (${row.actualPct}% vs ${row.expectedRangeText}).`,
      });
    } else if (row.status === 'INCORRECT POSITION') {
      issues.push({
        fingerId: row.id,
        severity: 'error',
        text: `Adjust your ${row.hand.toLowerCase()} thumb position (${row.actualPct}% vs ${row.expectedRangeText}).`,
      });
    }
  }

  if (template.gestureType === 'dynamic' && motionAnalysis && !motionAnalysis.dynamicMotionDetected) {
    issues.push({
      fingerId: 'MOTION',
      severity: 'warn',
      text: 'This is a dynamic gesture. Perform the full movement sequence smoothly.',
    });
  } else if (
    template.gestureType === 'dynamic' &&
    motionAnalysis?.peakAngularSpeed !== null &&
    motionAnalysis.peakAngularSpeed > 260
  ) {
    issues.push({
      fingerId: 'MOTION_FAST',
      severity: 'warn',
      text: 'Repeat the movement more slowly.',
    });
  } else if (template.gestureType === 'static' && motionAnalysis?.peakAngularSpeed !== null && motionAnalysis.peakAngularSpeed > 45) {
    issues.push({
      fingerId: 'HOLD_STEADY',
      severity: 'warn',
      text: 'Hold the gesture steadily.',
    });
  }

  if (issues.length === 0) {
    return {
      headline: `All required finger positions match "${template.character}".`,
      items: [],
    };
  }

  return {
    headline: issues[0].text,
    items: issues,
  };
}

function scoreTemplateMatch(template, actualPctTen) {
  if (!template?.verified) return null;
  let evaluated = 0;
  let matched = 0;
  let totalNormalizedError = 0;
  const tol = Number(template.tolerance ?? 12);

  for (let i = 0; i < TEN_FINGER_SLOTS.length; i++) {
    const slot = TEN_FINGER_SLOTS[i];
    const handKey = slot.hand === 'Left' ? 'left' : 'right';
    const spec = template.fingerPositions?.[handKey]?.[slot.key];
    const actual = actualPctTen[i];

    if (!spec || spec.state === 'not_required') continue;
    if (spec.minBend === null || spec.maxBend === null || actual === null) continue;

    evaluated++;
    const minAllowed = Math.max(0, spec.minBend - tol);
    const maxAllowed = Math.min(100, spec.maxBend + tol);
    const center = (spec.minBend + spec.maxBend) / 2;
    const dist = actual >= minAllowed && actual <= maxAllowed ? 0 : Math.min(Math.abs(actual - minAllowed), Math.abs(actual - maxAllowed));

    if (dist === 0) matched++;
    totalNormalizedError += Math.min(1, Math.abs(actual - center) / 100);
  }

  if (evaluated === 0) return null;
  const similarity = Math.max(0, Math.round((1 - totalNormalizedError / evaluated) * 100));
  return {
    character: template.character,
    evaluated,
    matched,
    similarity,
    isExactMatch: matched === evaluated,
  };
}

/**
 * Runs complete static/dynamic recognition pipeline across sequential ESP32 frames.
 * Never fabricates verification if hardware is disconnected, uncalibrated, or template is unverified.
 */
export function recognizeGestureFromFrames({
  sampleFrames = [],
  calibration = createDefaultCalibration(),
  template,
  allTemplates = [],
}) {
  const filtered = filterSensorSamples(sampleFrames);
  const hasAnySensor = filtered.tenRaw.some((v) => v !== null && v !== undefined);

  if (!hasAnySensor) {
    return {
      status: 'sensor_error',
      detectedChar: null,
      matchScore: null,
      normalizedTen: Array(10).fill(null),
      comparisons: compareExpectedVsActualFingers(template, Array(10).fill(null)),
      motionAnalysis: analyzeMovementSequence(sampleFrames, calibration),
      feedback: {
        headline: 'Waiting for sensor readings.',
        items: [],
      },
      message: 'Required ESP32 flex sensor readings are unavailable.',
    };
  }

  const normalizedTen = normalizeTenFingers(filtered.tenRaw, calibration);
  const motionAnalysis = analyzeMovementSequence(sampleFrames, calibration);
  const comparisons = compareExpectedVsActualFingers(template, normalizedTen);
  const feedback = buildIndividualFingerFeedback({
    comparisons,
    template,
    calibration,
    hasSensorData: true,
    motionAnalysis,
  });

  if (!calibration?.isCalibrated) {
    return {
      status: 'low_confidence',
      detectedChar: null,
      matchScore: null,
      normalizedTen,
      comparisons,
      motionAnalysis,
      feedback,
      message: 'Flex sensor calibration is incomplete. Complete Straight and Bent calibration first.',
    };
  }

  if (!template?.verified) {
    return {
      status: 'low_confidence',
      detectedChar: null,
      matchScore: null,
      normalizedTen,
      comparisons,
      motionAnalysis,
      feedback,
      message: `Template for "${template?.character || ''}" is unverified. Capture a verified reference template from your glove first.`,
    };
  }

  if (template.gestureType === 'dynamic' && sampleFrames.length < 2) {
    return {
      status: 'low_confidence',
      detectedChar: null,
      matchScore: null,
      normalizedTen,
      comparisons,
      motionAnalysis,
      feedback,
      message: 'Dynamic gesture requires a multi-frame movement sequence.',
    };
  }

  const targetScore = scoreTemplateMatch(template, normalizedTen);
  const candidateScores = allTemplates
    .filter((t) => t.verified)
    .map((t) => scoreTemplateMatch(t, normalizedTen))
    .filter(Boolean)
    .sort((a, b) => b.similarity - a.similarity);

  const topCandidate = candidateScores[0] || targetScore;

  if (!targetScore || targetScore.evaluated === 0) {
    return {
      status: 'low_confidence',
      detectedChar: null,
      matchScore: null,
      normalizedTen,
      comparisons,
      motionAnalysis,
      feedback,
      message: 'Not enough mapped calibrated channels overlap with this character template.',
    };
  }

  if (template.gestureType === 'dynamic' && !motionAnalysis.dynamicMotionDetected) {
    return {
      status: 'low_confidence',
      detectedChar: topCandidate?.character || null,
      matchScore: targetScore.similarity,
      normalizedTen,
      comparisons,
      motionAnalysis,
      feedback,
      message: 'Dynamic movement was not detected. Repeat the full gesture trajectory.',
    };
  }

  if (targetScore.isExactMatch && targetScore.similarity >= 65) {
    return {
      status: 'correct',
      detectedChar: template.character,
      matchScore: targetScore.similarity,
      normalizedTen,
      comparisons,
      motionAnalysis,
      feedback,
      message: `Matched "${template.character}" (${targetScore.matched}/${targetScore.evaluated} fingers within calibrated target range).`,
    };
  }

  if (targetScore.similarity < 45 && (!topCandidate || topCandidate.similarity < 55)) {
    return {
      status: 'low_confidence',
      detectedChar: null,
      matchScore: targetScore.similarity,
      normalizedTen,
      comparisons,
      motionAnalysis,
      feedback,
      message: 'Uncertain finger reading. Adjust fingers clearly and reproduce the gesture again.',
    };
  }

  return {
    status: 'incorrect',
    detectedChar: topCandidate?.isExactMatch ? topCandidate.character : null,
    matchScore: targetScore.similarity,
    normalizedTen,
    comparisons,
    motionAnalysis,
    feedback,
    message: feedback.headline || `One or more finger positions do not match "${template.character}".`,
  };
}

/**
 * Builds a character template from recorded physical ESP32 sensor frames so users can capture
 * verified static finger ranges or dynamic sequences from real hardware.
 */
export function buildVerifiedTemplateFromFrames({ template, sampleFrames = [], calibration }) {
  const filtered = filterSensorSamples(sampleFrames);
  const norm = normalizeTenFingers(filtered.tenRaw, calibration);
  const motion = analyzeMovementSequence(sampleFrames, calibration);

  const buildHand = (offset) => {
    const handObj = {};
    TEN_FINGER_SLOTS.slice(offset, offset + 5).forEach((slot, idx) => {
      const pct = norm[offset + idx];
      if (pct === null) {
        handObj[slot.key] = { state: 'not_required', minBend: null, maxBend: null };
        return;
      }
      const state =
        pct <= 20
          ? 'fully_extended'
          : pct <= 45
            ? 'relaxed'
            : pct <= 65
              ? 'partially_bent'
              : pct <= 80
                ? 'curved'
                : 'fully_bent';
      handObj[slot.key] = {
        state,
        minBend: Math.max(0, pct - 12),
        maxBend: Math.min(100, pct + 12),
      };
    });
    return handObj;
  };

  return {
    ...template,
    fingerPositions: {
      left: buildHand(0),
      right: buildHand(5),
    },
    orientation: filtered.mpu?.available ? { neutralAccel: filtered.mpu.accel, neutralGyro: filtered.mpu.gyro } : null,
    movementSequence:
      template.gestureType === 'dynamic'
        ? {
            durationMs: motion.durationMs,
            initialPct: motion.initialPct,
            finalPct: motion.finalPct,
            peakAngularSpeed: motion.peakAngularSpeed,
            accelDelta: motion.accelDelta,
          }
        : null,
    verified: true,
    calibrationRequired: false,
    templateVersion: '1.0-hardware-recorded',
  };
}
