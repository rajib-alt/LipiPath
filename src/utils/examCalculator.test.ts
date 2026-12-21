import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_BACKSPACE_PENALTY_WEIGHT,
  EXAM_RULE_PRESETS,
  analyzeWordAndClusterErrors,
  buildWordDiff,
  calculateExamTypingMetrics,
  compareUnicodeClusters,
  countUnicodeClusters,
  segmentBanglaClusters,
} from './examCalculator';

test('segmentBanglaClusters groups conjuncts, reph, kars, nukta, and signs accurately', () => {
  assert.deepEqual(segmentBanglaClusters('বাংলা'), ['বাং', 'লা']);
  assert.deepEqual(segmentBanglaClusters('ক্ষেত্রে'), ['ক্ষে', 'ত্রে']);
  assert.deepEqual(segmentBanglaClusters('কর্ম'), ['ক', 'র্ম']);
  assert.deepEqual(segmentBanglaClusters('পড়াশোনা'), ['প', 'ড়া', 'শো', 'না']);
  assert.deepEqual(segmentBanglaClusters('রাষ্ট্র'), ['রা', 'ষ্ট্র']);
  assert.deepEqual(segmentBanglaClusters('ব্যবস্থা'), ['ব্য', 'ব', 'স্থা']);
  assert.deepEqual(segmentBanglaClusters('গণপ্রজাতন্ত্রী'), ['গ', 'ণ', 'প্র', 'জা', 'ত', 'ন্ত্রী']);

  // Decomposed nukta (ড + ়) normalizes into the same cluster count as precomposed ড়
  const decomposed = '\u09A1\u09BC\u09BE';
  const composed = '\u09DC\u09BE';
  assert.deepEqual(segmentBanglaClusters(decomposed), ['ড়া']);
  assert.deepEqual(segmentBanglaClusters(composed), ['ড়া']);
  assert.equal(countUnicodeClusters('গণপ্রজাতন্ত্রী বাংলাদেশ', 'bn', { excludeSpaces: true }), 10);

  // Invisible ZWNJ/ZWJ stripped so visually identical text matches
  assert.deepEqual(segmentBanglaClusters('ব\u200D্যবস্থা'), segmentBanglaClusters('ব্যবস্থা'));
});

test('compareUnicodeClusters treats a wrong Bangla conjunct as 1 cluster error', () => {
  const cmp = compareUnicodeClusters('ক্ষেত্রে', 'কত্রে', 'bn');
  assert.equal(cmp.expectedClusters, 2);
  assert.equal(cmp.typedClusters, 2);
  assert.equal(cmp.correctClusters, 1); // 'ত্রে' matches
  assert.equal(cmp.errorClusters, 1);   // 'ক্ষে' vs 'ক' = 1 cluster error
  assert.equal(cmp.clusterAccuracyPct, 50);

  // Exact match across decomposed vs precomposed nukta
  const nuktaMatch = compareUnicodeClusters('প\u09A1\u09BCা', 'প\u09DCা', 'bn');
  assert.equal(nuktaMatch.errorClusters, 0);
  assert.equal(nuktaMatch.clusterAccuracyPct, 100);
});

test('analyzeWordAndClusterErrors counts whole-word, omitted, and Bangla cluster errors', () => {
  const res = analyzeWordAndClusterErrors(
    'বাংলাদেশ একটি স্বাধীন রাষ্ট্র',
    'বাংলাদেশ একটি স্বাধিন',
    'bn'
  );
  assert.equal(res.totalExpectedWords, 4);
  assert.equal(res.typedWords, 3);
  assert.equal(res.correctWords, 2);
  assert.equal(res.wrongWords, 1);
  assert.equal(res.omittedWords, 1);
  assert.deepEqual(res.missedSamples, ['স্বাধীন']);
  // Only 'ধী' vs 'ধি' differs inside 'স্বাধীন' (3 clusters: স্বা, ধী, ন)
  assert.equal(res.clusterStats.errorClusters, 1);
  assert.ok(res.clusterStats.clusterAccuracyPct > 80);
});

test('buildWordDiff flags correct, wrong, omitted, and extra words cleanly', () => {
  const diffBn = buildWordDiff('বাংলাদেশ একটি স্বাধীন রাষ্ট্র', 'বাংলাদেশ একটি স্বাধিন', 'bn');
  assert.deepEqual(diffBn.summary, { correct: 2, wrong: 1, omitted: 1, extra: 0 });
  assert.equal(diffBn.items[2].status, 'wrong');
  assert.equal(diffBn.items[2].expected, 'স্বাধীন');
  assert.equal(diffBn.items[2].typed, 'স্বাধিন');
  assert.equal(diffBn.items[2].clusterErrors, 1);
  assert.equal(diffBn.items[3].status, 'omitted');

  const diffExtra = buildWordDiff('public office', 'public office desk', 'en');
  assert.deepEqual(diffExtra.summary, { correct: 2, wrong: 0, omitted: 0, extra: 1 });
  assert.equal(diffExtra.items[2].status, 'extra');
  assert.equal(diffExtra.items[2].typed, 'desk');
});

