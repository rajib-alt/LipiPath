import type { KeyAccuracyStat, Language, TestResult } from '../types';
import { normalizeBangla } from './bijoyEngine';
import { analyzeWordAndClusterErrors, type ClusterComparisonResult } from './examCalculator';
import { KEY_BY_CODE } from './keyboardMap';
import { calculateGovtWordRule, type GovtErrorEvaluation } from './metrics';

export type HeatmapLevel = 'none' | 'clean' | 'low' | 'mid' | 'high';

export interface WeakKeyEntry {
  code: string;
  label: string;
  bnGlyph: string;
  hits: number;
  misses: number;
  attempts: number;
  errorRate: number;
}

/** Merge per-session key hits/misses into persisted cumulative keyStats */
export function mergeKeyStats(
  existing: Record<string, KeyAccuracyStat>,
  delta: Record<string, KeyAccuracyStat>
): Record<string, KeyAccuracyStat> {
  const next: Record<string, KeyAccuracyStat> = { ...existing };
  for (const [code, stat] of Object.entries(delta)) {
    if (!code) continue;
    const prev = next[code] ?? { hits: 0, misses: 0 };
    next[code] = {
      hits: prev.hits + (stat.hits || 0),
      misses: prev.misses + (stat.misses || 0),
    };
  }
  return next;
}

/** Merge session missed words into cumulative map */
export function mergeMissedWords(
  existing: Record<string, number>,
  words: string[]
): Record<string, number> {
  const next: Record<string, number> = { ...existing };
  for (const raw of words) {
    const clean = raw.trim();
    if (!clean || clean.length < 2) continue;
    next[clean] = (next[clean] ?? 0) + 1;
  }
  return next;
}

export function getKeyErrorRate(stat?: KeyAccuracyStat): number {
  if (!stat) return 0;
  const total = stat.hits + stat.misses;
  if (total === 0) return 0;
  return Math.round((stat.misses / total) * 100);
}

export function getHeatmapLevel(stat?: KeyAccuracyStat): HeatmapLevel {
  if (!stat) return 'none';
  const total = stat.hits + stat.misses;
  if (total < 2) return 'none';
  const rate = (stat.misses / total) * 100;
  if (rate === 0) return 'clean';
  if (rate < 12) return 'low';
  if (rate < 28) return 'mid';
  return 'high';
}

export function getTopWeakKeys(
  keyStats: Record<string, KeyAccuracyStat>,
  limit = 6
): WeakKeyEntry[] {
  const entries: WeakKeyEntry[] = [];
  for (const [code, stat] of Object.entries(keyStats)) {
    const attempts = stat.hits + stat.misses;
    if (attempts < 2 || stat.misses === 0) continue;
    const def = KEY_BY_CODE.get(code);
    entries.push({
      code,
      label: def ? (def.code === 'Space' ? 'Space' : def.en.toUpperCase()) : code,
      bnGlyph: def && !def.isSpecial ? def.bn : '',
      hits: stat.hits,
      misses: stat.misses,
      attempts,
      errorRate: Math.round((stat.misses / attempts) * 100),
    });
  }
  return entries
    .sort((a, b) => b.errorRate - a.errorRate || b.misses - a.misses)
    .slice(0, limit);
}

