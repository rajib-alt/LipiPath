import type { GradeLevel } from '../types';

export const KEYSTROKES_PER_WORD = 5;
export const MAX_ERROR_PCT = 5;
export const MIN_PASS_ACCURACY = 100 - MAX_ERROR_PCT;

export interface GovtErrorEvaluation {
  totalWords: number;
  errorWords: number;
  correctWords: number;
  rawAllowedErrors: number;
  maxAllowedErrors: number;
  minCorrectWords: number;
  errorPct: number;
  accuracyPct: number;
  withinErrorLimit: boolean;
}

export interface GovtRuleReferenceRow {
  wpm: number;
  wordsPerMin: number;
  keystrokesPerMin: number;
  rawAllowedErrors: number;
  maxAllowedErrors: number;
  minCorrectWords: number;
}

export interface GradeBenchmark {
  grade: GradeLevel;
  posts: string;
  bnWpm: number;
  enWpm: number;
  minAccuracy: number;
  typicalDurationMin: number;
  notes: string;
}

export const GRADE_BENCHMARKS: GradeBenchmark[] = [
  {
    grade: 'Grade 13',
    posts: 'Computer Operator',
    bnWpm: 25,
    enWpm: 30,
    minAccuracy: MIN_PASS_ACCURACY,
    typicalDurationMin: 10,
    notes: 'Highest typing speed bar among Grade 13–16 ministry & BCC tests.',
  },
  {
    grade: 'Grade 14',
    posts: 'Data Entry Operator, Steno-typist',
    bnWpm: 20,
    enWpm: 30,
    minAccuracy: MIN_PASS_ACCURACY,
    typicalDurationMin: 10,
    notes: 'Strong English speed paired with clean Bijoy Bangla accuracy.',
  },
  {
    grade: 'Grade 15',
    posts: 'Bench Assistant, Upper Division Asst, Cashier',
    bnWpm: 20,
    enWpm: 25,
    minAccuracy: MIN_PASS_ACCURACY,
    typicalDurationMin: 5,
    notes: 'Common across courts, directorates, and departmental exams.',
  },
  {
    grade: 'Grade 16',
    posts: 'Office Assistant-cum-Computer Typist',
    bnWpm: 20,
    enWpm: 20,
    minAccuracy: MIN_PASS_ACCURACY,
    typicalDurationMin: 5,
    notes: 'Entry benchmark for Bangladesh government ministerial typing tests.',
  },
];

/** Standard 5-keystroke rule: 5 keystrokes = 1 word */
export function countKeystrokeWords(keystrokes: number): number {
  return Math.floor(Math.max(0, keystrokes) / KEYSTROKES_PER_WORD);
}

/**
 * Bangladesh Govt Typing Test 5% Error Rule (whole-word floor):
 *  - Max raw allowed errors = totalWords * 5%
 *  - Max allowed whole-word errors = Math.floor(totalWords * 0.05)
 *    (e.g. 20 -> 1, 30 -> 1.5 floored to 1, 40 -> 2, 50 -> 2.5 floored to 2, 60 -> 3)
 *  - Minimum correct words = totalWords - maxAllowedErrors
 *  - Within limit when totalWords > 0 and errorWords <= maxAllowedErrors
 */
export function calculateGovtWordRule(params: {
  totalWords: number;
  errorWords: number;
  maxErrorPct?: number;
}): GovtErrorEvaluation {
  const totalWords = Math.max(0, Math.floor(params.totalWords));
  const errorWords = Math.max(0, Math.floor(params.errorWords));
  const errorCapPct =
    typeof params.maxErrorPct === 'number' && Number.isFinite(params.maxErrorPct)
      ? Math.max(0, Math.min(100, params.maxErrorPct))
      : MAX_ERROR_PCT;
  const rawAllowedErrors = Math.round(totalWords * (errorCapPct / 100) * 100) / 100;
  const maxAllowedErrors = Math.floor(totalWords * (errorCapPct / 100));
  const minCorrectWords = Math.max(0, totalWords - maxAllowedErrors);
  const correctWords = Math.max(0, totalWords - errorWords);
  const errorPct =
    totalWords > 0 ? Math.round((errorWords / totalWords) * 1000) / 10 : 0;
  const accuracyPct =
    totalWords > 0 ? Math.max(0, Math.round((correctWords / totalWords) * 1000) / 10) : 100;
  const withinErrorLimit = totalWords > 0 && errorWords <= maxAllowedErrors;

  return {
    totalWords,
    errorWords,
    correctWords,
    rawAllowedErrors,
    maxAllowedErrors,
    minCorrectWords,
    errorPct,
    accuracyPct,
    withinErrorLimit,
  };
}