test('EXAM_RULE_PRESETS configure strict, standard, and lenient penalties and error caps', () => {
  const lenient = calculateExamTypingMetrics({
    language: 'en',
    typedKeystrokes: 100, // 20 words
    elapsedSec: 60,
    targetWpm: 18,
    backspaceMode: EXAM_RULE_PRESETS.lenient.backspaceMode,
    backspaceUsed: 12,
    backspacePenaltyWeight: EXAM_RULE_PRESETS.lenient.backspacePenaltyWeight,
    maxErrorPct: EXAM_RULE_PRESETS.lenient.maxErrorPct,
    errorWords: 2, // 10% allowed in lenient
    penalizeByWholeWord: true,
  });
  assert.equal(lenient.backspacePenaltyWpm, 0);
  assert.equal(lenient.govtRule.maxAllowedErrors, 2);
  assert.equal(lenient.govtRule.withinErrorLimit, true);
  assert.equal(lenient.passed, true);

  const standard = calculateExamTypingMetrics({
    language: 'en',
    typedKeystrokes: 100,
    elapsedSec: 60,
    targetWpm: 18,
    backspaceMode: EXAM_RULE_PRESETS.standard.backspaceMode,
    backspaceUsed: 12,
    backspacePenaltyWeight: EXAM_RULE_PRESETS.standard.backspacePenaltyWeight,
    maxErrorPct: EXAM_RULE_PRESETS.standard.maxErrorPct,
    errorWords: 2, // 10% fails 5% standard rule
    penalizeByWholeWord: true,
  });
  assert.ok(standard.backspacePenaltyWpm > 0);
  assert.equal(standard.govtRule.maxAllowedErrors, 1);
  assert.equal(standard.passed, false);
});

test('calculateExamTypingMetrics separates raw WPM, error penalty, and backspace penalty', () => {
  const metrics = calculateExamTypingMetrics({
    language: 'bn',
    typedKeystrokes: 150,
    elapsedSec: 60,
    targetWpm: 25,
    backspaceMode: 'allowed',
    backspaceUsed: 20,
    backspacePenaltyWeight: DEFAULT_BACKSPACE_PENALTY_WEIGHT,
    errorWords: 1,
    penalizeByWholeWord: true,
    typedClusters: 48,
    clusterAccuracyPct: 97.9,
  });

  assert.equal(metrics.rawWpm, 30);
  assert.equal(metrics.rawWpmExact, 30);
  assert.equal(metrics.errorPenaltyWpm, 1);
  assert.equal(metrics.backspacePenaltyKeystrokes, 5);
  assert.equal(metrics.backspacePenaltyWpm, 1);
  assert.equal(metrics.netWpm, 28);
  assert.equal(metrics.netWpmExact, 28);
  assert.equal(metrics.keystrokeWords, 30);
  assert.equal(metrics.govtRule.maxAllowedErrors, 1); // floor(30 * 5%) = 1
  assert.equal(metrics.govtRule.withinErrorLimit, true);
  assert.equal(metrics.passed, true);
});

test('calculateExamTypingMetrics ignores backspace penalty in strict mode and enforces 5% limit', () => {
  const strict = calculateExamTypingMetrics({
    language: 'en',
    typedKeystrokes: 100, // 20 words
    elapsedSec: 60,
    targetWpm: 20,
    backspaceMode: 'strict',
    backspaceUsed: 16, // ignored in strict mode
    errorWords: 0,
    penalizeByWholeWord: true,
  });
  assert.equal(strict.backspaceUsed, 0);
  assert.equal(strict.backspacePenaltyWpm, 0);
  assert.equal(strict.rawWpm, 20);
  assert.equal(strict.netWpm, 20);
  assert.equal(strict.passed, true);

  // 20 words with 2 wrong words exceeds 5% (max 1) -> FAIL even if raw speed is high
  const overLimit = calculateExamTypingMetrics({
    language: 'bn',
    typedKeystrokes: 100,
    elapsedSec: 30, // 40 raw WPM
    targetWpm: 20,
    backspaceMode: 'allowed',
    backspaceUsed: 0,
    errorWords: 2,
    penalizeByWholeWord: true,
  });
  assert.equal(overLimit.rawWpm, 40);
  assert.equal(overLimit.errorPenaltyWpm, 4); // (2*5/5)/0.5 = 4 WPM
  assert.equal(overLimit.netWpm, 36);
  assert.equal(overLimit.govtRule.maxAllowedErrors, 1);
  assert.equal(overLimit.govtRule.withinErrorLimit, false);
  assert.equal(overLimit.passed, false);
});

test('calculateExamTypingMetrics handles empty input and clamps net WPM to zero', () => {
  const empty = calculateExamTypingMetrics({
    language: 'bn',
    typedKeystrokes: 0,
    elapsedSec: 0,
    targetWpm: 20,
    backspaceMode: 'allowed',
    backspaceUsed: 0,
    errorWords: 0,
  });
  assert.equal(empty.rawWpm, 0);
  assert.equal(empty.netWpm, 0);
  assert.equal(empty.passed, false);

  const clamped = calculateExamTypingMetrics({
    language: 'en',
    typedKeystrokes: 15,
    elapsedSec: 60,
    targetWpm: 20,
    backspaceMode: 'allowed',
    backspaceUsed: 40,
    errorWords: 5,
    penalizeByWholeWord: true,
  });
  assert.equal(clamped.netWpm, 0);
  assert.equal(clamped.netWpmExact, 0);
});
