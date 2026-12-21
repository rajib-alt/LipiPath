import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GOVT_ERROR_RULE_TABLE,
  calculateGovtWordRule,
  calculateTypingMetrics,
  countGuidedErrorWords,
  countKeystrokeWords,
  evaluatePass,
  formatTimer,
} from './metrics';

test('calculateTypingMetrics uses standard 5-keystroke WPM formula', () => {
  const m = calculateTypingMetrics({
    totalTyped: 150,
    correctTyped: 135,
    errorCount: 15,
    elapsedSec: 60,
  });
  assert.equal(m.grossWpm, 30);
  assert.equal(m.netWpm, 27);
  assert.equal(m.accuracy, 90);
});

test('calculateTypingMetrics clamps net WPM to zero and handles zero elapsed time', () => {
  const empty = calculateTypingMetrics({
    totalTyped: 0,
    correctTyped: 0,
    errorCount: 0,
    elapsedSec: 0,
  });
  assert.equal(empty.grossWpm, 0);
  assert.equal(empty.netWpm, 0);
  assert.equal(empty.accuracy, 100);

  const clamped = calculateTypingMetrics({
    totalTyped: 10,
    correctTyped: 2,
    errorCount: 20,
    elapsedSec: 60,
  });
  assert.equal(clamped.netWpm, 0);
});

test('calculateGovtWordRule enforces 5-keystroke / floored 5% max error rule', () => {
  assert.equal(countKeystrokeWords(100), 20);
  assert.equal(countKeystrokeWords(150), 30);
  assert.equal(countKeystrokeWords(149), 29);

  // Infographic 20-word example: 1 wrong = PASS, 2 wrong = FAIL
  const pass20 = calculateGovtWordRule({ totalWords: 20, errorWords: 1 });
  assert.equal(pass20.maxAllowedErrors, 1);
  assert.equal(pass20.minCorrectWords, 19);
  assert.equal(pass20.correctWords, 19);
  assert.equal(pass20.errorPct, 5);
  assert.equal(pass20.accuracyPct, 95);
  assert.equal(pass20.withinErrorLimit, true);

  const fail20 = calculateGovtWordRule({ totalWords: 20, errorWords: 2 });
  assert.equal(fail20.maxAllowedErrors, 1);
  assert.equal(fail20.errorPct, 10);
  assert.equal(fail20.withinErrorLimit, false);

  // Infographic 30-word row: 1.5 floored to max 1 wrong word
  const r30 = calculateGovtWordRule({ totalWords: 30, errorWords: 2 });
  assert.equal(r30.rawAllowedErrors, 1.5);
  assert.equal(r30.maxAllowedErrors, 1);
  assert.equal(r30.minCorrectWords, 29);
  assert.equal(r30.withinErrorLimit, false);

  // Infographic 50-word row: 2.5 floored to max 2 wrong words
  const r50 = calculateGovtWordRule({ totalWords: 50, errorWords: 2 });
  assert.equal(r50.rawAllowedErrors, 2.5);
  assert.equal(r50.maxAllowedErrors, 2);
  assert.equal(r50.minCorrectWords, 48);
  assert.equal(r50.withinErrorLimit, true);

  // Reference table matches infographic exactly
  assert.deepEqual(
    GOVT_ERROR_RULE_TABLE.map((r) => [
      r.wpm,
      r.keystrokesPerMin,
      r.rawAllowedErrors,
      r.maxAllowedErrors,
      r.minCorrectWords,
    ]),
    [
      [20, 100, 1, 1, 19],
      [30, 150, 1.5, 1, 29],
      [40, 200, 2, 2, 38],
      [50, 250, 2.5, 2, 48],
      [60, 300, 3, 3, 57],
    ]
  );
});

test('countGuidedErrorWords counts each wrong non-space word once', () => {
  const tokens = [
    { isSpace: false },
    { isSpace: true },
    { isSpace: false },
    { isSpace: true },
    { isSpace: false },
  ];
  const steps = [
    { tokenIndex: 0 },
    { tokenIndex: 0 },
    { tokenIndex: 1 },
    { tokenIndex: 2 },
    { tokenIndex: 2 },
    { tokenIndex: 3 },
    { tokenIndex: 4 },
  ];
  const states: Array<'correct' | 'wrong'> = [
    'wrong',
    'wrong', // same word -> still 1 error word
    'correct',
    'correct',
    'wrong', // second word -> 2 error words
    'correct',
    'correct',
  ];
  assert.equal(countGuidedErrorWords(steps, tokens, states), 2);
});

test('evaluatePass checks WPM and 5% whole-word error limit', () => {
  assert.equal(
    evaluatePass({
      netWpm: 20,
      accuracy: 95,
      targetWpm: 20,
      targetAccuracy: 95,
      totalWords: 20,
      errorWords: 1,
    }),
    true
  );
  assert.equal(
    evaluatePass({
      netWpm: 20,
      accuracy: 90,
      targetWpm: 20,
      targetAccuracy: 95,
      totalWords: 20,
      errorWords: 2,
    }),
    false
  );
  assert.equal(evaluatePass({ netWpm: 19, accuracy: 100, targetWpm: 20, targetAccuracy: 95 }), false);
  assert.equal(evaluatePass({ netWpm: 30, accuracy: 92, targetWpm: 25, targetAccuracy: 95 }), false);
});

test('formatTimer pads minutes and seconds properly', () => {
  assert.equal(formatTimer(0), '00:00');
  assert.equal(formatTimer(65), '01:05');
  assert.equal(formatTimer(600), '10:00');
});
