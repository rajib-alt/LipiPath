import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Columns2,
  Eye,
  EyeOff,
  FilePlus2,
  Keyboard,
  RotateCcw,
  Target,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  BackspaceMode,
  ExamRulePreset,
  GradeLevel,
  KeyAccuracyStat,
  Language,
  SoundProfile,
  TestResult,
  TypingViewMode,
} from '../types';
import {
  compilePassage,
  convertBijoyKeysToUnicode,
  describeKeyStep,
  isPrintableTypingKey,
} from '../utils/bijoyEngine';
import { FINGER_INFO, KEY_BY_CODE, getShiftSideForFinger } from '../utils/keyboardMap';
import {
  GRADE_BENCHMARKS,
  calculateGovtWordRule,
  countGuidedErrorWords,
  formatTimer,
} from '../utils/metrics';
import {
  EXAM_RULE_PRESETS,
  analyzeWordAndClusterErrors,
  buildWordDiff,
  calculateExamTypingMetrics,
  countUnicodeClusters,
  type WordDiffResult,
} from '../utils/examCalculator';
import { SOUND_PROFILE_LIST, playKeyFeedback, playKeyRelease } from '../utils/sound';
import { VisualKeyboard } from './VisualKeyboard';
import { WordDiffReview } from './WordDiffReview';

export interface ActiveSessionConfig {
  sourceType: 'lesson' | 'exam' | 'custom' | 'quick' | 'drill';
  sourceId?: string;
  title: string;
  subtitle?: string;
  language: Language;
  grade?: GradeLevel;
  text: string;
  durationSec: number;
  targetWpm: number;
  targetAccuracy: number;
  backspaceMode: BackspaceMode;
  untimed?: boolean;
}

export interface SessionCompletionPayload {
  result: TestResult;
  keyStatsDelta: Record<string, KeyAccuracyStat>;
  missedWords: string[];
}

export interface MockExamStageContext {
  grade: GradeLevel;
  stage: 'bn' | 'en';
  bnCompleted?: { result: TestResult; diff: WordDiffResult };
  onContinueToEnglish?: (bnResult: TestResult, bnDiff: WordDiffResult) => void;
  onExitMock?: () => void;
}

interface TypingStageProps {
  session: ActiveSessionConfig;
  viewMode: TypingViewMode;
  rulePreset: ExamRulePreset;
  soundEnabled: boolean;
  soundProfile: SoundProfile;
  showKeyboardGuide: boolean;
  mockExam?: MockExamStageContext | null;
  onChangeViewMode: (mode: TypingViewMode) => void;
  onChangeRulePreset: (preset: ExamRulePreset) => void;
  onToggleSound: () => void;
  onChangeSoundProfile: (profile: SoundProfile) => void;
  onToggleGuide: () => void;
  onSwitchLanguage: (lang: Language) => void;
  onChangeDuration: (durationSec: number) => void;
  onOpenCustom: () => void;
  onComplete: (payload: SessionCompletionPayload) => void;
  onStartWeakKeyDrill: (lang: Language) => void;
  onNextItem?: () => void;
  nextItemLabel?: string;
}

