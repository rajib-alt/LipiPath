import { useEffect, useMemo, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { CustomTestDialog } from './components/CustomTestDialog';
import { DashboardView } from './components/DashboardView';
import { DesktopGate } from './components/DesktopGate';
import { ExamBankView } from './components/ExamBankView';
import { GuideView } from './components/GuideView';
import { LessonsView } from './components/LessonsView';
import {
  TypingStage,
  type ActiveSessionConfig,
  type MockExamStageContext,
  type SessionCompletionPayload,
} from './components/TypingStage';
import { EXAM_PASSAGES } from './data/examPassages';
import { LESSONS } from './data/lessons';
import type {
  ExamPassage,
  ExamRulePreset,
  GradeLevel,
  Language,
  LessonItem,
  SavedState,
  SoundProfile,
  TestResult,
  ThemeMode,
  TypingViewMode,
  ViewTab,
} from './types';
import type { WordDiffResult } from './utils/examCalculator';
import { playKeyFeedback } from './utils/sound';
import { loadSavedState, loadTheme, persistSavedState, saveTheme } from './utils/storage';
import {
  computeStreakAndDailyGoal,
  generateWeakKeyDrill,
  mergeKeyStats,
  mergeMissedWords,
} from './utils/weakKeys';

function defaultSessionForLanguage(language: Language): ActiveSessionConfig {
  const starterExam =
    EXAM_PASSAGES.find((e) => e.language === language && e.grade === 'Grade 16') ??
    EXAM_PASSAGES[0];
  return {
    sourceType: 'exam',
    sourceId: starterExam.id,
    title: starterExam.postTitle,
    subtitle: `${starterExam.organization} (${starterExam.year})`,
    language: starterExam.language,
    grade: starterExam.grade,
    text: starterExam.text,
    durationSec: starterExam.durationSec,
    targetWpm: starterExam.requiredWpm,
    targetAccuracy: starterExam.requiredAccuracy,
    backspaceMode: starterExam.backspaceDefault,
  };
}

const NAV_ITEMS: Array<{ id: ViewTab; label: string }> = [
  { id: 'practice', label: 'Practice' },
  { id: 'lessons', label: 'Lessons' },
  { id: 'exams', label: 'Exam Bank' },
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'guide', label: 'Guide' },
];

