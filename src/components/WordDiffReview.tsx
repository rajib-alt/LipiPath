import { useState } from 'react';
import type { Language } from '../types';
import type { WordDiffResult } from '../utils/examCalculator';

interface WordDiffReviewProps {
  diff: WordDiffResult;
  language: Language;
  title?: string;
  compact?: boolean;
}

/**
 * Inline word-by-word diff comparing expected vs typed text.
 * Highlights wrong words (typed struck through next to expected),
 * omitted words (dashed muted), and extra words (italic rose).
 */
export function WordDiffReview({
  diff,
  language,
  title = 'Word-by-Word Diff Review',
  compact = false,
}: WordDiffReviewProps) {
  const [showOmitted, setShowOmitted] = useState(diff.summary.omitted <= 25);
  const visibleItems = showOmitted
    ? diff.items
    : diff.items.filter((item) => item.status !== 'omitted');

  if (diff.items.length === 0) return null;

  return (
    <section
      className={`rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-[#221C13] flex flex-col gap-3 ${
        compact ? 'p-4' : 'p-5'
      }`}
      data-testid="word-diff-review"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <h3 className="font-semibold text-slate-800 dark:text-slate-200">{title}</h3>
          <span className="font-mono-nums text-emerald-700 dark:text-emerald-400">
            {diff.summary.correct} correct
          </span>
          <span className="font-mono-nums text-rose-600 dark:text-rose-400">
            {diff.summary.wrong} wrong
          </span>
          {diff.summary.omitted > 0 && (
            <span className="font-mono-nums text-amber-700 dark:text-amber-400">
              {diff.summary.omitted} omitted
            </span>
          )}
          {diff.summary.extra > 0 && (
            <span className="font-mono-nums text-rose-600 dark:text-rose-400">
              {diff.summary.extra} extra
            </span>
          )}
        </div>

        {diff.summary.omitted > 0 && (
          <button
            type="button"
            onClick={() => setShowOmitted((prev) => !prev)}
            className="text-xs text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 underline underline-offset-2 cursor-pointer"
          >
            {showOmitted ? 'Hide omitted words' : `Show ${diff.summary.omitted} omitted`}
          </button>
        )}
      </div>

      <div
        className={`flex flex-wrap items-baseline gap-x-2 gap-y-2 max-h-[190px] overflow-y-auto pr-1 ${
          language === 'bn'
            ? 'font-bangla text-[18px] leading-[1.9]'
            : 'font-mono text-[13.5px] leading-[1.8]'
        }`}
      >
        {visibleItems.map((item) => {
          if (item.status === 'correct') {
            return (
              <span
                key={item.index}
                className="text-slate-600 dark:text-slate-400"
              >
                {item.expected}
              </span>
            );
          }

          if (item.status === 'wrong') {
            return (
              <span
                key={item.index}
                title={`Typed "${item.typed}" instead of "${item.expected}" (${item.clusterErrors} cluster error${item.clusterErrors === 1 ? '' : 's'})`}
                className="inline-flex items-baseline gap-1 px-1.5 py-0.5 rounded bg-rose-50 dark:bg-rose-950/45 border border-rose-200 dark:border-rose-900/70"
              >
                <span className="line-through text-rose-600 dark:text-rose-400">
                  {item.typed}
                </span>
                <span className="text-slate-400 dark:text-slate-500 text-[11px] font-sans" aria-hidden="true">
                  →
                </span>
                <span className="text-emerald-800 dark:text-emerald-300 font-medium">
                  {item.expected}
                </span>
              </span>
            );
          }

          if (item.status === 'omitted') {
            return (
              <span
                key={item.index}
                title="Omitted word"
                className="px-1 rounded border border-dashed border-amber-300/80 dark:border-amber-700/70 text-amber-800/75 dark:text-amber-300/70"
              >
                {item.expected}
              </span>
            );
          }

          return (
            <span
              key={item.index}
              title="Extra word not in passage"
              className="px-1 rounded bg-rose-100/70 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 italic line-through"
            >
              +{item.typed}
            </span>
          );
        })}
      </div>
    </section>
  );
}
