import type { BackspaceMode, ExamRulePreset, Language } from '../types';
import { normalizeBangla } from './bijoyEngine';
import {
  KEYSTROKES_PER_WORD,
  calculateGovtWordRule,
  countKeystrokeWords,
  type GovtErrorEvaluation,
} from './metrics';

/**
 * Default backspace penalty weight for Bangladesh govt exam practice:
 *  - When Backspace is allowed, every 4 backspaces deduct 1 keystroke (0.25 keystroke/press)
 *    from Net WPM, penalizing excessive corrections without wiping out careful typists.
 *  - Strict mode disables Backspace completely (0 used, 0 penalty).
 */
export const DEFAULT_BACKSPACE_PENALTY_WEIGHT = 0.25;

export interface ExamRuleConfig {
  id: ExamRulePreset;
  label: string;
  description: string;
  backspaceMode: BackspaceMode;
  backspacePenaltyWeight: number;
  maxErrorPct: number;
}

export const EXAM_RULE_PRESETS: Record<ExamRulePreset, ExamRuleConfig> = {
  strict: {
    id: 'strict',
    label: 'Strict',
    description: 'Court / BPSC style: Backspace disabled, ≤5% error limit',
    backspaceMode: 'strict',
    backspacePenaltyWeight: 0,
    maxErrorPct: 5,
  },
  standard: {
    id: 'standard',
    label: 'Standard',
    description: 'Govt default: Backspace on (0.25 key penalty), ≤5% error limit',
    backspaceMode: 'allowed',
    backspacePenaltyWeight: DEFAULT_BACKSPACE_PENALTY_WEIGHT,
    maxErrorPct: 5,
  },
  lenient: {
    id: 'lenient',
    label: 'Lenient',
    description: 'Practice mode: Free Backspace (no penalty), ≤10% error limit',
    backspaceMode: 'allowed',
    backspacePenaltyWeight: 0,
    maxErrorPct: 10,
  },
};

/** Minimum elapsed floor (in seconds) to avoid divide-by-zero spikes on first keypress */
const MIN_ELAPSED_SEC = 1;

const BANGLA_HASANTA = '\u09CD';
const BANGLA_NUKTA = '\u09BC';

const BANGLA_CONSONANTS = new Set([
  'ক', 'খ', 'গ', 'ঘ', 'ঙ',
  'চ', 'ছ', 'জ', 'ঝ', 'ঞ',
  'ট', 'ঠ', 'ড', 'ঢ', 'ণ',
  'ত', 'থ', 'দ', 'ধ', 'ন',
  'প', 'ফ', 'ব', 'ভ', 'ম',
  'য', 'র', 'ল', 'শ', 'ষ', 'স', 'হ',
  'ড়', 'ঢ়', 'য়', 'ড়', 'ঢ়', 'য়',
]);

const BANGLA_INDEPENDENT_VOWELS = new Set([
  'অ', 'আ', 'ই', 'ঈ', 'উ', 'ঊ', 'ঋ', 'এ', 'ঐ', 'ও', 'ঔ',
]);

const BANGLA_KAR_SIGNS = new Set([
  'া', 'ি', 'ী', 'ু', 'ূ', 'ৃ', 'ে', 'ৈ', 'ো', 'ৌ',
]);

const BANGLA_POST_SIGNS = new Set([
  'ঁ', // chandrabindu
  'ং', // anusvara
  'ঃ', // visarga
]);

function normalizeTextForLanguage(text: string, language: Language): string {
  const cleaned = text.replace(/\r\n/g, ' ').replace(/\n/g, ' ').replace(/\s+/g, ' ');
  return language === 'bn' ? normalizeBangla(cleaned) : cleaned;
}

/** Keeps nukta-composed Bangla letters (য়, ড়, ঢ়) as single atomic code units */
function toAtomicBanglaChars(text: string): string[] {
  const normalized = normalizeBangla(text);
  const raw = Array.from(normalized);
  const out: string[] = [];

  for (let i = 0; i < raw.length; i++) {
    if (i + 1 < raw.length && raw[i + 1] === BANGLA_NUKTA) {
      out.push(normalizeBangla(raw[i] + raw[i + 1]));
      i += 1;
    } else {
      out.push(raw[i]);
    }
  }
  return out;
}