/** Find the full word from the original passage surrounding a token index so mistake drills store real words */
function getWordForTokenIndex(
  tokens: Array<{ text: string; isSpace: boolean }>,
  tokenIndex: number
): string {
  if (tokenIndex < 0 || tokenIndex >= tokens.length || tokens[tokenIndex].isSpace) return '';
  let start = tokenIndex;
  while (start > 0 && !tokens[start - 1].isSpace) start--;
  let end = tokenIndex;
  while (end + 1 < tokens.length && !tokens[end + 1].isSpace) end++;
  return tokens
    .slice(start, end + 1)
    .map((t) => t.text)
    .join('')
    .replace(/[।,.:;!?'"()[\]]/g, '')
    .trim();
}

export function TypingStage({
  session,
  viewMode,
  rulePreset,
  soundEnabled,
  soundProfile,
  showKeyboardGuide,
  mockExam,
  onChangeViewMode,
  onChangeRulePreset,
  onToggleSound,
  onChangeSoundProfile,
  onToggleGuide,
  onSwitchLanguage,
  onChangeDuration,
  onOpenCustom,
  onComplete,
  onStartWeakKeyDrill,
  onNextItem,
  nextItemLabel,
}: TypingStageProps) {
  const activeRule = EXAM_RULE_PRESETS[rulePreset];
  const { tokens, steps } = useMemo(
    () => compilePassage(session.text, session.language),
    [session.text, session.language]
  );

  // Shared typing buffers (raw physical ASCII keys for both Guided and Paper Split modes)
  const [typedKeys, setTypedKeys] = useState<string[]>([]);
  const [stepStates, setStepStates] = useState<Array<'correct' | 'wrong'>>([]);
  const [errorCount, setErrorCount] = useState(0);
  const [errorSamples, setErrorSamples] = useState<string[]>([]);
  const [missedWordSet, setMissedWordSet] = useState<string[]>([]);
  const [keyStatsDelta, setKeyStatsDelta] = useState<Record<string, KeyAccuracyStat>>({});
  const [backspaceUsed, setBackspaceUsed] = useState(0);

  // Timer & completion state
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [finished, setFinished] = useState(false);
  const [finalResult, setFinalResult] = useState<TestResult | null>(null);
  const [finalDiff, setFinalDiff] = useState<WordDiffResult | null>(null);
  const [paperBreakdown, setPaperBreakdown] = useState<{
    correctWords: number;
    wrongWords: number;
    typedWords: number;
    totalExpectedWords: number;
  } | null>(null);

  const [pressedCode, setPressedCode] = useState<string | null>(null);
  const [isFocused, setIsFocused] = useState(true);

  const stageRef = useRef<HTMLDivElement>(null);
  const activeTokenRef = useRef<HTMLSpanElement>(null);
  const paperOutputEndRef = useRef<HTMLSpanElement>(null);
  const finalizedRef = useRef(false);

  const resetAll = () => {
    setTypedKeys([]);
    setStepStates([]);
    setErrorCount(0);
    setErrorSamples([]);
    setMissedWordSet([]);
    setKeyStatsDelta({});
    setBackspaceUsed(0);
    setStartedAt(null);
    setElapsedSec(0);
    setFinished(false);
    setFinalResult(null);
    setFinalDiff(null);
    setPaperBreakdown(null);
    finalizedRef.current = false;
    stageRef.current?.focus();
  };

  useEffect(() => {
    resetAll();
  }, [session.text, session.language, session.durationSec, session.sourceId, session.title, viewMode]);

  useEffect(() => {
    if (viewMode === 'guided' && activeTokenRef.current) {
      activeTokenRef.current.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
    if (viewMode === 'paper' && paperOutputEndRef.current) {
      paperOutputEndRef.current.scrollIntoView({ block: 'nearest' });
    }
  }, [typedKeys.length, viewMode]);

  const finishGuidedSession = (
    keysSnapshot: string[],
    statesSnapshot: Array<'correct' | 'wrong'>,
    errSnapshot: number,
    samplesSnapshot: string[],
    wordsSnapshot: string[],
    keyDeltaSnapshot: Record<string, KeyAccuracyStat>,
    bsUsedSnapshot: number,
    elapsedSnapshot: number
  ) => {
    if (finalizedRef.current) return;
    finalizedRef.current = true;
    setFinished(true);

    const safeElapsed = Math.max(1, elapsedSnapshot);
    const correctTyped = statesSnapshot.filter((s) => s === 'correct').length;
    const totalTyped = keysSnapshot.length;
    const uncorrectedErrors = statesSnapshot.filter((s) => s === 'wrong').length;
    const errorWords = countGuidedErrorWords(steps, tokens, statesSnapshot);
    const typedUnicode =
      session.language === 'bn'
        ? convertBijoyKeysToUnicode(keysSnapshot.join(''))
        : keysSnapshot.join('');
    const typedClusters = countUnicodeClusters(typedUnicode, session.language, {
      excludeSpaces: true,
    });
    const clusterAccuracyPct =
      totalTyped > 0 ? Math.round((correctTyped / totalTyped) * 1000) / 10 : 100;

    const exam = calculateExamTypingMetrics({
      language: session.language,
      typedKeystrokes: totalTyped,
      elapsedSec: safeElapsed,
      targetWpm: session.targetWpm,
      backspaceMode: activeRule.backspaceMode,
      backspaceUsed: bsUsedSnapshot,
      backspacePenaltyWeight: activeRule.backspacePenaltyWeight,
      maxErrorPct: activeRule.maxErrorPct,
      errorWords,
      uncorrectedKeyErrors: uncorrectedErrors,
      typedClusters,
      clusterAccuracyPct,
      penalizeByWholeWord: false,
    });

    const diff = buildWordDiff(session.text, typedUnicode, session.language);

    const isUntimed = Boolean(session.untimed);
    const result: TestResult = {
      id: `res-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp: new Date().toISOString(),
      sourceType: session.sourceType,
      sourceId: session.sourceId,
      title: session.title,
      language: session.language,
      grade: session.grade,
      viewMode: 'guided',
      durationSec: isUntimed ? 0 : session.durationSec,
      elapsedSec: Math.round(safeElapsed),
      grossWpm: exam.rawWpm,
      netWpm: exam.netWpm,
      accuracy: isUntimed ? clusterAccuracyPct : exam.govtRule.accuracyPct,
      keystrokes: totalTyped,
      correctKeys: correctTyped,
      errors: isUntimed ? uncorrectedErrors : exam.govtRule.errorWords,
      backspaceUsed: exam.backspaceUsed,
      backspaceMode: activeRule.backspaceMode,
      targetWpm: isUntimed ? 0 : session.targetWpm,
      targetAccuracy: isUntimed ? session.targetAccuracy : 100 - activeRule.maxErrorPct,
      passed: isUntimed ? clusterAccuracyPct >= session.targetAccuracy : exam.passed,
      errorSamples: Array.from(new Set(samplesSnapshot)).slice(0, 8),
      totalWords: exam.govtRule.totalWords,
      correctWords: exam.govtRule.correctWords,
      errorWords: exam.govtRule.errorWords,
      maxAllowedErrors: exam.govtRule.maxAllowedErrors,
      errorPct: exam.govtRule.errorPct,
      errorPenaltyWpm: exam.errorPenaltyWpm,
      backspacePenaltyWpm: exam.backspacePenaltyWpm,
      typedClusters: exam.typedClusters,
      clusterAccuracyPct: exam.clusterAccuracyPct,
      rulePreset,
    };

    setFinalResult(result);
    setFinalDiff(diff);
    setPaperBreakdown(null);
    onComplete({
      result,
      keyStatsDelta: keyDeltaSnapshot,
      missedWords: Array.from(new Set(wordsSnapshot)),
    });
  };

  const finishPaperSession = (
    keysSnapshot: string[],
    bsUsedSnapshot: number,
    elapsedSnapshot: number
  ) => {
    if (finalizedRef.current) return;
    finalizedRef.current = true;
    setFinished(true);

    const safeElapsed = Math.max(1, elapsedSnapshot);
    const typedUnicode =
      session.language === 'bn'
        ? convertBijoyKeysToUnicode(keysSnapshot.join(''))
        : keysSnapshot.join('');

    const analysis = analyzeWordAndClusterErrors(session.text, typedUnicode, session.language);
    const diff = buildWordDiff(session.text, typedUnicode, session.language);
    const exam = calculateExamTypingMetrics({
      language: session.language,
      typedKeystrokes: keysSnapshot.length,
      elapsedSec: safeElapsed,
      targetWpm: session.targetWpm,
      backspaceMode: activeRule.backspaceMode,
      backspaceUsed: bsUsedSnapshot,
      backspacePenaltyWeight: activeRule.backspacePenaltyWeight,
      maxErrorPct: activeRule.maxErrorPct,
      errorWords: analysis.wrongWords,
      wordCountOverride: analysis.typedWords,
      typedClusters: analysis.clusterStats.typedClusters,
      clusterAccuracyPct: analysis.clusterStats.clusterAccuracyPct,
      penalizeByWholeWord: true,
    });

    const isUntimed = Boolean(session.untimed);
    const result: TestResult = {
      id: `res-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp: new Date().toISOString(),
      sourceType: session.sourceType,
      sourceId: session.sourceId,
      title: `${session.title} (Paper)`,
      language: session.language,
      grade: session.grade,
      viewMode: 'paper',
      durationSec: isUntimed ? 0 : session.durationSec,
      elapsedSec: Math.round(safeElapsed),
      grossWpm: exam.rawWpm,
      netWpm: exam.netWpm,
      accuracy: isUntimed ? exam.clusterAccuracyPct : exam.govtRule.accuracyPct,
      keystrokes: keysSnapshot.length,
      correctKeys: Math.max(0, keysSnapshot.length - analysis.wrongWords * 5),
      errors: exam.govtRule.errorWords,
      backspaceUsed: exam.backspaceUsed,
      backspaceMode: activeRule.backspaceMode,
      targetWpm: isUntimed ? 0 : session.targetWpm,
      targetAccuracy: isUntimed ? session.targetAccuracy : 100 - activeRule.maxErrorPct,
      passed: isUntimed ? exam.clusterAccuracyPct >= session.targetAccuracy : exam.passed,
      errorSamples: analysis.missedSamples,
      totalWords: exam.govtRule.totalWords,
      correctWords: exam.govtRule.correctWords,
      errorWords: exam.govtRule.errorWords,
      maxAllowedErrors: exam.govtRule.maxAllowedErrors,
      errorPct: exam.govtRule.errorPct,
      errorPenaltyWpm: exam.errorPenaltyWpm,
      backspacePenaltyWpm: exam.backspacePenaltyWpm,
      typedClusters: exam.typedClusters,
      clusterAccuracyPct: exam.clusterAccuracyPct,
      rulePreset,
    };

    setFinalResult(result);
    setFinalDiff(diff);
    setPaperBreakdown({
      correctWords: analysis.correctWords,
      wrongWords: analysis.wrongWords,
      typedWords: analysis.typedWords,
      totalExpectedWords: analysis.totalExpectedWords,
    });
    onComplete({
      result,
      keyStatsDelta: {},
      missedWords: analysis.missedSamples,
    });
  };

  // Timer tick (tracks elapsed time; only counts down and auto-finishes for timed sessions)
  useEffect(() => {
    if (!startedAt || finished) return;
    const id = window.setInterval(() => {
      const nowElapsed = (Date.now() - startedAt) / 1000;
      if (!session.untimed && nowElapsed >= session.durationSec) {
        setElapsedSec(session.durationSec);
        if (viewMode === 'paper') {
          finishPaperSession(typedKeys, backspaceUsed, session.durationSec);
        } else {
          finishGuidedSession(
            typedKeys,
            stepStates,
            errorCount,
            errorSamples,
            missedWordSet,
            keyStatsDelta,
            backspaceUsed,
            session.durationSec
          );
        }
      } else {
        setElapsedSec(nowElapsed);
      }
    }, 200);
    return () => window.clearInterval(id);
  });

  // Physical keyboard capture for both Guided & Paper Split modes
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (finished) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.closest('[role="dialog"]'))
      ) {
        return;
      }

      if (e.ctrlKey || e.metaKey || e.altKey) return;

      if (e.key === ' ' || e.key === 'Backspace') {
        e.preventDefault();
      }

      setPressedCode(e.code);
      window.setTimeout(() => {
        setPressedCode((prev) => (prev === e.code ? null : prev));
      }, 110);

      if (e.key === 'Escape') {
        resetAll();
        return;
      }

      if (e.key === 'Backspace') {
        if (activeRule.backspaceMode === 'strict' || typedKeys.length === 0) return;
        if (soundEnabled) playKeyFeedback(false, soundProfile, e.code || 'Backspace');
        setTypedKeys((prev) => prev.slice(0, -1));
        if (viewMode === 'guided') {
          setStepStates((prev) => prev.slice(0, -1));
        }
        setBackspaceUsed((prev) => prev + 1);
        return;
      }

      if (!isPrintableTypingKey(e.key)) return;

      const nowStarted = startedAt ?? Date.now();
      if (!startedAt) {
        setStartedAt(nowStarted);
      }

      // Paper Split mode: free typing into the right document pane
      if (viewMode === 'paper') {
        if (soundEnabled) playKeyFeedback(false, soundProfile, e.code || e.key);
        setTypedKeys((prev) => [...prev, e.key]);
        return;
      }

      // Guided mode: keystroke-by-keystroke tracking + heatmap stats
      if (typedKeys.length >= steps.length) return;

      const idx = typedKeys.length;
      const expected = steps[idx];
      const isCorrect = e.key === expected.key;

      if (soundEnabled) {
        playKeyFeedback(!isCorrect, soundProfile, e.code || e.key);
      }

      const nextKeys = [...typedKeys, e.key];
      const nextStates: Array<'correct' | 'wrong'> = [
        ...stepStates,
        isCorrect ? 'correct' : 'wrong',
      ];
      const nextErr = isCorrect ? errorCount : errorCount + 1;
      const nextSamples = isCorrect
        ? errorSamples
        : [...errorSamples, expected.bijoyGlyph === 'Space' ? 'Space' : expected.bijoyGlyph];

      let nextWords = missedWordSet;
      if (!isCorrect) {
        const w = getWordForTokenIndex(tokens, expected.tokenIndex);
        if (w) nextWords = [...missedWordSet, w];
      }

      const expCode = expected.code || '';
      const nextDelta = { ...keyStatsDelta };
      if (expCode) {
        const prev = nextDelta[expCode] ?? { hits: 0, misses: 0 };
        nextDelta[expCode] = {
          hits: prev.hits + (isCorrect ? 1 : 0),
          misses: prev.misses + (isCorrect ? 0 : 1),
        };
      }

      setTypedKeys(nextKeys);
      setStepStates(nextStates);
      setKeyStatsDelta(nextDelta);
      if (!isCorrect) {
        setErrorCount(nextErr);
        setErrorSamples(nextSamples);
        setMissedWordSet(nextWords);
      }

      if (nextKeys.length >= steps.length) {
        const elapsedNow = Math.max(1, (Date.now() - nowStarted) / 1000);
        setElapsedSec(elapsedNow);
        finishGuidedSession(
          nextKeys,
          nextStates,
          nextErr,
          nextSamples,
          nextWords,
          nextDelta,
          backspaceUsed,
          elapsedNow
        );
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (!soundEnabled || finished) return;
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.closest('[role="dialog"]'))
      ) {
        return;
      }
      if (isPrintableTypingKey(e.key) || e.key === 'Backspace' || e.key === 'Enter') {
        playKeyRelease(soundProfile, e.code || e.key);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  });

  const livePreviewOutput =
    session.language === 'bn'
      ? convertBijoyKeysToUnicode(typedKeys.join(''))
      : typedKeys.join('');

  const liveWordCount = livePreviewOutput.trim()
    ? livePreviewOutput.trim().split(/\s+/).length
    : 0;
  const expectedWordCount = session.text.trim()
    ? session.text.trim().split(/\s+/).length
    : 0;

  const wrongCurrentCount = stepStates.filter((s) => s === 'wrong').length;
  const liveGuidedErrorWords =
    viewMode === 'guided' ? countGuidedErrorWords(steps, tokens, stepStates) : 0;
  const liveExam = calculateExamTypingMetrics({
    language: session.language,
    typedKeystrokes: typedKeys.length,
    elapsedSec,
    targetWpm: session.targetWpm,
    backspaceMode: activeRule.backspaceMode,
    backspaceUsed,
    backspacePenaltyWeight: activeRule.backspacePenaltyWeight,
    maxErrorPct: activeRule.maxErrorPct,
    errorWords: viewMode === 'paper' ? 0 : liveGuidedErrorWords,
    uncorrectedKeyErrors: viewMode === 'paper' ? 0 : wrongCurrentCount,
    penalizeByWholeWord: false,
  });
  const liveKeystrokeWords = liveExam.keystrokeWords;
  const liveGovtRule = liveExam.govtRule;
  const liveMetrics = {
    rawWpm: liveExam.rawWpm,
    netWpm: liveExam.netWpm,
    accuracy: liveKeystrokeWords > 0 ? liveGovtRule.accuracyPct : 100,
    backspacePenaltyWpm: liveExam.backspacePenaltyWpm,
  };

  const remainingSec = Math.max(0, session.durationSec - elapsedSec);
  const progressPct =
    viewMode === 'paper'
      ? expectedWordCount > 0
        ? Math.min(100, (liveWordCount / expectedWordCount) * 100)
        : 0
      : steps.length > 0
        ? Math.min(100, (typedKeys.length / steps.length) * 100)
        : 0;

  const currentStep =
    viewMode === 'guided' && typedKeys.length < steps.length ? steps[typedKeys.length] : null;
  const currentToken = currentStep ? tokens[currentStep.tokenIndex] ?? null : null;
  const currentKeyDef = currentStep ? KEY_BY_CODE.get(currentStep.code) ?? null : null;
  const currentFinger = currentKeyDef ? FINGER_INFO[currentKeyDef.finger] : null;
  const shiftSideLabel =
    currentStep?.shift && currentKeyDef
      ? getShiftSideForFinger(currentKeyDef.finger) === 'ShiftLeft'
        ? 'Left Shift'
        : 'Right Shift'
      : null;

  const currentTokenSteps = currentToken
    ? steps.slice(currentToken.stepStart, currentToken.stepEnd)
    : [];
  const currentStepOffsetInToken = currentToken ? typedKeys.length - currentToken.stepStart : 0;

  return (
    <div className="flex flex-col gap-3.5 w-full">
      {/* Compact Workspace Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 pb-3 border-b border-slate-200/80 dark:border-slate-800/80">
        {/* Left: Language + View Mode + Duration + Backspace */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Language switcher (hidden during combined mock exam) */}
          {!mockExam && (
            <div
              className="flex items-center p-1 rounded-lg bg-slate-200/70 dark:bg-[#211C13]"
              role="group"
              aria-label="Typing language"
            >
              <button
                type="button"
                onClick={() => onSwitchLanguage('bn')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  session.language === 'bn'
                    ? 'bg-white dark:bg-[#4C422E] text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                Bangla · Bijoy
              </button>
              <button
                type="button"
                onClick={() => onSwitchLanguage('en')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  session.language === 'en'
                    ? 'bg-white dark:bg-[#4C422E] text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                English
              </button>
            </div>
          )}

          {/* Mode toggle: Guided vs Paper Split */}
          <div
            className="flex items-center p-1 rounded-lg bg-slate-200/70 dark:bg-[#211C13]"
            role="group"
            aria-label="Typing view mode"
          >
            <button
              type="button"
              onClick={() => onChangeViewMode('guided')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                viewMode === 'guided'
                  ? 'bg-white dark:bg-[#4C422E] text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Guided
            </button>
            <button
              type="button"
              onClick={() => onChangeViewMode('paper')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                viewMode === 'paper'
                  ? 'bg-white dark:bg-[#4C422E] text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <Columns2 className="w-3 h-3" />
              Paper Split
            </button>
          </div>

          {/* Duration selector (hidden for untimed beginner lessons) */}
          {session.untimed ? (
            <div
              className="px-2.5 py-1.5 rounded-lg bg-slate-200/70 dark:bg-[#211C13] text-xs font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap shrink-0"
              data-testid="untimed-indicator"
            >
              Untimed · Self-paced
            </div>
          ) : (
            <div
              className="flex items-center p-1 rounded-lg bg-slate-200/70 dark:bg-[#211C13]"
              role="group"
              aria-label="Test duration"
            >
              {[
                { label: '1m', value: 60 },
                { label: '3m', value: 180 },
                { label: '5m', value: 300 },
                { label: '10m', value: 600 },
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onChangeDuration(opt.value)}
                  className={`px-2 py-1 text-xs font-mono-nums font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    session.durationSec === opt.value
                      ? 'bg-white dark:bg-[#4C422E] text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}

          {/* Rule Preset selector (Strict / Standard / Lenient) */}
          <div
            className="flex items-center p-1 rounded-lg bg-slate-200/70 dark:bg-[#211C13]"
            role="group"
            aria-label="Exam rule preset"
          >
            {(['strict', 'standard', 'lenient'] as const).map((presetKey) => {
              const cfg = EXAM_RULE_PRESETS[presetKey];
              return (
                <button
                  key={presetKey}
                  type="button"
                  onClick={() => onChangeRulePreset(presetKey)}
                  title={cfg.description}
                  className={`px-2 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    rulePreset === presetKey
                      ? 'bg-white dark:bg-[#4C422E] text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {cfg.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Utility actions */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onOpenCustom}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-white dark:hover:bg-[#453B29] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <FilePlus2 className="w-3.5 h-3.5" />
            Custom Text
          </button>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onToggleSound}
              aria-label={soundEnabled ? 'Mute mechanical key sound' : 'Enable mechanical key sound'}
              aria-pressed={soundEnabled}
              className={`inline-flex items-center gap-1.5 p-1.5 rounded-lg border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                soundEnabled
                  ? 'border-[#0F766E]/40 dark:border-[#2DD4BF]/40 text-[#0F766E] dark:text-[#5EEAD4] bg-teal-50/70 dark:bg-teal-950/25'
                  : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
              title={
                soundEnabled
                  ? 'Mute mechanical keyboard sound'
                  : 'Enable mechanical keyboard sound'
              }
            >
              {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            </button>
            {soundEnabled && (
              <select
                value={soundProfile}
                onChange={(e) => onChangeSoundProfile(e.target.value as SoundProfile)}
                aria-label="Mechanical switch sound profile"
                title="Switch sound profile"
                className="h-[28px] px-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#362E20] text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0F766E] cursor-pointer"
              >
                {SOUND_PROFILE_LIST.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            )}
          </div>
          {viewMode === 'guided' && (
            <button
              type="button"
              onClick={onToggleGuide}
              aria-label={
                showKeyboardGuide ? 'Hide keyboard and hand guide' : 'Show keyboard and hand guide'
              }
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                showKeyboardGuide
                  ? 'border-[#0F766E]/40 dark:border-[#2DD4BF]/40 text-[#0F766E] dark:text-[#5EEAD4] bg-teal-50/70 dark:bg-teal-950/25'
                  : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
              }`}
            >
              {showKeyboardGuide ? (
                <Eye className="w-3.5 h-3.5" />
              ) : (
                <EyeOff className="w-3.5 h-3.5" />
              )}
              Hand Guide
            </button>
          )}
          <button
            type="button"
            onClick={resetAll}
            aria-label="Restart typing session"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-[#453B29] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Restart
          </button>
        </div>
      </div>

      {/* Subtle Mock Exam stage indicator */}
      {mockExam && (
        <div
          className="flex items-center justify-between gap-4 px-4 py-2 rounded-lg border border-[#0F766E]/30 dark:border-[#2DD4BF]/30 bg-teal-50/60 dark:bg-teal-950/20 text-xs"
          data-testid="mock-exam-banner"
        >
          <div className="flex items-center gap-2 text-slate-800 dark:text-slate-200">
            <span className="font-semibold text-[#0F766E] dark:text-[#5EEAD4]">
              {mockExam.grade} Mock Exam
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {mockExam.stage === 'bn'
                ? 'Paper 1 of 2 (Bangla · Bijoy)'
                : 'Paper 2 of 2 (English · QWERTY)'}
            </span>
          </div>
          {mockExam.onExitMock && (
            <button
              type="button"
              onClick={mockExam.onExitMock}
              className="text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white underline underline-offset-2 cursor-pointer whitespace-nowrap"
            >
              Exit Mock
            </button>
          )}
        </div>
      )}

      {/* Session Title + Live Metrics */}
      <div className="flex items-end justify-between gap-6">
        <div className="flex flex-col gap-0.5 min-w-0">
          <h1 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100 truncate">
            {session.title}
          </h1>
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <span>
              {session.language === 'bn' ? 'Built-in Bijoy' : 'Standard QWERTY'}
            </span>
            {session.grade && (
              <>
                <span aria-hidden="true">·</span>
                <span>{session.grade}</span>
              </>
            )}
            {session.subtitle && (
              <>
                <span aria-hidden="true">·</span>
                <span className="truncate max-w-[260px]">{session.subtitle}</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span className="tabular-nums whitespace-nowrap">
              {session.untimed
                ? `Accuracy goal ${session.targetAccuracy}% · No time limit`
                : `Target ${session.targetWpm} WPM · ≤${activeRule.maxErrorPct}% err`}
            </span>
          </div>
        </div>

        {/* Unboxed Tabular Live Metrics */}
        <div className="flex items-center gap-5 shrink-0">
          <div className="flex flex-col items-end">
            <span className="text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
              {viewMode === 'paper' ? 'Pace WPM' : 'Net WPM'}
            </span>
            <span
              className="text-xl font-semibold font-mono-nums leading-tight text-slate-900 dark:text-slate-100"
              data-testid="live-net-wpm"
              title={`Raw ${liveMetrics.rawWpm} WPM${liveMetrics.backspacePenaltyWpm > 0 ? ` · −${liveMetrics.backspacePenaltyWpm} backspace penalty` : ''}`}
            >
              {liveMetrics.netWpm}
            </span>
          </div>
          {viewMode === 'guided' ? (
            <>
              <div className="flex flex-col items-end">
                <span className="text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">Words</span>
                <span className="text-xl font-semibold font-mono-nums leading-tight text-slate-900 dark:text-slate-100">
                  {liveKeystrokeWords}
                </span>
              </div>
              <div className="flex flex-col items-end">
                <span className="text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">Errors</span>
                <span
                  className={`text-xl font-semibold font-mono-nums leading-tight ${
                    liveGuidedErrorWords > liveGovtRule.maxAllowedErrors
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-slate-900 dark:text-slate-100'
                  }`}
                >
                  {liveGuidedErrorWords}
                  <span className="text-xs font-normal text-slate-400 dark:text-slate-500">
                    /{liveGovtRule.maxAllowedErrors}
                  </span>
                </span>
              </div>
              <div className="flex flex-col items-end">
                <span className="text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">Accuracy</span>
                <span className="text-xl font-semibold font-mono-nums leading-tight text-slate-900 dark:text-slate-100">
                  {liveKeystrokeWords > 0 ? `${liveGovtRule.accuracyPct}%` : `${liveMetrics.accuracy}%`}
                </span>
              </div>
            </>
          ) : (
            <div className="flex flex-col items-end">
              <span className="text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">Words</span>
              <span className="text-xl font-semibold font-mono-nums leading-tight text-slate-900 dark:text-slate-100">
                {liveWordCount}
                <span className="text-xs font-normal text-slate-400 dark:text-slate-500">
                  /{expectedWordCount}
                </span>
              </span>
            </div>
          )}
          <div className="flex flex-col items-end min-w-[58px]">
            <span className="text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
              {session.untimed ? 'Timer' : 'Time'}
            </span>
            <span
              title={session.untimed ? `Elapsed: ${formatTimer(elapsedSec)}` : undefined}
              className={`text-xl font-semibold font-mono-nums leading-tight ${
                !session.untimed && startedAt && remainingSec <= 15
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-[#0F766E] dark:text-[#2DD4BF]'
              }`}
            >
              {session.untimed ? 'Off' : formatTimer(remainingSec)}
            </span>
          </div>
        </div>
      </div>

      {/* Main Typing Surface OR Result Summary */}
      {!finished ? (
        viewMode === 'paper' ? (
          /* ===================== PRINTED-PAPER SPLIT-SCREEN EXAM MODE ===================== */
          <div className="flex flex-col gap-3.5" data-testid="paper-split-stage">
            <div className="grid grid-cols-2 gap-4 items-stretch min-h-[430px]">
              {/* Left Pane: Printed Question Sheet */}
              <div className="paper-texture rounded-xl border border-slate-300 dark:border-slate-700 bg-[#FBF5DF] dark:bg-[#3D3424] p-6 flex flex-col justify-between gap-4 shadow-xs">
                <div className="flex flex-col gap-4">
                  <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200/80 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-medium text-slate-700 dark:text-slate-200">
                      Printed Question Sheet
                    </span>
                    <span className="font-mono-nums">{expectedWordCount} words</span>
                  </div>

                  <p
                    className={`select-none text-slate-900 dark:text-slate-100 whitespace-pre-wrap ${
                      session.language === 'bn'
                        ? 'font-bangla text-[22px] leading-[1.95]'
                        : 'font-serif text-[19px] leading-[1.85]'
                    }`}
                  >
                    {session.text}
                  </p>
                </div>

                <div className="text-[11px] text-slate-500 dark:text-slate-400 pt-3 border-t border-slate-200/70 dark:border-slate-800">
                  Real exam simulation: copy the full passage into the right pane without next-key hints. Graded word-by-word when you finish.
                </div>
              </div>

              {/* Right Pane: Blank Document Typing Area */}
              <div
                ref={stageRef}
                tabIndex={0}
                onFocus={() => setIsFocused(true)}
                onBlur={() => setIsFocused(false)}
                onClick={() => stageRef.current?.focus()}
                className={`paper-texture relative rounded-xl border bg-white dark:bg-[#362E20] p-6 flex flex-col justify-between gap-4 outline-none cursor-text transition-colors shadow-xs ${
                  isFocused
                    ? 'border-[#0F766E]/80 dark:border-[#2DD4BF]/70'
                    : 'border-slate-300 dark:border-slate-700'
                }`}
                aria-label="Blank exam typing document. Start typing directly on your keyboard."
              >
                <div className="absolute top-0 left-0 right-0 h-[2px] bg-slate-100 dark:bg-slate-800 overflow-hidden rounded-t-xl">
                  <div
                    className="h-full bg-[#0F766E] dark:bg-[#2DD4BF] transition-all duration-150"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>

                <div className="flex flex-col gap-4 flex-1 min-h-0">
                  <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-medium text-slate-700 dark:text-slate-200">
                      Your Typed Copy ({session.language === 'bn' ? 'Bijoy Bangla' : 'English'})
                    </span>
                    <span className="font-mono-nums">{liveWordCount} words typed</span>
                  </div>

                  <div
                    className={`flex-1 max-h-[300px] overflow-y-auto pr-1 text-slate-900 dark:text-slate-100 whitespace-pre-wrap break-words ${
                      session.language === 'bn'
                        ? 'font-bangla text-[22px] leading-[1.95]'
                        : 'font-mono text-[17px] leading-[1.85]'
                    }`}
                    data-testid="paper-live-output"
                  >
                    {typedKeys.length === 0 ? (
                      <span className="text-slate-400 dark:text-slate-500 text-sm font-sans">
                        {session.language === 'bn'
                          ? 'Start typing directly on your English keyboard — Bijoy Bangla converts automatically as you type.'
                          : 'Click here and start copying the passage from the left sheet.'}
                      </span>
                    ) : (
                      <>
                        {livePreviewOutput}
                        <span
                          ref={paperOutputEndRef}
                          className="inline-block w-[2px] h-5 align-middle ml-0.5 bg-[#0F766E] dark:bg-[#2DD4BF] animate-caret"
                        />
                      </>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {session.backspaceMode === 'strict'
                      ? 'Strict exam mode: Backspace disabled'
                      : 'Press Backspace to correct mistakes before submitting'}
                  </span>
                  <button
                    type="button"
                    disabled={typedKeys.length === 0}
                    onClick={() =>
                      finishPaperSession(
                        typedKeys,
                        backspaceUsed,
                        Math.max(1, startedAt ? (Date.now() - startedAt) / 1000 : 1)
                      )
                    }
                    className="px-4 py-1.5 text-xs font-medium rounded-lg bg-[#0F766E] hover:bg-[#115E59] dark:bg-[#14B8A6] dark:hover:bg-[#2DD4BF] text-white dark:text-[#1A150B] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Finish &amp; Grade
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* ===================== GUIDED BIJOY / QWERTY MODE ===================== */
          <>
            <div
              ref={stageRef}
              tabIndex={0}
              onFocus={() => setIsFocused(true)}
              onBlur={() => setIsFocused(false)}
              onClick={() => stageRef.current?.focus()}
              className={`paper-texture relative rounded-xl border bg-white dark:bg-[#362E20] px-6 py-5 transition-colors outline-none cursor-text shadow-xs ${
                isFocused
                  ? 'border-[#0F766E]/70 dark:border-[#2DD4BF]/60'
                  : 'border-slate-300 dark:border-slate-700'
              }`}
              aria-label="Typing passage stage. Start typing directly on your physical keyboard."
            >
              <div className="absolute top-0 left-0 right-0 h-[2px] bg-slate-100 dark:bg-slate-800 overflow-hidden rounded-t-xl">
                <div
                  className="h-full bg-[#0F766E] dark:bg-[#2DD4BF] transition-all duration-150"
                  style={{ width: `${progressPct}%` }}
                />
              </div>

              <div
                className={`h-[138px] overflow-y-auto pr-2 select-none ${
                  session.language === 'bn'
                    ? 'font-bangla text-[24px] leading-[46px]'
                    : 'font-mono text-[19px] leading-[46px] tracking-[0.01em]'
                }`}
                data-testid="passage-display"
              >
                {tokens.map((tok, idx) => {
                  const isDone = typedKeys.length >= tok.stepEnd;
                  const isActive =
                    typedKeys.length >= tok.stepStart && typedKeys.length < tok.stepEnd;
                  const hasAnyError = stepStates
                    .slice(tok.stepStart, Math.min(tok.stepEnd, stepStates.length))
                    .some((s) => s === 'wrong');

                  let colorClass = 'text-[#5A4C30] dark:text-[#D1C194]';
                  if (isDone) {
                    colorClass = hasAnyError
                      ? 'text-rose-700 dark:text-rose-300 underline decoration-rose-500/90 underline-offset-4'
                      : 'text-emerald-800 dark:text-emerald-300';
                  } else if (isActive) {
                    colorClass = hasAnyError
                      ? 'text-rose-700 dark:text-rose-200 bg-rose-100 dark:bg-rose-950/60 rounded-xs underline decoration-rose-600 dark:decoration-rose-400 decoration-2 underline-offset-[6px]'
                      : 'text-[#120E07] dark:text-[#FFF8E2] bg-[#DFF2EE] dark:bg-[#1E473E] rounded-xs underline decoration-[#0A6258] dark:decoration-[#3DE6D0] decoration-2 underline-offset-[6px]';
                  }

                  if (tok.isSpace) {
                    return (
                      <span
                        key={idx}
                        ref={isActive ? activeTokenRef : undefined}
                        className={`inline-block whitespace-pre ${
                          isActive
                            ? 'bg-teal-500/25 dark:bg-teal-400/25 rounded-xs border-b-2 border-[#0F766E] dark:border-[#2DD4BF]'
                            : isDone && hasAnyError
                              ? 'bg-rose-500/25 rounded-xs'
                              : ''
                        }`}
                      >
                        {' '}
                      </span>
                    );
                  }

                  return (
                    <span
                      key={idx}
                      ref={isActive ? activeTokenRef : undefined}
                      className={`transition-colors duration-75 ${colorClass}`}
                    >
                      {tok.text}
                    </span>
                  );
                })}
              </div>

              <div className="mt-3.5 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <Keyboard className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0" />
                  {typedKeys.length === 0 ? (
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      {session.untimed
                        ? 'No timer — take your time, follow the highlighted key and matching finger below.'
                        : session.language === 'bn'
                          ? 'Start typing directly on your English keyboard — Bijoy Bangla converts automatically right here.'
                          : 'Start typing on your keyboard — the timer begins on your first keypress.'}
                    </span>
                  ) : (
                    <div
                      className={`truncate text-sm text-slate-700 dark:text-slate-200 ${
                        session.language === 'bn' ? 'font-bangla text-base' : 'font-mono'
                      }`}
                      data-testid="live-output-preview"
                    >
                      {livePreviewOutput.slice(-68)}
                      <span className="inline-block w-[2px] h-4 align-middle ml-0.5 bg-[#0F766E] dark:bg-[#2DD4BF] animate-caret" />
                    </div>
                  )}
                </div>

                <span className="text-xs font-mono-nums text-slate-500 dark:text-slate-400 shrink-0">
                  {typedKeys.length} / {steps.length} keys
                </span>
              </div>
            </div>

            {currentStep && (
              <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#362E20]">
                <div className="flex flex-wrap items-center gap-3 text-sm">
                  <span className="text-xs text-slate-500 dark:text-slate-400">Next key</span>
                  {session.language === 'bn' && currentToken && !currentToken.isSpace && (
                    <>
                      <span className="font-bangla text-lg font-semibold text-slate-900 dark:text-slate-100 leading-none">
                        {currentToken.text}
                      </span>
                      <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
                        →
                      </span>
                      <div className="flex items-center gap-1.5">
                        {currentTokenSteps.map((st, sIdx) => {
                          const isCur = sIdx === currentStepOffsetInToken;
                          const isPast = sIdx < currentStepOffsetInToken;
                          return (
                            <span
                              key={sIdx}
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-mono text-xs border ${
                                isCur
                                  ? 'bg-[#0F766E] dark:bg-[#14B8A6] text-white dark:text-[#1A150B] border-[#0F766E] dark:border-[#14B8A6] font-semibold'
                                  : isPast
                                    ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800'
                                    : 'bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                              }`}
                            >
                              {st.shift ? `Shift+${st.keyLabel}` : st.keyLabel}
                              <span className="font-bangla opacity-90">({st.bijoyGlyph})</span>
                            </span>
                          );
                        })}
                      </div>
                    </>
                  )}

                  {(session.language === 'en' || currentToken?.isSpace) && (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-md font-mono text-xs font-semibold bg-[#0F766E] dark:bg-[#14B8A6] text-white dark:text-[#1A150B]">
                      {describeKeyStep(currentStep, session.language)}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                  {currentFinger && (
                    <span className="font-medium text-slate-800 dark:text-slate-200">
                      {currentFinger.label}
                    </span>
                  )}
                  {shiftSideLabel && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#0F766E] dark:text-[#5EEAD4]">
                        Hold {shiftSideLabel}
                      </span>
                    </>
                  )}
                  {currentStep.note && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-slate-500 dark:text-slate-400">{currentStep.note}</span>
                    </>
                  )}
                </div>
              </div>
            )}

            {showKeyboardGuide && (
              <VisualKeyboard
                language={session.language}
                targetCode={currentStep?.code ?? null}
                targetShift={currentStep?.shift ?? false}
                pressedCode={pressedCode}
                showHands={true}
                compact={true}
              />
            )}
          </>
        )
      ) : (
        /* Completion Result Summary */
        finalResult && (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#362E20] p-7 flex flex-col gap-6">
            <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-start gap-3">
                {finalResult.passed ? (
                  <CheckCircle2 className="w-6 h-6 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
                ) : (
                  <AlertCircle className="w-6 h-6 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" />
                )}
                <div>
                  <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
                    {session.untimed
                      ? finalResult.passed
                        ? 'Lesson Complete — Great Accuracy!'
                        : 'Lesson Complete — Keep Practicing Accuracy'
                      : finalResult.passed
                        ? `PASS — Within ${activeRule.maxErrorPct}% Error Rule & Target Pace`
                        : `FAIL — Below Target Pace or Exceeded ${activeRule.maxErrorPct}% Error Limit`}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    {session.untimed ? (
                      <>
                        {finalResult.title} ·{' '}
                        {finalResult.language === 'bn' ? 'Bangla (Bijoy)' : 'English'} · Untimed ·{' '}
                        {finalResult.accuracy}% key accuracy (goal {finalResult.targetAccuracy}%) ·{' '}
                        {finalResult.errors} mistake(s) · Saved locally
                      </>
                    ) : (
                      <>
                        {finalResult.title} ·{' '}
                        {finalResult.language === 'bn' ? 'Bangla (Bijoy)' : 'English'} ·{' '}
                        {activeRule.label} rule ·{' '}
                        {finalResult.totalWords ?? 0} words ({finalResult.keystrokes} keystrokes ÷ 5) ·{' '}
                        {finalResult.errorWords ?? finalResult.errors} wrong word(s), max{' '}
                        {finalResult.maxAllowedErrors ?? 0} allowed ({activeRule.maxErrorPct}% rule) · Saved locally
                      </>
                    )}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onStartWeakKeyDrill(finalResult.language)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <Target className="w-3.5 h-3.5" />
                  Practice Weak Keys
                </button>
                <button
                  type="button"
                  onClick={resetAll}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Retry
                </button>
                {mockExam?.stage === 'bn' && mockExam.onContinueToEnglish && finalDiff ? (
                  <button
                    type="button"
                    onClick={() => mockExam.onContinueToEnglish!(finalResult, finalDiff)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-[#0F766E] hover:bg-[#115E59] dark:bg-[#14B8A6] dark:hover:bg-[#2DD4BF] text-white dark:text-[#1A150B] transition-colors cursor-pointer"
                  >
                    Continue to English Exam
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  onNextItem && (
                    <button
                      type="button"
                      onClick={onNextItem}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-[#0F766E] hover:bg-[#115E59] dark:bg-[#14B8A6] dark:hover:bg-[#2DD4BF] text-white dark:text-[#1A150B] transition-colors cursor-pointer"
                    >
                      {nextItemLabel || 'Next'}
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )
                )}
              </div>
            </div>

            {/* Key Result Figures */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-6">
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Net WPM</div>
                <div className="text-3xl font-semibold font-mono-nums text-slate-900 dark:text-slate-100 mt-1">
                  {finalResult.netWpm}
                </div>
                <div className="text-[11px] font-mono-nums text-slate-400 dark:text-slate-500 mt-0.5">
                  Raw {finalResult.grossWpm} ·{' '}
                  {finalResult.durationSec === 0 || finalResult.targetWpm === 0
                    ? 'Untimed'
                    : `Target ${finalResult.targetWpm}`}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {paperBreakdown ? 'Correct Words' : 'Words (5 keys = 1)'}
                </div>
                <div className="text-3xl font-semibold font-mono-nums text-slate-900 dark:text-slate-100 mt-1">
                  {paperBreakdown
                    ? `${paperBreakdown.correctWords}/${paperBreakdown.typedWords}`
                    : `${finalResult.correctWords ?? 0}/${finalResult.totalWords ?? 0}`}
                </div>
                <div className="text-[11px] font-mono-nums text-slate-400 dark:text-slate-500 mt-0.5">
                  Min {(finalResult.totalWords ?? 0) - (finalResult.maxAllowedErrors ?? 0)} correct
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Error Words</div>
                <div
                  className={`text-3xl font-semibold font-mono-nums mt-1 ${
                    (finalResult.errorWords ?? 0) > (finalResult.maxAllowedErrors ?? 0)
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-emerald-700 dark:text-emerald-400'
                  }`}
                >
                  {finalResult.errorWords ?? finalResult.errors}
                </div>
                <div className="text-[11px] font-mono-nums text-slate-400 dark:text-slate-500 mt-0.5">
                  Max allowed: {finalResult.maxAllowedErrors ?? 0}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Error Rate</div>
                <div
                  className={`text-3xl font-semibold font-mono-nums mt-1 ${
                    (finalResult.errorPct ?? 0) > activeRule.maxErrorPct
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-slate-900 dark:text-slate-100'
                  }`}
                >
                  {finalResult.errorPct ?? Math.round((100 - finalResult.accuracy) * 10) / 10}%
                </div>
                <div className="text-[11px] font-mono-nums text-slate-400 dark:text-slate-500 mt-0.5">
                  Accuracy {finalResult.accuracy}%
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Backspace Used</div>
                <div className="text-3xl font-semibold font-mono-nums text-slate-900 dark:text-slate-100 mt-1">
                  {finalResult.backspaceUsed}
                </div>
                <div className="text-[11px] font-mono-nums text-slate-400 dark:text-slate-500 mt-0.5">
                  {finalResult.backspaceMode === 'strict'
                    ? 'Strict mode (disabled)'
                    : `−${finalResult.backspacePenaltyWpm ?? 0} WPM penalty`}
                </div>
              </div>
            </div>

            {/* Raw vs Net WPM & Bangla Unicode Cluster Breakdown */}
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-lg bg-slate-50 dark:bg-[#221C13] border border-slate-200/70 dark:border-slate-800 text-xs font-mono-nums text-slate-600 dark:text-slate-300">
              <span>
                Raw <strong className="text-slate-900 dark:text-slate-100">{finalResult.grossWpm}</strong>
                {' − '}
                {finalResult.errorPenaltyWpm ?? 0} err
                {' − '}
                {finalResult.backspacePenaltyWpm ?? 0} ⌫
                {' = '}
                <strong className="text-[#0F766E] dark:text-[#2DD4BF]">{finalResult.netWpm} Net WPM</strong>
              </span>
              {typeof finalResult.typedClusters === 'number' && (
                <span>
                  {finalResult.language === 'bn' ? 'Bangla clusters' : 'Characters'}:{' '}
                  <strong className="text-slate-900 dark:text-slate-100">
                    {finalResult.typedClusters}
                  </strong>
                  {typeof finalResult.clusterAccuracyPct === 'number' && (
                    <span className="text-slate-500 dark:text-slate-400">
                      {' '}({finalResult.clusterAccuracyPct}% cluster acc)
                    </span>
                  )}
                </span>
              )}
            </div>

            {/* Grade Readiness Snapshot */}
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
              <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-3">
                Bangladesh Govt Job Benchmark Comparison (
                {finalResult.language === 'bn' ? 'Bangla' : 'English'} · {activeRule.maxErrorPct}% max error rule)
              </h3>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                {GRADE_BENCHMARKS.map((g) => {
                  const req = finalResult.language === 'bn' ? g.bnWpm : g.enWpm;
                  const withinLimit =
                    typeof finalResult.totalWords === 'number' &&
                    typeof finalResult.errorWords === 'number'
                      ? calculateGovtWordRule({
                          totalWords: finalResult.totalWords,
                          errorWords: finalResult.errorWords,
                          maxErrorPct: activeRule.maxErrorPct,
                        }).withinErrorLimit
                      : finalResult.accuracy >= 100 - activeRule.maxErrorPct;
                  const met = finalResult.netWpm >= req && withinLimit;
                  return (
                    <div
                      key={g.grade}
                      className="rounded-lg border border-slate-200/80 dark:border-slate-800 p-3 flex flex-col gap-1"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-900 dark:text-slate-100">
                          {g.grade}
                        </span>
                        <span
                          className={
                            met
                              ? 'text-emerald-700 dark:text-emerald-400 font-medium'
                              : 'text-slate-500 dark:text-slate-400'
                          }
                        >
                          {met ? 'PASS' : 'FAIL'}
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {g.posts}
                      </span>
                      <span className="text-xs font-mono-nums text-slate-700 dark:text-slate-300 mt-0.5">
                        Req: {req} WPM · ≤{activeRule.maxErrorPct}% err
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Inline Word-by-Word Diff Review */}
            {finalDiff && (
              <WordDiffReview
                diff={finalDiff}
                language={finalResult.language}
                title={
                  mockExam?.stage === 'en' && mockExam.bnCompleted
                    ? 'English Paper — Word-by-Word Diff Review'
                    : 'Word-by-Word Diff Review'
                }
              />
            )}

            {/* Combined Mock Exam Summary when finishing Stage 2 (English) */}
            {mockExam?.stage === 'en' && mockExam.bnCompleted && (
              <section
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#231E15] p-5 flex flex-col gap-4"
                data-testid="mock-combined-verdict"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      Combined {mockExam.grade} Mock Exam Verdict
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Candidates must pass both Bangla (Bijoy) and English typing rounds.
                    </p>
                  </div>
                  <span
                    className={`text-sm font-semibold ${
                      mockExam.bnCompleted.result.passed && finalResult.passed
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {mockExam.bnCompleted.result.passed && finalResult.passed
                      ? 'QUALIFIED — Both Passed'
                      : 'NOT QUALIFIED'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono-nums">
                  {[
                    { label: 'Paper 1 · Bangla (Bijoy)', res: mockExam.bnCompleted.result },
                    { label: 'Paper 2 · English (QWERTY)', res: finalResult },
                  ].map((p) => (
                    <div
                      key={p.label}
                      className="rounded-lg border border-slate-200/80 dark:border-slate-800 p-3.5 flex flex-col gap-1"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-sans font-semibold text-slate-800 dark:text-slate-200">
                          {p.label}
                        </span>
                        <span
                          className={
                            p.res.passed
                              ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                              : 'text-rose-600 dark:text-rose-400 font-semibold'
                          }
                        >
                          {p.res.passed ? 'PASS' : 'FAIL'}
                        </span>
                      </div>
                      <span className="text-slate-600 dark:text-slate-300">
                        Net {p.res.netWpm} WPM (Raw {p.res.grossWpm}) · Target {p.res.targetWpm}
                      </span>
                      <span className="text-slate-500 dark:text-slate-400">
                        Errors {p.res.errorWords ?? p.res.errors}/{p.res.maxAllowedErrors ?? 0} · ⌫{' '}
                        {p.res.backspaceUsed}
                      </span>
                    </div>
                  ))}
                </div>

                <WordDiffReview
                  diff={mockExam.bnCompleted.diff}
                  language="bn"
                  title="Bangla Paper — Word-by-Word Diff Review"
                  compact={true}
                />
              </section>
            )}
          </div>
        )
      )}
    </div>
  );
}