export default function App() {
  const [savedState, setSavedState] = useState<SavedState>(() => loadSavedState());
  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());
  const [activeTab, setActiveTab] = useState<ViewTab>('practice');
  const [viewMode, setViewMode] = useState<TypingViewMode>('guided');
  const [session, setSession] = useState<ActiveSessionConfig>(() =>
    defaultSessionForLanguage(loadSavedState().preferredLanguage)
  );
  const [customOpen, setCustomOpen] = useState(false);
  const [mockExamState, setMockExamState] = useState<{
    grade: GradeLevel;
    stage: 'bn' | 'en';
    bnExam: ExamPassage;
    enExam: ExamPassage;
    bnCompleted?: { result: TestResult; diff: WordDiffResult };
  } | null>(null);

  const streakSummary = useMemo(
    () => computeStreakAndDailyGoal(savedState.results, savedState.dailyGoalMinutes),
    [savedState.results, savedState.dailyGoalMinutes]
  );

  // Sync Tailwind dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveTheme(theme);
  }, [theme]);

  // Persist local progress whenever savedState changes
  useEffect(() => {
    persistSavedState(savedState);
  }, [savedState]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const handleToggleSound = () => {
    setSavedState((prev) => {
      const nextEnabled = !prev.soundEnabled;
      if (nextEnabled) {
        playKeyFeedback(false, prev.soundProfile, 'KeyF');
      }
      return { ...prev, soundEnabled: nextEnabled };
    });
  };

  const handleChangeSoundProfile = (soundProfile: SoundProfile) => {
    setSavedState((prev) => ({ ...prev, soundProfile }));
    playKeyFeedback(false, soundProfile, 'KeyF');
  };

  const handleToggleGuide = () => {
    setSavedState((prev) => ({ ...prev, showKeyboardGuide: !prev.showKeyboardGuide }));
  };

  const handleSwitchLanguage = (lang: Language) => {
    setMockExamState(null);
    setSavedState((prev) => ({ ...prev, preferredLanguage: lang }));
    setSession(defaultSessionForLanguage(lang));
  };

  const handleChangeDuration = (durationSec: number) => {
    setSession((prev) => ({ ...prev, durationSec }));
  };

  const handleChangeRulePreset = (examRulePreset: ExamRulePreset) => {
    setSavedState((prev) => ({ ...prev, examRulePreset }));
  };

  const handleChangeDailyGoal = (minutes: number) => {
    setSavedState((prev) => ({
      ...prev,
      dailyGoalMinutes: Math.max(5, Math.min(180, minutes)),
    }));
  };

  const handleStartLesson = (lesson: LessonItem) => {
    const isDrill = lesson.id.startsWith('drill-');
    setMockExamState(null);
    setSavedState((prev) => ({ ...prev, preferredLanguage: lesson.language }));
    setViewMode('guided');
    setSession({
      sourceType: isDrill ? 'drill' : 'lesson',
      sourceId: lesson.id,
      title: isDrill
        ? lesson.title
        : `Lesson ${String(lesson.order).padStart(2, '0')} · ${lesson.title}`,
      subtitle: lesson.stageTitle,
      language: lesson.language,
      text: lesson.text,
      durationSec: isDrill ? lesson.durationSec : 0,
      targetWpm: isDrill ? lesson.targetWpm : 0,
      targetAccuracy: lesson.targetAccuracy,
      backspaceMode: 'allowed',
      untimed: !isDrill,
    });
    setActiveTab('practice');
  };

  const handleStartExam = (exam: ExamPassage) => {
    setMockExamState(null);
    setSavedState((prev) => ({ ...prev, preferredLanguage: exam.language }));
    setSession({
      sourceType: 'exam',
      sourceId: exam.id,
      title: exam.postTitle,
      subtitle: `${exam.organization} (${exam.year})`,
      language: exam.language,
      grade: exam.grade,
      text: exam.text,
      durationSec: exam.durationSec,
      targetWpm: exam.requiredWpm,
      targetAccuracy: exam.requiredAccuracy,
      backspaceMode: exam.backspaceDefault,
    });
    setActiveTab('practice');
  };

  const handleStartMockExam = (grade: GradeLevel) => {
    const bnExam =
      EXAM_PASSAGES.find((e) => e.language === 'bn' && e.grade === grade) ??
      EXAM_PASSAGES.find((e) => e.language === 'bn')!;
    const enExam =
      EXAM_PASSAGES.find((e) => e.language === 'en' && e.grade === grade) ??
      EXAM_PASSAGES.find((e) => e.language === 'en')!;
    setMockExamState({ grade, stage: 'bn', bnExam, enExam });
    setSavedState((prev) => ({ ...prev, preferredLanguage: 'bn' }));
    setSession({
      sourceType: 'exam',
      sourceId: `mock-${grade}-bn-${bnExam.id}`,
      title: `${grade} Mock Exam · Bangla (Bijoy)`,
      subtitle: `${bnExam.postTitle} · ${bnExam.organization}`,
      language: 'bn',
      grade,
      text: bnExam.text,
      durationSec: bnExam.durationSec,
      targetWpm: bnExam.requiredWpm,
      targetAccuracy: bnExam.requiredAccuracy,
      backspaceMode: bnExam.backspaceDefault,
    });
    setActiveTab('practice');
  };

  const handleContinueMockToEnglish = (bnResult: TestResult, bnDiff: WordDiffResult) => {
    if (!mockExamState) return;
    const { grade, enExam } = mockExamState;
    setMockExamState({
      ...mockExamState,
      stage: 'en',
      bnCompleted: { result: bnResult, diff: bnDiff },
    });
    setSavedState((prev) => ({ ...prev, preferredLanguage: 'en' }));
    setSession({
      sourceType: 'exam',
      sourceId: `mock-${grade}-en-${enExam.id}`,
      title: `${grade} Mock Exam · English`,
      subtitle: `${enExam.postTitle} · ${enExam.organization}`,
      language: 'en',
      grade,
      text: enExam.text,
      durationSec: enExam.durationSec,
      targetWpm: enExam.requiredWpm,
      targetAccuracy: enExam.requiredAccuracy,
      backspaceMode: enExam.backspaceDefault,
    });
  };

  const handleExitMock = () => {
    setMockExamState(null);
    setSession(defaultSessionForLanguage(savedState.preferredLanguage));
  };

  const handleStartCustom = (cfg: {
    title: string;
    language: Language;
    text: string;
    durationSec: number;
    targetWpm: number;
  }) => {
    setMockExamState(null);
    setSavedState((prev) => ({ ...prev, preferredLanguage: cfg.language }));
    setSession({
      sourceType: 'custom',
      sourceId: `custom-${Date.now()}`,
      title: cfg.title,
      subtitle: 'Custom passage',
      language: cfg.language,
      text: cfg.text,
      durationSec: cfg.durationSec,
      targetWpm: cfg.targetWpm,
      targetAccuracy: 95,
      backspaceMode: 'allowed',
    });
    setCustomOpen(false);
    setActiveTab('practice');
  };

  const handleStartWeakKeyDrill = (lang: Language) => {
    const drill = generateWeakKeyDrill(
      lang,
      savedState.keyStats,
      savedState.missedWords[lang]
    );
    setMockExamState(null);
    setSavedState((prev) => ({ ...prev, preferredLanguage: lang }));
    setViewMode('guided');
    setSession({
      sourceType: 'drill',
      sourceId: `drill-${lang}-${Date.now()}`,
      title: drill.title,
      subtitle: drill.subtitle,
      language: lang,
      text: drill.text,
      durationSec: 180,
      targetWpm: lang === 'bn' ? 18 : 24,
      targetAccuracy: 92,
      backspaceMode: 'allowed',
    });
    setActiveTab('practice');
  };

  const handleQuickTest = () => {
    const lang = savedState.preferredLanguage;
    const pool = EXAM_PASSAGES.filter((e) => e.language === lang);
    const currentIdx = pool.findIndex((e) => e.id === session.sourceId);
    const nextExam = pool[(currentIdx + 1) % pool.length] ?? pool[0];
    handleStartExam({ ...nextExam, durationSec: 180 });
  };

  const handleCompleteTest = ({
    result,
    keyStatsDelta,
    missedWords,
  }: SessionCompletionPayload) => {
    setSavedState((prev) => ({
      ...prev,
      results: [result, ...prev.results].slice(0, 250),
      keyStats: mergeKeyStats(prev.keyStats, keyStatsDelta),
      missedWords: {
        ...prev.missedWords,
        [result.language]: mergeMissedWords(
          prev.missedWords[result.language],
          missedWords
        ),
      },
    }));
  };

  const handleClearHistory = () => {
    setSavedState((prev) => ({
      ...prev,
      results: [],
      keyStats: {},
      missedWords: { bn: {}, en: {} },
    }));
  };

  const handleNextAfterComplete = () => {
    if (session.sourceType === 'lesson') {
      const langLessons = LESSONS.filter((l) => l.language === session.language);
      const idx = langLessons.findIndex((l) => l.id === session.sourceId);
      const next = langLessons[idx + 1];
      if (next) {
        handleStartLesson(next);
        return;
      }
    }
    if (session.sourceType === 'drill') {
      handleStartWeakKeyDrill(session.language);
      return;
    }
    const pool = EXAM_PASSAGES.filter((e) => e.language === session.language);
    const idx = pool.findIndex((e) => e.id === session.sourceId);
    const nextExam = pool[(idx + 1) % pool.length] ?? pool[0];
    handleStartExam(nextExam);
  };

  const mockExamContext: MockExamStageContext | null = mockExamState
    ? {
        grade: mockExamState.grade,
        stage: mockExamState.stage,
        bnCompleted: mockExamState.bnCompleted,
        onContinueToEnglish: handleContinueMockToEnglish,
        onExitMock: handleExitMock,
      }
    : null;

  const nextItemLabel =
    session.sourceType === 'lesson'
      ? 'Next Lesson'
      : session.sourceType === 'drill'
        ? 'New Weak-Key Drill'
        : 'Next Exam Passage';

  return (
    <>
      {/* Narrow Viewport: Desktop-Only Gate */}
      <div className="lg:hidden">
        <DesktopGate />
      </div>

      {/* Desktop Application Shell (>= 1024px) */}
      <div className="hidden lg:flex min-h-screen flex-col text-slate-900 dark:text-slate-100 transition-colors duration-200">
        {/* Strict 3-Zone Top Bar Contract */}
        <header className="w-full border-b border-slate-200 dark:border-slate-800 bg-[#F3EAD0]/92 dark:bg-[#292318]/92 sticky top-0 z-30 backdrop-blur-sm">
          <div className="max-w-[1200px] mx-auto px-6 h-14 flex items-center justify-between gap-8">
            <button
              type="button"
              onClick={() => setActiveTab('practice')}
              className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
            >
              LipiPath
            </button>

            <nav className="flex items-center gap-7" aria-label="Primary navigation">
              {NAV_ITEMS.map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'text-slate-950 dark:text-white'
                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    {item.label}
                    {isActive && (
                      <span
                        className="absolute left-0 right-0 -bottom-[15px] h-[2px] bg-[#0F766E] dark:bg-[#2DD4BF]"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="flex items-center shrink-0">
              <button
                type="button"
                onClick={handleQuickTest}
                className="px-4 py-1.5 text-xs font-medium rounded-lg bg-[#0F766E] hover:bg-[#115E59] dark:bg-[#14B8A6] dark:hover:bg-[#2DD4BF] text-white dark:text-[#1A150B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Quick Test
              </button>
            </div>
          </div>
        </header>

        {/* Main Workspace Container */}
        <main className="flex-1 w-full max-w-[1200px] mx-auto px-6 py-4 flex flex-col gap-3.5">
          {/* Subtle utility row: daily goal/streak summary + Dark Mode switch */}
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="tabular-nums">
              {activeTab === 'practice'
                ? 'Bangladesh Govt Job Typing Prep · Grade 15 & Above'
                : activeTab === 'lessons'
                  ? 'Practice Lessons'
                  : activeTab === 'exams'
                    ? 'Previous Year Patterns & Benchmarks'
                    : activeTab === 'dashboard'
                      ? 'Local Progress Tracking'
                      : 'Visual Hand Placement & Bijoy Keymap'}
            </span>

            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => setActiveTab('dashboard')}
                className="text-xs font-mono-nums text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
                title="View daily goal and streak tracker"
              >
                Today {streakSummary.todayMinutes}/{streakSummary.dailyGoalMinutes}m ·{' '}
                {streakSummary.currentStreak}d streak
              </button>

              <button
                type="button"
                onClick={toggleTheme}
                aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-white dark:hover:bg-[#423927] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {theme === 'dark' ? (
                  <>
                    <Sun className="w-3.5 h-3.5" />
                    <span>Light Mode</span>
                  </>
                ) : (
                  <>
                    <Moon className="w-3.5 h-3.5" />
                    <span>Dark Mode</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {activeTab === 'practice' && (
            <TypingStage
              session={session}
              viewMode={viewMode}
              rulePreset={savedState.examRulePreset}
              soundEnabled={savedState.soundEnabled}
              soundProfile={savedState.soundProfile}
              showKeyboardGuide={savedState.showKeyboardGuide}
              mockExam={mockExamContext}
              onChangeViewMode={setViewMode}
              onChangeRulePreset={handleChangeRulePreset}
              onToggleSound={handleToggleSound}
              onChangeSoundProfile={handleChangeSoundProfile}
              onToggleGuide={handleToggleGuide}
              onSwitchLanguage={handleSwitchLanguage}
              onChangeDuration={handleChangeDuration}
              onOpenCustom={() => setCustomOpen(true)}
              onComplete={handleCompleteTest}
              onStartWeakKeyDrill={handleStartWeakKeyDrill}
              onNextItem={handleNextAfterComplete}
              nextItemLabel={nextItemLabel}
            />
          )}

          {activeTab === 'lessons' && (
            <LessonsView
              defaultLanguage={savedState.preferredLanguage}
              results={savedState.results}
              onStartLesson={handleStartLesson}
            />
          )}

          {activeTab === 'exams' && (
            <ExamBankView
              onStartExam={handleStartExam}
              onStartMockExam={handleStartMockExam}
            />
          )}

          {activeTab === 'dashboard' && (
            <DashboardView
              savedState={savedState}
              onImportState={(next) => setSavedState(next)}
              onChangeDailyGoal={handleChangeDailyGoal}
              onStartWeakKeyDrill={handleStartWeakKeyDrill}
              onClearHistory={handleClearHistory}
              onGoPractice={() => setActiveTab('practice')}
            />
          )}

          {activeTab === 'guide' && <GuideView />}
        </main>

        <footer className="w-full border-t border-slate-200/70 dark:border-slate-800/70 mt-10">
          <div className="max-w-[1200px] mx-auto px-6 py-4 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>LipiPath · Personal typing workspace saved locally in your browser</span>
            <span>Zero setup · Built-in Bijoy Bangla engine</span>
          </div>
        </footer>
      </div>

      {customOpen && (
        <CustomTestDialog
          defaultLanguage={session.language}
          defaultDurationSec={session.durationSec}
          onStart={handleStartCustom}
          onClose={() => setCustomOpen(false)}
        />
      )}
    </>
  );
}
