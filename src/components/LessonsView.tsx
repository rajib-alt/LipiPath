import { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { FOCUSED_BANGLA_DRILLS } from '../data/drills';
import { LESSONS } from '../data/lessons';
import type { Language, LessonItem, TestResult } from '../types';

type LessonTabFilter = Language | 'drills';

interface LessonsViewProps {
  defaultLanguage: Language;
  results: TestResult[];
  onStartLesson: (lesson: LessonItem) => void;
}

export function LessonsView({ defaultLanguage, results, onStartLesson }: LessonsViewProps) {
  const [tab, setTab] = useState<LessonTabFilter>(defaultLanguage);
  const bnCount = useMemo(() => LESSONS.filter((l) => l.language === 'bn').length, []);
  const enCount = useMemo(() => LESSONS.filter((l) => l.language === 'en').length, []);

  const grouped = useMemo(() => {
    if (tab === 'drills') {
      const map = new Map<string, { title: string; items: LessonItem[] }>();
      for (const drill of FOCUSED_BANGLA_DRILLS) {
        const existing = map.get(drill.category);
        if (existing) {
          existing.items.push(drill);
        } else {
          map.set(drill.category, { title: drill.categoryLabel, items: [drill] });
        }
      }
      return Array.from(map.entries());
    }
    const filtered = LESSONS.filter((l) => l.language === tab);
    const map = new Map<string, { title: string; items: LessonItem[] }>();
    for (const lesson of filtered) {
      const key = String(lesson.stage);
      const existing = map.get(key);
      if (existing) {
        existing.items.push(lesson);
      } else {
        map.set(key, { title: lesson.stageTitle, items: [lesson] });
      }
    }
    return Array.from(map.entries()).sort((a, b) => Number(a[0]) - Number(b[0]));
  }, [tab]);

  const bestByLesson = useMemo(() => {
    const map = new Map<string, { wpm: number; accuracy: number; passed: boolean }>();
    for (const r of results) {
      if ((r.sourceType !== 'lesson' && r.sourceType !== 'drill') || !r.sourceId) continue;
      const prev = map.get(r.sourceId);
      if (!prev || r.netWpm > prev.wpm) {
        map.set(r.sourceId, {
          wpm: r.netWpm,
          accuracy: r.accuracy,
          passed: prev?.passed || r.passed,
        });
      } else if (r.passed && !prev.passed) {
        map.set(r.sourceId, { ...prev, passed: true });
      }
    }
    return map;
  }, [results]);

  const activeItems = tab === 'drills' ? FOCUSED_BANGLA_DRILLS : LESSONS.filter((l) => l.language === tab);
  const completedCount = activeItems.filter((l) => bestByLesson.get(l.id)?.passed).length;

  return (
    <div className="flex flex-col gap-8">
      {/* Header Row */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-slate-200/80 dark:border-slate-800">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            {tab === 'drills' ? 'Focused Bangla Drills' : 'Practice Lessons'}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {tab === 'drills'
              ? 'Rapid targeted speed drills for Bijoy conjuncts, kar-signs, reph, and Bangla digits.'
              : 'Step-by-step beginner curriculum from home row finger placement to exam speed.'}
            <span className="ml-2 font-mono-nums text-slate-700 dark:text-slate-300">
              {completedCount} of {activeItems.length} passed
            </span>
          </p>
        </div>

        <div className="flex items-center p-1 rounded-lg bg-slate-200/70 dark:bg-[#211C13]" role="group" aria-label="Lesson language filter">
            <button
              type="button"
              onClick={() => setTab('bn')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'bn'
                  ? 'bg-white dark:bg-[#4C422E] text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Bangla · {bnCount}
            </button>
            <button
              type="button"
              onClick={() => setTab('en')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'en'
                  ? 'bg-white dark:bg-[#4C422E] text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              English · {enCount}
            </button>
            <button
              type="button"
              onClick={() => setTab('drills')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'drills'
                  ? 'bg-white dark:bg-[#4C422E] text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Focused Drills · {FOCUSED_BANGLA_DRILLS.length}
            </button>
          </div>
        </div>

        {/* Calm Beginner Guidance Strip (for untimed lessons) */}
        {tab !== 'drills' && (
          <div className="paper-texture rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#362E20] px-5 py-3.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            <strong className="text-slate-900 dark:text-slate-100">New to touch typing?</strong>{' '}
            All {tab === 'bn' ? 'Bangla' : 'English'} lessons are <strong className="text-slate-900 dark:text-slate-100">untimed</strong>. Start at Lesson 01, feel the bumps on <strong className="font-mono">F</strong> and <strong className="font-mono">J</strong> with your index fingers, and follow the highlighted finger guide below the keyboard. Accuracy comes first — speed follows naturally.
          </div>
        )}

      {/* Stage Lists */}
      <div className="flex flex-col gap-10">
        {grouped.map(([groupKey, group]) => (
          <section key={groupKey} className="flex flex-col gap-4">
            <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              {group.title}
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {group.items.map((lesson) => {
                const stat = bestByLesson.get(lesson.id);
                return (
                  <div
                    key={lesson.id}
                    className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#362E20] p-5 flex flex-col justify-between gap-4 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
                  >
                    <div className="flex flex-col gap-2">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex flex-col gap-0.5">
                          <span className="text-xs text-slate-500 dark:text-slate-400 font-mono-nums">
                            {tab === 'drills' ? `Drill ${String(lesson.order).padStart(2, '0')}` : `Lesson ${String(lesson.order).padStart(2, '0')}`}
                            {lesson.titleBn ? ` · ` : ''}
                            {lesson.titleBn && (
                              <span className="font-bangla text-slate-600 dark:text-slate-300 text-[13px]">
                                {lesson.titleBn}
                              </span>
                            )}
                          </span>
                          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                            {lesson.title}
                          </h3>
                        </div>

                        {stat?.passed && (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400 shrink-0">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Passed
                          </span>
                        )}
                      </div>

                      <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                        {lesson.description}
                      </p>
                      {tab === 'drills' && (
                        <p className="font-bangla text-[14px] text-slate-500 dark:text-slate-400 line-clamp-1 pt-0.5">
                          {lesson.text}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-4 pt-3 border-t border-slate-100 dark:border-slate-800/80">
                      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-mono-nums">
                        {tab === 'drills' ? (
                          <>
                            <span>Target {lesson.targetWpm} WPM</span>
                            <span aria-hidden="true">·</span>
                            <span>{lesson.targetAccuracy}%</span>
                            {stat && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-slate-800 dark:text-slate-200 font-medium">
                                  Best {stat.wpm} WPM
                                </span>
                              </>
                            )}
                          </>
                        ) : (
                          <>
                            <span>Untimed</span>
                            <span aria-hidden="true">·</span>
                            <span>Goal {lesson.targetAccuracy}% acc</span>
                            {stat && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-slate-800 dark:text-slate-200 font-medium">
                                  Best {stat.accuracy}%
                                </span>
                              </>
                            )}
                          </>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => onStartLesson(lesson)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-lg bg-[#0F766E] hover:bg-[#115E59] dark:bg-[#14B8A6] dark:hover:bg-[#2DD4BF] text-white dark:text-[#1A150B] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        Practice
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