/** Curated word pools mapped to physical DOM codes so weak-key drills generate real practice words */
const BN_DRILL_WORDS_BY_KEY: Record<string, string[]> = {
  KeyG: ['শিক্ষা', 'বিজ্ঞান', 'দপ্তর', 'সিদ্ধান্ত', 'অত্যন্ত', 'বক্তব্য', 'রাষ্ট্র', 'মন্ত্রণালয়'],
  KeyZ: ['প্রশ্ন', 'ক্রমশ', 'মন্ত্রণালয়', 'প্রথম', 'প্রস্তুত', 'পত্র', 'কার্যক্রম'],
  KeyA: ['কর্ম', 'বর্তমান', 'ধর্ম', 'কর্তৃপক্ষ', 'নির্ভুল', 'সর্বোচ্চ', 'শর্ত'],
  KeyD: ['সরকারি', 'নির্ভুল', 'লিখিত', 'শিক্ষা', 'নীতি', 'প্রাথমিক', 'বিষয়'],
  KeyC: ['দেশে', 'বেতন', 'সেবা', 'আবেদন', 'কেন্দ্র', 'ক্ষেত্রে', 'কেমন'],
  KeyX: ['কোন', 'ওজন', 'মৌলিক', 'ঘোষণা', 'পৌরসভা', 'কৌশল', 'গৌরব'],
  KeyF: ['বাংলাদেশ', 'কাজ', 'টাকা', 'ভাষা', 'স্বাক্ষর', 'প্রশাসন', 'ধারা'],
  KeyH: ['বাংলা', 'ভালো', 'বিভাগ', 'ভাবনা', 'ভবন', 'বিশ্বাস', 'সভার'],
  KeyJ: ['কাজ', 'কম্পিউটার', 'খবর', 'লিখিত', 'দক্ষতা', 'স্বাক্ষর', 'শিক্ষক'],
  KeyK: ['তথ্য', 'তালিকা', 'কথা', 'অত্যন্ত', 'সিদ্ধান্ত', 'দপ্তর', 'প্রস্তুত'],
  KeyL: ['দক্ষতা', 'ধারা', 'আদালত', 'প্রধান', 'স্বাধীন', 'সিদ্ধান্ত', 'পদের'],
  KeyN: ['সরকারি', 'সংস্থা', 'স্বচ্ছ', 'সময়ে', 'পরীক্ষা', 'বিষয়', 'বিশেষ'],
  KeyM: ['সময়ে', 'মন্ত্রণালয়', 'শপথ', 'মাধ্যম', 'মানুষ', 'কর্মচারী', 'মাসিক'],
  KeyB: ['নির্ভুল', 'উন্নয়ন', 'গণপ্রজাতন্ত্রী', 'নির্দেশনা', 'নীতি', 'বর্ণনা'],
  KeyV: ['সরকারি', 'লাল', 'তালিকা', 'মৌলিক', 'প্রকল্প', 'বার্ষিক', 'মূলত'],
  KeyU: ['জনসেবা', 'জরুরি', 'বিজ্ঞান', 'রাজস্ব', 'বাজেট', 'যুগ্ম'],
  KeyO: ['গণপ্রজাতন্ত্রী', 'গতিশীল', 'গ্রহণ', 'অঙ্গীকার', 'সংগ্রহ', 'গুরুত্ব'],
  KeyR: ['প্রশাসন', 'প্রস্তুত', 'ফলাফল', 'পরীক্ষা', 'দপ্তর', 'প্রকল্প'],
  KeyS: ['গুরুত্বপূর্ণ', 'মূলত', 'সুতরাং', 'অনুশীলন', 'মুকুল', 'পুনরায়'],
};

const EN_DRILL_WORDS_BY_KEY: Record<string, string[]> = {
  KeyQ: ['quality', 'request', 'quarter', 'require', 'equal', 'unique', 'inquiry'],
  KeyZ: ['citizen', 'organize', 'analyze', 'freeze', 'zero', 'realize', 'zone'],
  KeyX: ['executive', 'exact', 'index', 'context', 'budget', 'exam', 'extra'],
  KeyP: ['public', 'report', 'approve', 'prepare', 'policy', 'project', 'apply'],
  KeyB: ['budget', 'branch', 'number', 'submit', 'balance', 'benefit', 'public'],
  KeyV: ['verify', 'service', 'review', 'civil', 'division', 'provide', 'value'],
  KeyW: ['work', 'written', 'review', 'window', 'weekly', 'answer', 'follow'],
  KeyG: ['grade', 'agency', 'digital', 'manage', 'general', 'target', 'progress'],
  KeyJ: ['judicial', 'project', 'object', 'subject', 'adjust', 'major', 'job'],
  KeyK: ['keyboard', 'clerk', 'skill', 'task', 'check', 'weekly', 'desk'],
  KeyM: ['memo', 'ministry', 'manage', 'format', 'system', 'submit', 'confirm'],
  KeyN: ['notice', 'number', 'national', 'annual', 'minute', 'pending', 'record'],
  KeyC: ['circular', 'record', 'accurate', 'office', 'public', 'section', 'check'],
  KeyD: ['dated', 'grade', 'digital', 'record', 'order', 'audit', 'deadline'],
  KeyF: ['office', 'official', 'file', 'format', 'final', 'staff', 'figure'],
  KeyH: ['dhaka', 'check', 'branch', 'month', 'high', 'method', 'shift'],
  KeyY: ['ministry', 'accuracy', 'salary', 'policy', 'daily', 'yearly', 'copy'],
};

