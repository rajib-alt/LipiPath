export type Language = 'bn' | 'en';

export type InputMode = 'bijoy' | 'direct';

export type BackspaceMode = 'allowed' | 'strict';

export type ExamRulePreset = 'strict' | 'standard' | 'lenient';

export type SoundProfile = 'tactile' | 'clicky' | 'thocky';

export type TypingViewMode = 'guided' | 'paper';

export type ViewTab = 'practice' | 'lessons' | 'exams' | 'dashboard' | 'guide';

export type ThemeMode = 'light' | 'dark';

export type GradeLevel = 'Grade 13' | 'Grade 14' | 'Grade 15' | 'Grade 16';

export type FingerId =
  | 'left-pinky'
  | 'left-ring'
  | 'left-middle'
  | 'left-index'
  | 'left-thumb'
  | 'right-thumb'
  | 'right-index'
  | 'right-middle'
  | 'right-ring'
  | 'right-pinky';

export interface KeyDef {
  /** Standard DOM KeyboardEvent.code (e.g., 'KeyF', 'Digit4', 'Space') */
  code: string;
  /** Unshifted English label */
  en: string;
  /** Shifted English label */
  enShift: string;
  /** Unshifted Bijoy Bangla label */
  bn: string;
  /** Shifted Bijoy Bangla label */
  bnShift: string;
  /** Assigned touch-typing finger */
  finger: FingerId;
  /** Width multiplier relative to standard 1u key */
  width?: number;
  /** True for home row tactile bump keys (F and J) */
  isHomeBump?: boolean;
  /** True for modifier / special keys */
  isSpecial?: boolean;
}

export interface KeyStep {
  /** Expected character (lowercased base or exact printable ASCII key) */
  key: string;
  /** Physical DOM code (e.g. 'KeyD', 'Space') */
  code: string;
  /** Whether Shift must be held */
  shift: boolean;
  /** Display label of physical keycap (e.g. 'D', 'G', 'Space') */
  keyLabel: string;
  /** What Bijoy symbol/char this key represents visually */
  bijoyGlyph: string;
  /** Index of the Unicode passage unit (word/cluster char index) this key belongs to */
  tokenIndex: number;
  /** Optional hint explaining Bijoy rule (e.g. 'Pre-kar', 'Link key', 'Independent vowel') */
  note?: string;
}

export interface PassageToken {
  /** Exact rendered string unit from target passage */
  text: string;
  /** True if whitespace */
  isSpace: boolean;
  /** Start step index inside KeyStep[] */
  stepStart: number;
  /** End step index (exclusive) inside KeyStep[] */
  stepEnd: number;
}

export interface KeyAccuracyStat {
  hits: number;
  misses: number;
}

export interface LessonItem {
  id: string;
  language: Language;
  stage: number;
  stageTitle: string;
  order: number;
  title: string;
  titleBn?: string;
  description: string;
  focusKeys: string[];
  targetWpm: number;
  targetAccuracy: number;
  durationSec: number;
  text: string;
}

export interface ExamPassage {
  id: string;
  language: Language;
  grade: GradeLevel;
  postTitle: string;
  organization: string;
  year: string;
  patternType: 'Previous Year Pattern' | 'Official Circular Style' | 'Office Memo Style' | 'Court / Bench Style';
  durationSec: number;
  requiredWpm: number;
  requiredAccuracy: number;
  backspaceDefault: BackspaceMode;
  text: string;
}

export interface TestResult {
  id: string;
  timestamp: string;
  sourceType: 'lesson' | 'exam' | 'custom' | 'quick' | 'drill';
  sourceId?: string;
  title: string;
  language: Language;
  grade?: GradeLevel;
  viewMode?: TypingViewMode;
  durationSec: number;
  elapsedSec: number;
  grossWpm: number;
  netWpm: number;
  accuracy: number;
  keystrokes: number;
  correctKeys: number;
  errors: number;
  backspaceUsed: number;
  backspaceMode: BackspaceMode;
  targetWpm: number;
  targetAccuracy: number;
  passed: boolean;
  errorSamples: string[];
  totalWords?: number;
  correctWords?: number;
  errorWords?: number;
  maxAllowedErrors?: number;
  errorPct?: number;
  errorPenaltyWpm?: number;
  backspacePenaltyWpm?: number;
  typedClusters?: number;
  clusterAccuracyPct?: number;
  rulePreset?: ExamRulePreset;
}

export interface SavedState {
  version: number;
  results: TestResult[];
  preferredLanguage: Language;
  soundEnabled: boolean;
  soundProfile: SoundProfile;
  showKeyboardGuide: boolean;
  dailyGoalMinutes: number;
  examRulePreset: ExamRulePreset;
  keyStats: Record<string, KeyAccuracyStat>;
  missedWords: {
    bn: Record<string, number>;
    en: Record<string, number>;
  };
}
