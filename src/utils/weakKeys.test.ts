import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeStreakAndDailyGoal,
  evaluatePaperSubmission,
  generateWeakKeyDrill,
  getHeatmapLevel,
  getTopWeakKeys,
  mergeKeyStats,
  mergeMissedWords,
} from './weakKeys';
import type { TestResult } from '../types';

test('mergeKeyStats accumulates hits and misses cleanly', () => {
  const merged = mergeKeyStats(
    { KeyG: { hits: 5, misses: 2 } },
    { KeyG: { hits: 3, misses: 1 }, KeyJ: { hits: 4, misses: 0 } }
  );
  assert.deepEqual(merged.KeyG, { hits: 8, misses: 3 });
  assert.deepEqual(merged.KeyJ, { hits: 4, misses: 0 });
});

test('getTopWeakKeys sorts by error rate and ignores clean or tiny samples', () => {
  const top = getTopWeakKeys({
    KeyG: { hits: 6, misses: 4 }, // 40%
    KeyZ: { hits: 8, misses: 2 }, // 20%
    KeyF: { hits: 20, misses: 0 }, // 0% ignored
    KeyQ: { hits: 0, misses: 1 }, // <2 attempts ignored
  });
  assert.equal(top.length, 2);
  assert.equal(top[0].code, 'KeyG');
  assert.equal(top[0].errorRate, 40);
  assert.equal(top[1].code, 'KeyZ');
  assert.equal(top[1].errorRate, 20);
});

test('getHeatmapLevel assigns accurate intensity buckets', () => {
  assert.equal(getHeatmapLevel(undefined), 'none');
  assert.equal(getHeatmapLevel({ hits: 1, misses: 0 }), 'none');
  assert.equal(getHeatmapLevel({ hits: 10, misses: 0 }), 'clean');
  assert.equal(getHeatmapLevel({ hits: 9, misses: 1 }), 'low');
  assert.equal(getHeatmapLevel({ hits: 8, misses: 2 }), 'mid');
  assert.equal(getHeatmapLevel({ hits: 5, misses: 5 }), 'high');
});

test('generateWeakKeyDrill prioritizes missed words and weak-key words', () => {
  const drill = generateWeakKeyDrill(
    'bn',
    { KeyG: { hits: 4, misses: 6 }, KeyZ: { hits: 5, misses: 3 } },
    { মন্ত্রণালয়: 3 }
  );
  assert.ok(drill.text.includes('মন্ত্রণালয়'));
  assert.ok(drill.focusKeys.includes('G'));
  assert.ok(drill.text.split(' ').length >= 10);
});

test('evaluatePaperSubmission grades Bangla and English word-by-word accurately', () => {
  const en = evaluatePaperSubmission('public office work today', 'public ofice work today', 'en');
  assert.equal(en.typedWords, 4);
  assert.equal(en.correctWords, 3);
  assert.equal(en.wrongWords, 1);
  assert.equal(en.accuracy, 75);
  assert.deepEqual(en.missedSamples, ['office']);

  const bn = evaluatePaperSubmission('বাংলাদেশ সরকারি কাজ', 'বাংলাদেশ সরকারি কাজ', 'bn');
  assert.equal(bn.correctWords, 3);
  assert.equal(bn.accuracy, 100);
  assert.equal(bn.govtRule.withinErrorLimit, true);
  assert.equal(en.govtRule.maxAllowedErrors, 0);
  assert.equal(en.govtRule.withinErrorLimit, false);
});

test('computeStreakAndDailyGoal calculates current streak, best streak, and today progress', () => {
  const makeResult = (iso: string, elapsedSec: number): TestResult => ({
    id: iso,
    timestamp: iso,
    sourceType: 'exam',
    title: 'Test',
    language: 'bn',
    durationSec: 300,
    elapsedSec,
    grossWpm: 22,
    netWpm: 20,
    accuracy: 92,
    keystrokes: 200,
    correctKeys: 184,
    errors: 4,
    backspaceUsed: 0,
    backspaceMode: 'allowed',
    targetWpm: 20,
    targetAccuracy: 90,
    passed: true,
    errorSamples: [],
  });

  const now = new Date(2026, 11, 21, 14, 0, 0);
  const results = [
    makeResult(new Date(2026, 11, 21, 10, 0, 0).toISOString(), 600), // 10m today
    makeResult(new Date(2026, 11, 20, 10, 0, 0).toISOString(), 900), // yesterday
    makeResult(new Date(2026, 11, 19, 10, 0, 0).toISOString(), 900), // 2 days ago
    makeResult(new Date(2026, 11, 10, 10, 0, 0).toISOString(), 900), // isolated older day
  ];

  const summary = computeStreakAndDailyGoal(results, 15, now);
  assert.equal(summary.todayMinutes, 10);
  assert.equal(summary.todayGoalPct, 67);
  assert.equal(summary.goalMetToday, false);
  assert.equal(summary.currentStreak, 3);
  assert.equal(summary.bestStreak, 3);
  assert.equal(summary.last14Days.length, 14);

  const words = mergeMissedWords({ office: 1 }, ['office', 'memo', 'a']);
  assert.deepEqual(words, { office: 2, memo: 1 });
});
