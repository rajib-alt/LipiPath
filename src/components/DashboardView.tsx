import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import { CheckCircle2, Download, Flame, Target, Trash2, Upload } from 'lucide-react';
import type { Language, SavedState, TestResult } from '../types';
import { GRADE_BENCHMARKS } from '../utils/metrics';
import {
  exportProgressJson,
  parseImportedProgress,
  summarizeLanguageStats,
} from '../utils/storage';
import { computeStreakAndDailyGoal, getTopWeakKeys } from '../utils/weakKeys';
import { VisualKeyboard } from './VisualKeyboard';

interface DashboardViewProps {
  savedState: SavedState;
  onImportState: (next: SavedState) => void;
  onChangeDailyGoal: (minutes: number) => void;
  onStartWeakKeyDrill: (lang: Language) => void;
  onClearHistory: () => void;
  onGoPractice: () => void;
}

export function DashboardView({
  savedState,
  onImportState,
  onChangeDailyGoal,
  onStartWeakKeyDrill,
  onClearHistory,
  onGoPractice,
}: DashboardViewProps) {
  const [chartLang, setChartLang] = useState<Language>(savedState.preferredLanguage);
  const [heatmapLang, setHeatmapLang] = useState<Language>(savedState.preferredLanguage);
  const [historyFilter, setHistoryFilter] = useState<'all' | Language>('all');
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const bnStats = useMemo(() => summarizeLanguageStats(savedState.results, 'bn'), [savedState.results]);
  const enStats = useMemo(() => summarizeLanguageStats(savedState.results, 'en'), [savedState.results]);

  const streak = useMemo(
    () => computeStreakAndDailyGoal(savedState.results, savedState.dailyGoalMinutes),
    [savedState.results, savedState.dailyGoalMinutes]
  );

  const weakKeys = useMemo(() => getTopWeakKeys(savedState.keyStats, 6), [savedState.keyStats]);
  const hasKeyStats = Object.keys(savedState.keyStats).length > 0;

  const totalSessions = savedState.results.length;
  const overallAccuracy = useMemo(() => {
    if (totalSessions === 0) return 0;
    const sum = savedState.results.reduce((acc, r) => acc + r.accuracy, 0);
    return Math.round((sum / totalSessions) * 10) / 10;
  }, [savedState.results, totalSessions]);

  const chartPoints = useMemo(() => {
    return savedState.results
      .filter((r) => r.language === chartLang)
      .slice(0, 16)
      .reverse();
  }, [savedState.results, chartLang]);

  const filteredHistory = useMemo(() => {
    if (historyFilter === 'all') return savedState.results;
    return savedState.results.filter((r) => r.language === historyFilter);
  }, [savedState.results, historyFilter]);

  const handleExport = () => {
    const json = exportProgressJson(savedState);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lipipath-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setNotice({ type: 'ok', text: 'Progress backup downloaded as JSON.' });
  };

  const handleImportFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = parseImportedProgress(String(reader.result || ''));
      if (!parsed) {
        setNotice({
          type: 'err',
          text: 'Invalid backup file. Please choose a valid LipiPath JSON export.',
        });
      } else {
        onImportState(parsed);
        setNotice({ type: 'ok', text: `Imported ${parsed.results.length} saved session(s).` });
      }
      e.target.value = '';
    };
    reader.readAsText(file);
  };

  // Pure SVG Trend Chart dimensions
  const chartW = 720;
  const chartH = 210;
  const padL = 40;
  const padR = 20;
  const padT = 20;
  const padB = 28;
  const innerW = chartW - padL - padR;
  const innerH = chartH - padT - padB;
  const maxWpm = Math.max(35, ...chartPoints.map((p) => p.netWpm + 5));

  const getX = (idx: number) => {
    if (chartPoints.length <= 1) return padL + innerW / 2;
    return padL + (idx / (chartPoints.length - 1)) * innerW;
  };
  const getY = (wpm: number) => padT + innerH - (wpm / maxWpm) * innerH;

  const polyline = chartPoints.map((p, i) => `${getX(i)},${getY(p.netWpm)}`).join(' ');
  const activeStats = chartLang === 'bn' ? bnStats : enStats;
  const g16Target = 20;
  const g13Target = chartLang === 'bn' ? 25 : 30;

  return (
    <div className="flex flex-col gap-8">
      {/* Header + Local Backup Actions */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-slate-200/80 dark:border-slate-800">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Progress Dashboard
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Saved locally in your browser with zero setup required. Track streaks, weak keys, and exam readiness.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={handleImportFile}
            className="hidden"
            aria-label="Import progress JSON file"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-[#152026] transition-colors cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            Import
          </button>
          <button
            type="button"
            onClick={handleExport}
            disabled={totalSessions === 0 && !hasKeyStats}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-[#152026] disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export
          </button>
          {(totalSessions > 0 || hasKeyStats) && !confirmReset && (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear
            </button>
          )}
          {confirmReset && (
            <div className="inline-flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  onClearHistory();
                  setConfirmReset(false);
                  setNotice({ type: 'ok', text: 'Local progress and weak-key stats cleared.' });
                }}
                className="px-3 py-1.5 text-xs font-medium rounded-lg bg-rose-600 text-white hover:bg-rose-700 transition-colors cursor-pointer"
              >
                Confirm Clear
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      {notice && (
        <div
          className={`text-xs px-4 py-2.5 rounded-lg border ${
            notice.type === 'ok'
              ? 'border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300'
              : 'border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/30 text-rose-800 dark:text-rose-300'
          }`}
          role="status"
        >
          {notice.text}
        </div>
      )}

      {/* Daily Goal & Streak Tracker */}
      <section className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#11191E] p-5 flex flex-col gap-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex flex-wrap items-center gap-8">
            <div className="flex flex-col">
              <span className="text-xs text-slate-500 dark:text-slate-400">Today&apos;s Goal</span>
              <div className="flex items-baseline gap-1.5 mt-1">
                <span className="text-2xl font-semibold font-mono-nums text-slate-900 dark:text-slate-100">
                  {streak.todayMinutes}
                </span>
                <span className="text-xs font-mono-nums text-slate-500 dark:text-slate-400">
                  / {streak.dailyGoalMinutes} min
                </span>
                {streak.goalMetToday && (
                  <span className="ml-1 inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Done
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-col">
              <span className="text-xs text-slate-500 dark:text-slate-400">Current Streak</span>
              <div className="flex items-center gap-1.5 mt-1">
                <Flame
                  className={`w-4 h-4 ${
                    streak.currentStreak > 0
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-slate-400 dark:text-slate-600'
                  }`}
                />
                <span className="text-2xl font-semibold font-mono-nums text-slate-900 dark:text-slate-100">
                  {streak.currentStreak}
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  day{streak.currentStreak === 1 ? '' : 's'}
                </span>
              </div>
            </div>

            <div className="flex flex-col">
              <span className="text-xs text-slate-500 dark:text-slate-400">Best Streak</span>
              <div className="flex items-baseline gap-1 mt-1">
                <span className="text-2xl font-semibold font-mono-nums text-slate-900 dark:text-slate-100">
                  {streak.bestStreak}
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  day{streak.bestStreak === 1 ? '' : 's'}
                </span>
              </div>
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
            Daily target
            <select
              value={savedState.dailyGoalMinutes}
              onChange={(e) => onChangeDailyGoal(Number(e.target.value))}
              aria-label="Daily practice goal in minutes"
              className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D1418] text-xs font-mono-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
            >
              <option value={10}>10 min/day</option>
              <option value={15}>15 min/day</option>
              <option value={20}>20 min/day</option>
              <option value={30}>30 min/day</option>
              <option value={45}>45 min/day</option>
            </select>
          </label>
        </div>

        {/* Today Progress Bar */}
        <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              streak.goalMetToday
                ? 'bg-emerald-600 dark:bg-emerald-400'
                : 'bg-[#0F766E] dark:bg-[#2DD4BF]'
            }`}
            style={{ width: `${streak.todayGoalPct}%` }}
          />
        </div>

        {/* 14-Day Consistency Strip */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
            <span>Last 14 days activity</span>
            <span>Hover any day for minutes</span>
          </div>
          <div className="grid grid-cols-14 gap-1.5">
            {streak.last14Days.map((day) => {
              let fill = 'bg-slate-100 dark:bg-slate-800/80 border-slate-200/70 dark:border-slate-700/50';
              if (day.metGoal) {
                fill = 'bg-emerald-600 dark:bg-emerald-500 border-emerald-600 dark:border-emerald-500';
              } else if (day.sessions > 0) {
                fill = 'bg-[#0F766E]/45 dark:bg-[#2DD4BF]/45 border-[#0F766E]/40 dark:border-[#2DD4BF]/40';
              }
              return (
                <div
                  key={day.dateKey}
                  title={`${day.label}: ${day.minutes} min (${day.sessions} session${day.sessions === 1 ? '' : 's'})`}
                  className="flex flex-col items-center gap-1"
                >
                  <div className={`w-full h-5 rounded-sm border transition-colors ${fill}`} />
                  <span className="text-[9px] font-mono text-slate-400 dark:text-slate-500 truncate">
                    {day.dateKey.slice(8)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4-Column Summary KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#11191E] p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">Completed Sessions</div>
          <div className="text-3xl font-semibold font-mono-nums text-slate-900 dark:text-slate-100 mt-1.5">
            {totalSessions}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 font-mono-nums">
            {bnStats.count} Bangla · {enStats.count} English
          </div>
        </div>

        <div className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#11191E] p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">Best Bangla Speed</div>
          <div className="text-3xl font-semibold font-mono-nums text-slate-900 dark:text-slate-100 mt-1.5">
            {bnStats.bestWpm}
            <span className="text-sm font-normal text-slate-500 dark:text-slate-400 ml-1">WPM</span>
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 font-mono-nums">
            Avg {bnStats.avgWpm} WPM · Goal 20–25
          </div>
        </div>

        <div className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#11191E] p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">Best English Speed</div>
          <div className="text-3xl font-semibold font-mono-nums text-slate-900 dark:text-slate-100 mt-1.5">
            {enStats.bestWpm}
            <span className="text-sm font-normal text-slate-500 dark:text-slate-400 ml-1">WPM</span>
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 font-mono-nums">
            Avg {enStats.avgWpm} WPM · Goal 20–30
          </div>
        </div>

        <div className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#11191E] p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">Average Accuracy</div>
          <div className="text-3xl font-semibold font-mono-nums text-slate-900 dark:text-slate-100 mt-1.5">
            {totalSessions > 0 ? `${overallAccuracy}%` : '—'}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            Exam limit: ≤5% error (95%+)
          </div>
        </div>
      </div>

      {/* Per-Key Error Heatmap & Weak-Key Mistake Drill Section */}
      <section className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#11191E] p-5 flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Per-Key Error Heatmap &amp; Weak Spots
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Hover any key for exact miss rate. Auto-generated drills prioritize your highest-error keys and missed words.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center p-1 rounded-lg bg-slate-100 dark:bg-[#141D22]">
              <button
                type="button"
                onClick={() => setHeatmapLang('bn')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  heatmapLang === 'bn'
                    ? 'bg-white dark:bg-[#1F2C33] text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                Bangla Keys
              </button>
              <button
                type="button"
                onClick={() => setHeatmapLang('en')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  heatmapLang === 'en'
                    ? 'bg-white dark:bg-[#1F2C33] text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                English Keys
              </button>
            </div>

            <button
              type="button"
              onClick={() => onStartWeakKeyDrill(heatmapLang)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-lg bg-[#0F766E] hover:bg-[#115E59] dark:bg-[#14B8A6] dark:hover:bg-[#2DD4BF] text-white dark:text-[#081312] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Target className="w-3.5 h-3.5" />
              Practice Weak Keys
            </button>
          </div>
        </div>

        <VisualKeyboard
          language={heatmapLang}
          heatmapStats={savedState.keyStats}
          showHands={false}
          compact={true}
        />

        {weakKeys.length > 0 ? (
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-4 text-xs">
            <span className="text-slate-500 dark:text-slate-400">Highest error keys:</span>
            {weakKeys.map((wk) => (
              <span
                key={wk.code}
                className="inline-flex items-center gap-1.5 text-slate-800 dark:text-slate-200 font-mono-nums"
              >
                <span className="font-semibold">{wk.label}</span>
                {heatmapLang === 'bn' && wk.bnGlyph && (
                  <span className="font-bangla text-sm text-slate-600 dark:text-slate-300">
                    ({wk.bnGlyph})
                  </span>
                )}
                <span className="text-rose-600 dark:text-rose-400">{wk.errorRate}%</span>
              </span>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-500 dark:text-slate-400 text-center pt-1">
            Complete a Guided typing session to light up your personal error heatmap.
          </p>
        )}
      </section>

      {/* Empty State OR Charts & Readiness */}
      {totalSessions === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11191E] p-10 flex flex-col items-center text-center gap-3">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            No typing sessions recorded yet
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md">
            Complete a lesson, quick test, weak-key drill, or Grade 13–16 exam passage to unlock your WPM trend chart and history table.
          </p>
          <button
            type="button"
            onClick={onGoPractice}
            className="mt-2 px-4 py-2 text-xs font-medium rounded-lg bg-[#0F766E] hover:bg-[#115E59] dark:bg-[#14B8A6] dark:hover:bg-[#2DD4BF] text-white dark:text-[#081312] transition-colors cursor-pointer"
          >
            Start First Session
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* WPM Trend Chart */}
          <section className="lg:col-span-2 rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#11191E] p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Net WPM Trend
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Last {chartPoints.length} {chartLang === 'bn' ? 'Bangla (Bijoy)' : 'English'} session(s)
                </p>
              </div>
              <div className="flex items-center p-1 rounded-lg bg-slate-100 dark:bg-[#141D22]">
                <button
                  type="button"
                  onClick={() => setChartLang('bn')}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    chartLang === 'bn'
                      ? 'bg-white dark:bg-[#1F2C33] text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  Bangla
                </button>
                <button
                  type="button"
                  onClick={() => setChartLang('en')}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    chartLang === 'en'
                      ? 'bg-white dark:bg-[#1F2C33] text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  English
                </button>
              </div>
            </div>

            {chartPoints.length === 0 ? (
              <div className="h-[210px] flex items-center justify-center text-xs text-slate-500 dark:text-slate-400">
                Complete a {chartLang === 'bn' ? 'Bangla' : 'English'} test to plot your trend line.
              </div>
            ) : (
              <svg
                viewBox={`0 0 ${chartW} ${chartH}`}
                className="w-full h-auto"
                role="img"
                aria-label="Net WPM trend chart"
              >
                {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                  const y = padT + innerH * (1 - t);
                  const val = Math.round(maxWpm * t);
                  return (
                    <g key={t}>
                      <line
                        x1={padL}
                        x2={chartW - padR}
                        y1={y}
                        y2={y}
                        className="stroke-slate-200 dark:stroke-slate-800"
                        strokeWidth="1"
                      />
                      <text
                        x={padL - 8}
                        y={y + 4}
                        textAnchor="end"
                        className="fill-slate-400 dark:fill-slate-500 text-[10px] font-mono"
                      >
                        {val}
                      </text>
                    </g>
                  );
                })}

                <line
                  x1={padL}
                  x2={chartW - padR}
                  y1={getY(g16Target)}
                  y2={getY(g16Target)}
                  className="stroke-amber-500/60"
                  strokeDasharray="4 4"
                  strokeWidth="1"
                />
                <text
                  x={chartW - padR}
                  y={getY(g16Target) - 4}
                  textAnchor="end"
                  className="fill-amber-600 dark:fill-amber-400 text-[10px]"
                >
                  Grade 16 ({g16Target})
                </text>

                <line
                  x1={padL}
                  x2={chartW - padR}
                  y1={getY(g13Target)}
                  y2={getY(g13Target)}
                  className="stroke-emerald-500/50"
                  strokeDasharray="4 4"
                  strokeWidth="1"
                />
                <text
                  x={chartW - padR}
                  y={getY(g13Target) - 4}
                  textAnchor="end"
                  className="fill-emerald-600 dark:fill-emerald-400 text-[10px]"
                >
                  Grade 13 ({g13Target})
                </text>

                {chartPoints.length > 1 && (
                  <polyline
                    points={polyline}
                    fill="none"
                    className="stroke-[#0F766E] dark:stroke-[#2DD4BF]"
                    strokeWidth="2.25"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />
                )}

                {chartPoints.map((pt, i) => (
                  <g key={pt.id}>
                    <circle
                      cx={getX(i)}
                      cy={getY(pt.netWpm)}
                      r="4"
                      className="fill-[#0F766E] dark:fill-[#2DD4BF] stroke-white dark:stroke-[#11191E]"
                      strokeWidth="2"
                    >
                      <title>{`${pt.title}: ${pt.netWpm} WPM (${pt.accuracy}%)`}</title>
                    </circle>
                    <text
                      x={getX(i)}
                      y={chartH - 8}
                      textAnchor="middle"
                      className="fill-slate-400 dark:fill-slate-500 text-[10px] font-mono"
                    >
                      #{i + 1}
                    </text>
                  </g>
                ))}
              </svg>
            )}
          </section>

          {/* Exam Readiness Progress Bars */}
          <section className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#11191E] p-5 flex flex-col gap-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Grade Readiness ({chartLang === 'bn' ? 'Bangla' : 'English'})
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Based on your best net WPM ({activeStats.bestWpm})
              </p>
            </div>

            <div className="flex flex-col gap-4 mt-1">
              {GRADE_BENCHMARKS.map((g) => {
                const req = chartLang === 'bn' ? g.bnWpm : g.enWpm;
                const pct = Math.min(100, Math.round((activeStats.bestWpm / req) * 100));
                const met = activeStats.bestWpm >= req;
                return (
                  <div key={g.grade} className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-800 dark:text-slate-200">
                        {g.grade}
                      </span>
                      <span className="font-mono-nums text-slate-500 dark:text-slate-400 flex items-center gap-1">
                        {met && (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                        )}
                        {activeStats.bestWpm} / {req} WPM
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          met
                            ? 'bg-emerald-600 dark:bg-emerald-400'
                            : 'bg-[#0F766E] dark:bg-[#2DD4BF]'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* History Table */}
      {totalSessions > 0 && (
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Recent Test History
            </h2>
            <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-[#141D22]">
              {(['all', 'bn', 'en'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setHistoryFilter(f)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    historyFilter === f
                      ? 'bg-white dark:bg-[#1F2C33] text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {f === 'all' ? 'All' : f === 'bn' ? 'Bangla' : 'English'}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#11191E]">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Session</th>
                  <th className="py-3 px-4">Language</th>
                  <th className="py-3 px-4 text-right">Net WPM</th>
                  <th className="py-3 px-4 text-right">Accuracy</th>
                  <th className="py-3 px-4 text-right">Errors (Max)</th>
                  <th className="py-3 px-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {filteredHistory.slice(0, 25).map((r: TestResult) => (
                  <tr
                    key={r.id}
                    className="hover:bg-slate-50/70 dark:hover:bg-[#152026]/60 transition-colors"
                  >
                    <td className="py-2.5 px-4 text-xs font-mono-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      {new Date(r.timestamp).toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                      })}
                    </td>
                    <td className="py-2.5 px-4 font-medium text-slate-900 dark:text-slate-100 max-w-[260px] truncate">
                      {r.title}
                    </td>
                    <td className="py-2.5 px-4 text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">
                      {r.language === 'bn' ? 'Bangla' : 'English'}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono-nums font-medium text-slate-900 dark:text-slate-100">
                      {r.netWpm}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono-nums text-slate-700 dark:text-slate-300">
                      {r.accuracy}%
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono-nums text-slate-700 dark:text-slate-300">
                      {typeof r.errorWords === 'number' && typeof r.maxAllowedErrors === 'number'
                        ? `${r.errorWords}/${r.maxAllowedErrors}`
                        : r.errors}
                    </td>
                    <td className="py-2.5 px-4 text-right text-xs whitespace-nowrap">
                      <span
                        className={
                          r.passed
                            ? 'text-emerald-700 dark:text-emerald-400 font-medium'
                            : 'text-rose-600 dark:text-rose-400 font-medium'
                        }
                      >
                        {r.passed ? 'Pass' : 'Fail'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