/**
 * Segments Bangla Unicode text into logical akshara / grapheme clusters so conjuncts
 * (`ক্ষ`, `প্র`, `ক্ত`, `স্ত্র`), reph (`র্ম`), vowel kars (`কি`, `কো`, `কৌ`),
 * nukta forms (`ড়`, `ঢ়`, `য়`), and trailing signs (`ং`, `ঃ`, `ঁ`) are counted and
 * compared as single visual units instead of raw UTF-16 code units.
 *
 * Examples:
 *  - "বাংলা"     -> ["বাং", "লা"]        (2 clusters, not 5 code units)
 *  - "ক্ষেত্রে"  -> ["ক্ষে", "ত্রে"]      (2 clusters, not 8 code units)
 *  - "কর্ম"      -> ["ক", "র্ম"]         (2 clusters, not 4 code units)
 *  - "পড়াশোনা" -> ["প", "ড়া", "শো", "না"] (4 clusters)
 */
export function segmentBanglaClusters(text: string): string[] {
  const chars = toAtomicBanglaChars(text);
  const clusters: string[] = [];
  let i = 0;
  const n = chars.length;

  while (i < n) {
    const ch = chars[i];

    // Preserved whitespace unit
    if (ch === ' ') {
      clusters.push(' ');
      i += 1;
      continue;
    }

    // Independent vowel + optional trailing signs (e.g., আঁ, অংশ -> অং)
    if (BANGLA_INDEPENDENT_VOWELS.has(ch)) {
      let end = i + 1;
      while (end < n && BANGLA_POST_SIGNS.has(chars[end])) end += 1;
      clusters.push(chars.slice(i, end).join(''));
      i = end;
      continue;
    }

    // Consonant cluster (handles optional reph, C + ্ + C chains, vowel kars, post signs)
    if (BANGLA_CONSONANTS.has(ch)) {
      let end = i;

      // Leading reph: র + ্ + consonant (e.g., র্ম, র্ব)
      if (
        chars[end] === 'র' &&
        chars[end + 1] === BANGLA_HASANTA &&
        end + 2 < n &&
        BANGLA_CONSONANTS.has(chars[end + 2])
      ) {
        end += 2;
      }

      // Base consonant
      end += 1;

      // Conjunct chain: (্ + C)+
      while (
        end + 1 < n &&
        chars[end] === BANGLA_HASANTA &&
        BANGLA_CONSONANTS.has(chars[end + 1])
      ) {
        end += 2;
      }

      // Trailing standalone hasanta (e.g., ক্ in drills)
      if (
        end < n &&
        chars[end] === BANGLA_HASANTA &&
        (end + 1 >= n || !BANGLA_CONSONANTS.has(chars[end + 1]))
      ) {
        end += 1;
      }

      // Attached vowel kar sign (া, ি, ী, ু, ূ, ৃ, ে, ৈ, ো, ৌ)
      if (end < n && BANGLA_KAR_SIGNS.has(chars[end])) {
        end += 1;
      }

      // Attached trailing anusvara / visarga / chandrabindu
      while (end < n && BANGLA_POST_SIGNS.has(chars[end])) {
        end += 1;
      }

      clusters.push(chars.slice(i, end).join(''));
      i = end;
      continue;
    }

    // Fallback: standalone punctuation, digits, Latin chars, or isolated signs
    clusters.push(ch);
    i += 1;
  }

  return clusters;
}

/**
 * Splits any Bangla or English text into logical character clusters
 * (grapheme-aware for Bangla, 1:1 code points for English).
 */
export function segmentUnicodeClusters(text: string, language: Language): string[] {
  const normalized = normalizeTextForLanguage(text, language);
  if (language === 'bn') {
    return segmentBanglaClusters(normalized);
  }
  return Array.from(normalized);
}

/** Counts logical Unicode character clusters (excluding or including spaces) */
export function countUnicodeClusters(
  text: string,
  language: Language,
  options?: { excludeSpaces?: boolean }
): number {
  const clusters = segmentUnicodeClusters(text, language);
  if (options?.excludeSpaces) {
    return clusters.filter((c) => c !== ' ').length;
  }
  return clusters.length;
}

export interface ClusterComparisonResult {
  expectedClusters: number;
  typedClusters: number;
  correctClusters: number;
  errorClusters: number;
  omittedClusters: number;
  extraClusters: number;
  clusterAccuracyPct: number;
}

/**
 * Compares expected vs typed strings at the Unicode cluster level
 * so a single wrong conjunct/kar inside a Bangla word counts accurately as
 * 1 cluster error rather than multiple UTF-16 code unit mismatches.
 */