/** Counts unique non-space passage words that have at least one uncorrected wrong keystroke */
export function countGuidedErrorWords(
  steps: Array<{ tokenIndex: number }>,
  tokens: Array<{ isSpace: boolean }>,
  stepStates: Array<'correct' | 'wrong'>
): number {
  const wrongTokenIndices = new Set<number>();
  const len = Math.min(steps.length, stepStates.length);
  for (let i = 0; i < len; i++) {
    if (stepStates[i] !== 'wrong') continue;
    const tokIdx = steps[i].tokenIndex;
    if (tokens[tokIdx] && !tokens[tokIdx].isSpace) {
      wrongTokenIndices.add(tokIdx);
    } else {
      wrongTokenIndices.add(-(i + 1));
    }
  }
  return wrongTokenIndices.size;
}

/** Official 5-keystroke / 5% error reference table for 20, 30, 40, 50, and 60 WPM */
export const GOVT_ERROR_RULE_TABLE: GovtRuleReferenceRow[] = [20, 30, 40, 50, 60].map((wpm) => {
  const rule = calculateGovtWordRule({ totalWords: wpm, errorWords: 0 });
  return {
    wpm,
    wordsPerMin: wpm,
    keystrokesPerMin: wpm * KEYSTROKES_PER_WORD,
    rawAllowedErrors: rule.rawAllowedErrors,
    maxAllowedErrors: rule.maxAllowedErrors,
    minCorrectWords: rule.minCorrectWords,
  };
});

/**
 * Standard Bangladesh Govt / BCC 5-keystroke WPM formula:
 *  - Gross WPM = (totalKeystrokes / 5) / elapsedMinutes
 *  - Net WPM   = max(0, ((totalKeystrokes - uncorrectedErrors) / 5) / elapsedMinutes)
 *    (Equivalent to Gross WPM minus error penalty per minute; clamped to >= 0)
 *  - Accuracy  = (correctKeystrokes / totalKeystrokes) * 100
 */
export function calculateTypingMetrics(params: {
  totalTyped: number;
  correctTyped: number;
  errorCount: number;
  elapsedSec: number;
}): {
  grossWpm: number;
  netWpm: number;
  accuracy: number;
} {
  const { totalTyped, correctTyped, errorCount, elapsedSec } = params;
  if (totalTyped <= 0 || elapsedSec <= 0) {
    return { grossWpm: 0, netWpm: 0, accuracy: 100 };
  }
  const minutes = Math.max(elapsedSec / 60, 1 / 60);
  const gross = (totalTyped / KEYSTROKES_PER_WORD) / minutes;
  const net = Math.max(0, ((totalTyped - errorCount) / KEYSTROKES_PER_WORD) / minutes);
  const acc = Math.max(0, Math.min(100, (correctTyped / totalTyped) * 100));

  return {
    grossWpm: Math.round(gross),
    netWpm: Math.round(net),
    accuracy: Math.round(acc * 10) / 10,
  };
}

export function evaluatePass(params: {
  netWpm: number;
  accuracy: number;
  targetWpm: number;
  targetAccuracy: number;
  totalWords?: number;
  errorWords?: number;
}): boolean {
  if (params.netWpm < params.targetWpm) return false;
  if (typeof params.totalWords === 'number' && typeof params.errorWords === 'number') {
    return calculateGovtWordRule({
      totalWords: params.totalWords,
      errorWords: params.errorWords,
    }).withinErrorLimit;
  }
  return params.accuracy >= params.targetAccuracy;
}

export function formatTimer(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