const DEFAULT_BN_DRILL_WORDS = ['বাংলাদেশ', 'সরকারি', 'দপ্তর', 'শিক্ষা', 'কম্পিউটার', 'বিজ্ঞান', 'নির্ভুল', 'পরীক্ষা'];
const DEFAULT_EN_DRILL_WORDS = ['government', 'official', 'accuracy', 'memorandum', 'department', 'ministry', 'document', 'schedule'];

/** Generates a realistic targeted practice passage from the user's missed words and weakest keys */
export function generateWeakKeyDrill(
  language: Language,
  keyStats: Record<string, KeyAccuracyStat>,
  missedWords: Record<string, number>
): { title: string; subtitle: string; text: string; focusKeys: string[] } {
  const weakKeys = getTopWeakKeys(keyStats, 4);
  const wordBank = language === 'bn' ? BN_DRILL_WORDS_BY_KEY : EN_DRILL_WORDS_BY_KEY;
  const fallbackWords = language === 'bn' ? DEFAULT_BN_DRILL_WORDS : DEFAULT_EN_DRILL_WORDS;

  const chosen: string[] = [];
  const addUnique = (w: string) => {
    const clean = w.trim();
    if (clean && !chosen.includes(clean)) {
      chosen.push(clean);
    }
  };

  // Prioritize actual missed words first
  const sortedMissed = Object.entries(missedWords)
    .sort((a, b) => b[1] - a[1])
    .map(([w]) => w)
    .slice(0, 6);
  for (const w of sortedMissed) addUnique(w);

  // Pull real words containing the user's weakest physical keys
  for (const wk of weakKeys) {
    const pool = wordBank[wk.code];
    if (pool) {
      for (const w of pool.slice(0, 4)) addUnique(w);
    }
  }

  // Top up with high-value exam words so the drill feels substantial (~24 words)
  if (chosen.length < 10) {
    for (const w of fallbackWords) addUnique(w);
  }

  // Repeat pattern twice in shuffled-feel deterministic weave for steady muscle memory
  const drillWords: string[] = [];
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < Math.min(chosen.length, 14); i++) {
      drillWords.push(chosen[(i + pass * 3) % Math.min(chosen.length, 14)]);
    }
  }

  const focusLabels = weakKeys.map((k) =>
    language === 'bn' && k.bnGlyph ? `${k.label} (${k.bnGlyph})` : k.label
  );

  return {
    title: language === 'bn' ? 'Weak-Key Drill · Bangla (Bijoy)' : 'Weak-Key Drill · English',
    subtitle:
      focusLabels.length > 0
        ? `Targeting ${focusLabels.slice(0, 3).join(', ')}`
        : 'High-frequency exam words starter drill',
    text: drillWords.join(' '),
    focusKeys: weakKeys.map((k) => k.label),
  };
}