export function compareUnicodeClusters(
  expected: string,
  typed: string,
  language: Language
): ClusterComparisonResult {
  const expClusters = segmentUnicodeClusters(expected.trim(), language);
  const gotClusters = segmentUnicodeClusters(typed.trim(), language);

  let correctClusters = 0;
  let errorClusters = 0;
  const overlap = Math.min(expClusters.length, gotClusters.length);

  for (let i = 0; i < overlap; i++) {
    if (expClusters[i] === gotClusters[i]) {
      correctClusters += 1;
    } else {
      errorClusters += 1;
    }
  }

  const omittedClusters = Math.max(0, expClusters.length - gotClusters.length);
  const extraClusters = Math.max(0, gotClusters.length - expClusters.length);
  const totalCompared = Math.max(gotClusters.length, 0);
  const totalErrors = errorClusters + extraClusters;

  const clusterAccuracyPct =
    totalCompared === 0
      ? 100
      : Math.max(0, Math.round(((correctClusters) / totalCompared) * 1000) / 10);

  return {
    expectedClusters: expClusters.length,
    typedClusters: gotClusters.length,
    correctClusters,
    errorClusters: totalErrors,
    omittedClusters,
    extraClusters,
    clusterAccuracyPct,
  };
}

export interface WordErrorAnalysis {
  totalExpectedWords: number;
  typedWords: number;
  correctWords: number;
  wrongWords: number;
  omittedWords: number;
  missedSamples: string[];
  clusterStats: ClusterComparisonResult;
}

/**
 * Word-by-word comparator for Bangladesh govt exam passages that also reports
 * accurate Bangla Unicode cluster counts and omitted words.
 */
export function analyzeWordAndClusterErrors(
  expectedText: string,
  typedText: string,
  language: Language
): WordErrorAnalysis {
  const normExpected = normalizeTextForLanguage(expectedText, language).trim();
  const normTyped = normalizeTextForLanguage(typedText, language).trim();

  const expectedArr = normExpected ? normExpected.split(' ').filter(Boolean) : [];
  const typedArr = normTyped ? normTyped.split(' ').filter(Boolean) : [];

  let correctWords = 0;
  let wrongWords = 0;
  const missedSamples: string[] = [];

  for (let i = 0; i < typedArr.length; i++) {
    const exp = expectedArr[i];
    const got = typedArr[i];
    if (exp && got === exp) {
      correctWords += 1;
    } else {
      wrongWords += 1;
      if (exp && missedSamples.length < 10 && !missedSamples.includes(exp)) {
        missedSamples.push(exp);
      }
    }
  }

  const omittedWords = Math.max(0, expectedArr.length - typedArr.length);

  // Sum per-word cluster stats for aligned typed words so an extra/missing space
  // in one word doesn't cascade every subsequent Bangla cluster into a false mismatch.
  let expectedClusters = 0;
  let typedClusters = 0;
  let correctClusters = 0;
  let errorClusters = 0;
  let omittedClusters = 0;
  let extraClusters = 0;

  for (let i = 0; i < typedArr.length; i++) {
    const exp = expectedArr[i] ?? '';
    const got = typedArr[i];
    const cmp = compareUnicodeClusters(exp, got, language);
    expectedClusters += cmp.expectedClusters;
    typedClusters += cmp.typedClusters;
    correctClusters += cmp.correctClusters;
    errorClusters += cmp.errorClusters;
    omittedClusters += cmp.omittedClusters;
    extraClusters += cmp.extraClusters;
  }

  const clusterAccuracyPct =
    typedClusters === 0
      ? 100
      : Math.max(0, Math.round((correctClusters / typedClusters) * 1000) / 10);

  return {
    totalExpectedWords: expectedArr.length,
    typedWords: typedArr.length,
    correctWords,
    wrongWords,
    omittedWords,
    missedSamples,
    clusterStats: {
      expectedClusters,
      typedClusters,
      correctClusters,
      errorClusters,
      omittedClusters,
      extraClusters,
      clusterAccuracyPct,
    },
  };
}

export type WordDiffStatus = 'correct' | 'wrong' | 'omitted' | 'extra';

export interface WordDiffItem {
  index: number;
  status: WordDiffStatus;
  expected: string;
  typed: string;
  clusterErrors: number;
}

export interface WordDiffResult {
  items: WordDiffItem[];
  summary: {
    correct: number;
    wrong: number;
    omitted: number;
    extra: number;
  };
}

