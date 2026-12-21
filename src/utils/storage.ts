import type { KeyAccuracyStat, Language, SavedState, SoundProfile, TestResult } from '../types';

const STORAGE_KEY = 'lipipath-state-v1';

function sanitizeSoundProfile(raw: unknown): SoundProfile {
  return raw === 'clicky' || raw === 'thocky' ? raw : 'tactile';
}

export const DEFAULT_SAVED_STATE: SavedState = {
  version: 2,
  results: [],
  preferredLanguage: 'bn',
  soundEnabled: false,
  soundProfile: 'tactile',
  showKeyboardGuide: true,
  dailyGoalMinutes: 15,
  examRulePreset: 'standard',
  keyStats: {},
  missedWords: { bn: {}, en: {} },
};

function sanitizeKeyStats(raw: unknown): Record<string, KeyAccuracyStat> {
  if (!raw || typeof raw !== 'object') return {};
  const out: Record<string, KeyAccuracyStat> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (v && typeof v === 'object') {
      const s = v as Partial<KeyAccuracyStat>;
      const hits = typeof s.hits === 'number' && Number.isFinite(s.hits) ? Math.max(0, s.hits) : 0;
      const misses = typeof s.misses === 'number' && Number.isFinite(s.misses) ? Math.max(0, s.misses) : 0;
      out[k] = { hits, misses };
    }
  }
  return out;
}

function sanitizeWordMap(raw: unknown): Record<string, number> {
  if (!raw || typeof raw !== 'object') return {};
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof v === 'number' && Number.isFinite(v) && v > 0) {
      out[k] = v;
    }
  }
  return out;
}

export function loadSavedState(): SavedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SAVED_STATE, keyStats: {}, missedWords: { bn: {}, en: {} } };
    const parsed = JSON.parse(raw) as Partial<SavedState>;
    return {
      version: 2,
      results: Array.isArray(parsed.results) ? parsed.results : [],
      preferredLanguage: parsed.preferredLanguage === 'en' ? 'en' : 'bn',
      soundEnabled: Boolean(parsed.soundEnabled),
      soundProfile: sanitizeSoundProfile(parsed.soundProfile),
      showKeyboardGuide: parsed.showKeyboardGuide !== false,
      dailyGoalMinutes:
        typeof parsed.dailyGoalMinutes === 'number' && parsed.dailyGoalMinutes >= 5 && parsed.dailyGoalMinutes <= 180
          ? Math.round(parsed.dailyGoalMinutes)
          : 15,
      examRulePreset:
        parsed.examRulePreset === 'strict' || parsed.examRulePreset === 'lenient'
          ? parsed.examRulePreset
          : 'standard',
      keyStats: sanitizeKeyStats(parsed.keyStats),
      missedWords: {
        bn: sanitizeWordMap(parsed.missedWords?.bn),
        en: sanitizeWordMap(parsed.missedWords?.en),
      },
    };
  } catch {
    return { ...DEFAULT_SAVED_STATE, keyStats: {}, missedWords: { bn: {}, en: {} } };
  }
}

export function persistSavedState(state: SavedState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function exportProgressJson(state: SavedState): string {
  return JSON.stringify(
    {
      app: 'LipiPath',
      exportedAt: new Date().toISOString(),
      ...state,
    },
    null,
    2
  );
}

export function parseImportedProgress(jsonText: string): SavedState | null {
  try {
    const parsed = JSON.parse(jsonText) as Partial<SavedState>;
    if (!parsed || !Array.isArray(parsed.results)) return null;
    const validResults: TestResult[] = parsed.results.filter(
      (r): r is TestResult =>
        Boolean(r) &&
        typeof r.id === 'string' &&
        typeof r.netWpm === 'number' &&
        typeof r.accuracy === 'number' &&
        (r.language === 'bn' || r.language === 'en')
    );
    return {
      version: 2,
      results: validResults,
      preferredLanguage: parsed.preferredLanguage === 'en' ? 'en' : 'bn',
      soundEnabled: Boolean(parsed.soundEnabled),
      soundProfile: sanitizeSoundProfile(parsed.soundProfile),
      showKeyboardGuide: parsed.showKeyboardGuide !== false,
      dailyGoalMinutes:
        typeof parsed.dailyGoalMinutes === 'number' && parsed.dailyGoalMinutes >= 5 && parsed.dailyGoalMinutes <= 180
          ? Math.round(parsed.dailyGoalMinutes)
          : 15,
      examRulePreset:
        parsed.examRulePreset === 'strict' || parsed.examRulePreset === 'lenient'
          ? parsed.examRulePreset
          : 'standard',
      keyStats: sanitizeKeyStats(parsed.keyStats),
      missedWords: {
        bn: sanitizeWordMap(parsed.missedWords?.bn),
        en: sanitizeWordMap(parsed.missedWords?.en),
      },
    };
  } catch {
    return null;
  }
}

export function loadTheme(): 'light' | 'dark' {
  try {
    const saved = localStorage.getItem('lipipath-theme');
    if (saved === 'dark' || saved === 'light') return saved;
    if (window.matchMedia('(prefers-color-scheme: dark)').matches) return 'dark';
  } catch {
    // fallback
  }
  return 'light';
}

export function saveTheme(theme: 'light' | 'dark'): void {
  try {
    localStorage.setItem('lipipath-theme', theme);
  } catch {
    // ignore
  }
}

export function summarizeLanguageStats(results: TestResult[], language: Language) {
  const subset = results.filter((r) => r.language === language);
  if (subset.length === 0) {
    return { count: 0, bestWpm: 0, avgWpm: 0, avgAccuracy: 0, recentAvgWpm: 0 };
  }
  const bestWpm = Math.max(...subset.map((r) => r.netWpm));
  const avgWpm = Math.round(subset.reduce((sum, r) => sum + r.netWpm, 0) / subset.length);
  const avgAccuracy =
    Math.round((subset.reduce((sum, r) => sum + r.accuracy, 0) / subset.length) * 10) / 10;
  const recent = subset.slice(0, 5);
  const recentAvgWpm = Math.round(recent.reduce((sum, r) => sum + r.netWpm, 0) / recent.length);
  return { count: subset.length, bestWpm, avgWpm, avgAccuracy, recentAvgWpm };
}