/** Word-by-word comparator for Printed-Paper Split-Screen Exam mode */
export function evaluatePaperSubmission(
  expectedText: string,
  typedText: string,
  language: Language
): {
  totalExpectedWords: number;
  typedWords: number;
  correctWords: number;
  wrongWords: number;
  omittedWords: number;
  accuracy: number;
  missedSamples: string[];
  keystrokes: number;
  correctKeys: number;
  govtRule: GovtErrorEvaluation;
  clusterStats: ClusterComparisonResult;
} {
  const analysis = analyzeWordAndClusterErrors(expectedText, typedText, language);
  const norm = (s: string) =>
    (language === 'bn' ? normalizeBangla(s) : s)
      .replace(/\s+/g, ' ')
      .trim();

  const expectedArr = norm(expectedText).split(' ').filter(Boolean);
  const typedArr = norm(typedText).split(' ').filter(Boolean);
  let correctChars = 0;
  for (let i = 0; i < typedArr.length; i++) {
    if (expectedArr[i] && typedArr[i] === expectedArr[i]) {
      correctChars += typedArr[i].length + 1;
    }
  }

  const govtRule = calculateGovtWordRule({
    totalWords: analysis.typedWords,
    errorWords: analysis.wrongWords,
  });
  const accuracy = analysis.typedWords === 0 ? 0 : govtRule.accuracyPct;
  const totalKeystrokes = norm(typedText).length;

  return {
    totalExpectedWords: analysis.totalExpectedWords,
    typedWords: analysis.typedWords,
    correctWords: analysis.correctWords,
    wrongWords: analysis.wrongWords,
    omittedWords: analysis.omittedWords,
    accuracy,
    missedSamples: analysis.missedSamples,
    keystrokes: totalKeystrokes,
    correctKeys: Math.min(totalKeystrokes, correctChars),
    govtRule,
    clusterStats: analysis.clusterStats,
  };
}

/** Local YYYY-MM-DD key so streaks respect the user's own calendar day */
export function toLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export interface StreakSummary {
  todayMinutes: number;
  dailyGoalMinutes: number;
  todayGoalPct: number;
  goalMetToday: boolean;
  currentStreak: number;
  bestStreak: number;
  last14Days: Array<{
    dateKey: string;
    label: string;
    minutes: number;
    sessions: number;
    metGoal: boolean;
  }>;
}

export function computeStreakAndDailyGoal(
  results: TestResult[],
  dailyGoalMinutes: number,
  now: Date = new Date()
): StreakSummary {
  const safeGoal = Math.max(1, dailyGoalMinutes || 15);
  const byDay = new Map<string, { seconds: number; sessions: number }>();

  for (const r of results) {
    const dt = new Date(r.timestamp);
    if (Number.isNaN(dt.getTime())) continue;
    const key = toLocalDateKey(dt);
    const prev = byDay.get(key) ?? { seconds: 0, sessions: 0 };
    byDay.set(key, {
      seconds: prev.seconds + Math.max(0, r.elapsedSec || 0),
      sessions: prev.sessions + 1,
    });
  }

  const todayKey = toLocalDateKey(now);
  const todaySec = byDay.get(todayKey)?.seconds ?? 0;
  const todayMinutes = Math.round((todaySec / 60) * 10) / 10;
  const todayGoalPct = Math.min(100, Math.round((todayMinutes / safeGoal) * 100));
  const goalMetToday = todayMinutes >= safeGoal;

  // Compute current streak: count backward starting from today (or yesterday if today not practiced yet)
  let currentStreak = 0;
  const cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (!byDay.has(toLocalDateKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
  }
  while (byDay.has(toLocalDateKey(cursor))) {
    currentStreak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  // Compute best streak across all recorded dates
  const sortedKeys = Array.from(byDay.keys()).sort();
  let bestStreak = 0;
  let running = 0;
  let prevDate: Date | null = null;
  for (const key of sortedKeys) {
    const [yy, mm, dd] = key.split('-').map(Number);
    const cur = new Date(yy, mm - 1, dd);
    if (prevDate) {
      const diffDays = Math.round((cur.getTime() - prevDate.getTime()) / (1000 * 60 * 60 * 24));
      running = diffDays === 1 ? running + 1 : 1;
    } else {
      running = 1;
    }
    if (running > bestStreak) bestStreak = running;
    prevDate = cur;
  }

  // Last 14 calendar days
  const last14Days: StreakSummary['last14Days'] = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    const key = toLocalDateKey(d);
    const rec = byDay.get(key);
    const mins = rec ? Math.round((rec.seconds / 60) * 10) / 10 : 0;
    last14Days.push({
      dateKey: key,
      label: d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
      minutes: mins,
      sessions: rec?.sessions ?? 0,
      metGoal: mins >= safeGoal,
    });
  }

  return {
    todayMinutes,
    dailyGoalMinutes: safeGoal,
    todayGoalPct,
    goalMetToday,
    currentStreak,
    bestStreak,
    last14Days,
  };
}