/**
 * Builds an inline word-by-word diff comparing expected vs typed text for
 * post-test mistake review (supports both Bangla Unicode clusters and English).
 */
export function buildWordDiff(
  expectedText: string,
  typedText: string,
  language: Language
): WordDiffResult {
  const normExpected = normalizeTextForLanguage(expectedText, language).trim();
  const normTyped = normalizeTextForLanguage(typedText, language).trim();
  const expectedArr = normExpected ? normExpected.split(' ').filter(Boolean) : [];
  const typedArr = normTyped ? normTyped.split(' ').filter(Boolean) : [];

  const total = Math.max(expectedArr.length, typedArr.length);
  const items: WordDiffItem[] = [];
  const summary = { correct: 0, wrong: 0, omitted: 0, extra: 0 };

  for (let i = 0; i < total; i++) {
    const exp = expectedArr[i];
    const got = typedArr[i];

    if (exp !== undefined && got !== undefined) {
      if (exp === got) {
        items.push({ index: i, status: 'correct', expected: exp, typed: got, clusterErrors: 0 });
        summary.correct += 1;
      } else {
        const cmp = compareUnicodeClusters(exp, got, language);
        items.push({
          index: i,
          status: 'wrong',
          expected: exp,
          typed: got,
          clusterErrors: Math.max(1, cmp.errorClusters),
        });
        summary.wrong += 1;
      }
    } else if (exp !== undefined) {
      items.push({
        index: i,
        status: 'omitted',
        expected: exp,
        typed: '',
        clusterErrors: countUnicodeClusters(exp, language, { excludeSpaces: true }),
      });
      summary.omitted += 1;
    } else if (got !== undefined) {
      items.push({
        index: i,
        status: 'extra',
        expected: '',
        typed: got,
        clusterErrors: countUnicodeClusters(got, language, { excludeSpaces: true }),
      });
      summary.extra += 1;
    }
  }

  return { items, summary };
}

export interface ExamTypingMetricsParams {
  language: Language;
  /** Physical keystrokes currently in the typing buffer (accurate for both Bijoy & QWERTY) */
  typedKeystrokes: number;
  /** Total elapsed test duration in seconds */
  elapsedSec: number;
  /** Target speed threshold in WPM for the exam/lesson */
  targetWpm: number;
  /** Current backspace policy */
  backspaceMode: BackspaceMode;
  /** Number of Backspace keypresses used during the session */
  backspaceUsed: number;
  /** Backspace penalty weight in keystrokes per Backspace (defaults to 0.25 -> 4 backspaces = 1 keystroke) */
  backspacePenaltyWeight?: number;
  /** Maximum allowed error % for pass/fail rule (defaults to 5%) */
  maxErrorPct?: number;
  /** Uncorrected whole-word errors */
  errorWords: number;
  /** Uncorrected keystroke errors (used when measuring keystroke-level penalty in Guided mode) */
  uncorrectedKeyErrors?: number;
  /** Logical Unicode character clusters typed (Bangla conjuncts counted as 1 unit) */
  typedClusters?: number;
  /** Logical Unicode character cluster accuracy % */
  clusterAccuracyPct?: number;
  /** Optional explicit word count override (e.g., actual typed words in Paper Split mode) */
  wordCountOverride?: number;
  /** Whether to penalize Net WPM by 5 keystrokes per wrong word (default: true for exam mode) */
  penalizeByWholeWord?: boolean;
}

export interface ExamTypingMetrics {
  /** Standard 5-keystroke Raw/Gross WPM (rounded integer) */
  rawWpm: number;
  /** Raw/Gross WPM with 1 decimal precision */
  rawWpmExact: number;
  /** Net WPM after error and backspace penalties (rounded integer, >= 0) */
  netWpm: number;
  /** Net WPM with 1 decimal precision (>= 0) */
  netWpmExact: number;
  /** WPM deducted due to uncorrected errors */
  errorPenaltyWpm: number;
  /** WPM deducted due to Backspace usage */
  backspacePenaltyWpm: number;
  /** Effective keystrokes deducted for Backspace usage */
  backspacePenaltyKeystrokes: number;
  /** Backspace count used */
  backspaceUsed: number;
  /** Word count basis used for the 5% Bangladesh govt error rule */
  totalWords: number;
  /** Standard 5-keystroke word count (keystrokes / 5) */
  keystrokeWords: number;
  /** Logical Unicode character clusters typed */
  typedClusters: number;
  /** Cluster-level accuracy % */
  clusterAccuracyPct: number;
  /** Whole-word Bangladesh govt 5% rule evaluation */
  govtRule: GovtErrorEvaluation;
  /** Final PASS/FAIL verdict (meets targetWpm AND within 5% whole-word error limit) */
  passed: boolean;
}

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

/**
 * Single authoritative WPM, Backspace Penalty, Cluster Accuracy, and Bangladesh Govt
 * 5% Error Rule calculator for both Guided and Paper Split exam stages.
 */
export function calculateExamTypingMetrics(params: ExamTypingMetricsParams): ExamTypingMetrics {
  const {
    typedKeystrokes,
    elapsedSec,
    targetWpm,
    backspaceMode,
    backspaceUsed,
    backspacePenaltyWeight = DEFAULT_BACKSPACE_PENALTY_WEIGHT,
    maxErrorPct,
    errorWords,
    uncorrectedKeyErrors,
    typedClusters = 0,
    clusterAccuracyPct = 100,
    wordCountOverride,
    penalizeByWholeWord = false,
  } = params;

  const safeKeys = Math.max(0, typedKeystrokes);
  const safeBackspaces = backspaceMode === 'strict' ? 0 : Math.max(0, Math.floor(backspaceUsed));
  const keystrokeWords = countKeystrokeWords(safeKeys);
  const totalWords =
    typeof wordCountOverride === 'number'
      ? Math.max(0, Math.floor(wordCountOverride))
      : keystrokeWords;

  const govtRule = calculateGovtWordRule({
    totalWords,
    errorWords: Math.max(0, Math.floor(errorWords)),
    maxErrorPct,
  });

  if (safeKeys === 0 || elapsedSec <= 0) {
    return {
      rawWpm: 0,
      rawWpmExact: 0,
      netWpm: 0,
      netWpmExact: 0,
      errorPenaltyWpm: 0,
      backspacePenaltyWpm: 0,
      backspacePenaltyKeystrokes: 0,
      backspaceUsed: safeBackspaces,
      totalWords,
      keystrokeWords,
      typedClusters,
      clusterAccuracyPct,
      govtRule,
      passed: false,
    };
  }

  const minutes = Math.max(elapsedSec, MIN_ELAPSED_SEC) / 60;

  // Raw (Gross) WPM = (total physical keystrokes / 5) / elapsed minutes
  const rawWpmExact = (safeKeys / KEYSTROKES_PER_WORD) / minutes;

  // Error penalty:
  //  - Paper Split (whole-word grading): 1 wrong word = 5 keystrokes penalty
  //  - Guided mode (keystroke grading): uncorrected keystroke errors directly
  const errorPenaltyKeystrokes = penalizeByWholeWord
    ? govtRule.errorWords * KEYSTROKES_PER_WORD
    : Math.max(0, uncorrectedKeyErrors ?? govtRule.errorWords * KEYSTROKES_PER_WORD);
  const errorPenaltyWpm = (errorPenaltyKeystrokes / KEYSTROKES_PER_WORD) / minutes;

  // Backspace penalty (only when Backspace is allowed)
  const effectiveWeight = Math.max(0, backspacePenaltyWeight);
  const backspacePenaltyKeystrokes =
    backspaceMode === 'strict' ? 0 : safeBackspaces * effectiveWeight;
  const backspacePenaltyWpm = (backspacePenaltyKeystrokes / KEYSTROKES_PER_WORD) / minutes;

  // Net WPM = max(0, Raw WPM - Error Penalty - Backspace Penalty)
  const netWpmExact = Math.max(0, rawWpmExact - errorPenaltyWpm - backspacePenaltyWpm);
  const rawWpm = Math.round(rawWpmExact);
  const netWpm = Math.round(netWpmExact);

  const passed = netWpm >= targetWpm && govtRule.withinErrorLimit;

  return {
    rawWpm,
    rawWpmExact: round1(rawWpmExact),
    netWpm,
    netWpmExact: round1(netWpmExact),
    errorPenaltyWpm: round1(errorPenaltyWpm),
    backspacePenaltyWpm: round1(backspacePenaltyWpm),
    backspacePenaltyKeystrokes: round1(backspacePenaltyKeystrokes),
    backspaceUsed: safeBackspaces,
    totalWords,
    keystrokeWords,
    typedClusters,
    clusterAccuracyPct: round1(clusterAccuracyPct),
    govtRule,
    passed,
  };
}
