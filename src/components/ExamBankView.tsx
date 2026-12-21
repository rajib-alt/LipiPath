import { useMemo, useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import { EXAM_PASSAGES } from '../data/examPassages';
import type { ExamPassage, GradeLevel, Language } from '../types';
import { GOVT_ERROR_RULE_TABLE, GRADE_BENCHMARKS, KEYSTROKES_PER_WORD } from '../utils/metrics';

interface ExamBankViewProps {
  onStartExam: (exam: ExamPassage) => void;
  onStartMockExam: (grade: GradeLevel) => void;
}

export function ExamBankView({ onStartExam, onStartMockExam }: ExamBankViewProps) {
  const [langFilter, setLangFilter] = useState<'all' | Language>('all');
  const [gradeFilter, setGradeFilter] = useState<'all' | GradeLevel>('all');
  const [mockGrade, setMockGrade] = useState<GradeLevel>('Grade 16');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return EXAM_PASSAGES.filter((item) => {
      if (langFilter !== 'all' && item.language !== langFilter) return false;
      if (gradeFilter !== 'all' && item.grade !== gradeFilter) return false;
      if (q) {
        const hay = `${item.postTitle} ${item.organization} ${item.grade} ${item.patternType} ${item.year}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [langFilter, gradeFilter, query]);

  return (
    <div className="flex flex-col gap-10">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-slate-200/80 dark:border-slate-800">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Govt Exam Bank &amp; Patterns
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Previous year style Bangla and English typing passages for Bangladesh government posts (Grade 13 to Grade 16).
          </p>
        </div>
      </div>

      {/* Combined Mock Exam (BN -> EN) Launcher */}
      <section className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#11191E] p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-col gap-1 max-w-xl">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Combined Mock Exam (Bangla → English)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Simulates a full Bangladesh govt job typing session: timed Bangla (Bijoy) paper followed immediately by English, with a combined pass/fail verdict and word-by-word diff review for both papers.
          </p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <select
            value={mockGrade}
            onChange={(e) => setMockGrade(e.target.value as GradeLevel)}
            aria-label="Select grade for combined mock exam"
            className="h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1418] text-xs font-medium text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
          >
            <option value="Grade 16">Grade 16</option>
            <option value="Grade 15">Grade 15</option>
            <option value="Grade 14">Grade 14</option>
            <option value="Grade 13">Grade 13</option>
          </select>
          <button
            type="button"
            onClick={() => onStartMockExam(mockGrade)}
            className="inline-flex items-center gap-1.5 h-9 px-4 text-xs font-medium rounded-lg bg-[#0F766E] hover:bg-[#115E59] dark:bg-[#14B8A6] dark:hover:bg-[#2DD4BF] text-white dark:text-[#081312] transition-colors cursor-pointer whitespace-nowrap"
          >
            Start Full Mock Exam
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>

      {/* Official Grade Benchmarks Reference Table */}
      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Official Speed Benchmarks (Grade 15 &amp; Above)
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Standard 5 keystrokes = 1 word · Bijoy layout recommended
          </span>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#11191E]">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4">Grade</th>
                <th className="py-3 px-4">Common Posts</th>
                <th className="py-3 px-4 text-right">Bangla</th>
                <th className="py-3 px-4 text-right">English</th>
                <th className="py-3 px-4 text-right">Max Error</th>
                <th className="py-3 px-4 text-right">Duration</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 text-xs sm:text-sm">
              {GRADE_BENCHMARKS.map((g) => (
                <tr key={g.grade} className="hover:bg-slate-50/70 dark:hover:bg-[#152026]/60 transition-colors">
                  <td className="py-3 px-4 font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                    {g.grade}
                  </td>
                  <td className="py-3 px-4 text-slate-600 dark:text-slate-300">{g.posts}</td>
                  <td className="py-3 px-4 text-right font-mono-nums text-slate-900 dark:text-slate-100 whitespace-nowrap">
                    {g.bnWpm} WPM
                  </td>
                  <td className="py-3 px-4 text-right font-mono-nums text-slate-900 dark:text-slate-100 whitespace-nowrap">
                    {g.enWpm} WPM
                  </td>
                  <td className="py-3 px-4 text-right font-mono-nums text-slate-700 dark:text-slate-300 whitespace-nowrap">
                    ≤5% ({g.minAccuracy}%+)
                  </td>
                  <td className="py-3 px-4 text-right font-mono-nums text-slate-700 dark:text-slate-300 whitespace-nowrap">
                    {g.typicalDurationMin} min
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* 5% Error Calculation Rule Reference Table */}
        <div className="flex flex-col gap-3 pt-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              How Words &amp; Errors Are Calculated (5% Rule)
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {KEYSTROKES_PER_WORD} keystrokes = 1 word · Fractions floored to whole words
            </span>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#11191E]">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 px-4">Speed (WPM)</th>
                  <th className="py-2.5 px-4 text-right">Words / min</th>
                  <th className="py-2.5 px-4 text-right">Keystrokes (×5)</th>
                  <th className="py-2.5 px-4 text-right">Max Allowed Errors (5%)</th>
                  <th className="py-2.5 px-4 text-right">Min Correct Words</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 text-xs sm:text-sm font-mono-nums">
                {GOVT_ERROR_RULE_TABLE.map((row) => (
                  <tr key={row.wpm} className="hover:bg-slate-50/70 dark:hover:bg-[#152026]/60 transition-colors">
                    <td className="py-2.5 px-4 font-semibold text-slate-900 dark:text-slate-100">
                      {row.wpm} WPM
                    </td>
                    <td className="py-2.5 px-4 text-right text-slate-700 dark:text-slate-300">
                      {row.wordsPerMin}
                    </td>
                    <td className="py-2.5 px-4 text-right text-slate-700 dark:text-slate-300">
                      {row.keystrokesPerMin}
                    </td>
                    <td className="py-2.5 px-4 text-right text-slate-900 dark:text-slate-100">
                      {row.rawAllowedErrors !== row.maxAllowedErrors
                        ? `${row.rawAllowedErrors} → max ${row.maxAllowedErrors}`
                        : `${row.maxAllowedErrors} word${row.maxAllowedErrors === 1 ? '' : 's'}`}
                    </td>
                    <td className="py-2.5 px-4 text-right font-medium text-emerald-700 dark:text-emerald-400">
                      {row.minCorrectWords}+
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400">
            Example (20 WPM): 20 words typed with 1 wrong word = <span className="font-medium text-emerald-700 dark:text-emerald-400">PASS</span> (within 5%). 2 wrong words = <span className="font-medium text-rose-600 dark:text-rose-400">FAIL</span> (over 5%). Note: some government agencies may apply slightly different counting rules (full-word, character, omission, or insertion); the recruitment notice is final.
          </p>
        </div>

        {/* Practical exam rules summary (quiet unboxed prose grid) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2 text-xs text-slate-600 dark:text-slate-400">
          <div>
            <span className="font-semibold text-slate-800 dark:text-slate-200 block mb-1">
              Backspace Policy
            </span>
            Some ministries allow Backspace while strict BPSC/Court tests lock Backspace. Practice both modes directly on the typing stage.
          </div>
          <div>
            <span className="font-semibold text-slate-800 dark:text-slate-200 block mb-1">
              Bijoy vs Avro
            </span>
            Most Grade 13–16 govt exams strictly require Bijoy layout for Bangla. Use LipiPath&apos;s built-in Bijoy engine with zero extra software.
          </div>
          <div>
            <span className="font-semibold text-slate-800 dark:text-slate-200 block mb-1">
              Extended Practical Tasks
            </span>
            Alongside typing speed, many tests include basic MS Word formatting (tables, headers) and MS Excel summation formulas.
          </div>
        </div>
      </section>

      {/* Filter Bar + Passages */}
      <section className="flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            {/* Language filter */}
            <div className="flex items-center p-1 rounded-lg bg-slate-200/70 dark:bg-[#141D22]" role="group" aria-label="Filter passages by language">
              {([
                { id: 'all', label: 'All' },
                { id: 'bn', label: 'Bangla' },
                { id: 'en', label: 'English' },
              ] as const).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setLangFilter(opt.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    langFilter === opt.id
                      ? 'bg-white dark:bg-[#1F2C33] text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {/* Grade filter */}
            <select
              value={gradeFilter}
              onChange={(e) => setGradeFilter(e.target.value as 'all' | GradeLevel)}
              aria-label="Filter by grade"
              className="h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11191E] text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
            >
              <option value="all">All Grades (13–16)</option>
              <option value="Grade 16">Grade 16</option>
              <option value="Grade 15">Grade 15</option>
              <option value="Grade 14">Grade 14</option>
              <option value="Grade 13">Grade 13</option>
            </select>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search ministry, post..."
              aria-label="Search exam passages"
              className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11191E] text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11191E] p-10 text-center text-sm text-slate-500 dark:text-slate-400">
            No exam passages match those filters. Try clearing your search or selecting All Grades.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filtered.map((exam) => (
              <div
                key={exam.id}
                className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#11191E] p-5 flex flex-col justify-between gap-4 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
              >
                <div className="flex flex-col gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-medium text-slate-700 dark:text-slate-300">{exam.grade}</span>
                    <span aria-hidden="true">·</span>
                    <span>{exam.language === 'bn' ? 'Bangla (Bijoy)' : 'English'}</span>
                    <span aria-hidden="true">·</span>
                    <span>{exam.patternType} ({exam.year})</span>
                  </div>

                  <div>
                    <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                      {exam.postTitle}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {exam.organization}
                    </p>
                  </div>

                  <p
                    className={`text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed mt-1 ${
                      exam.language === 'bn' ? 'font-bangla text-[14px]' : ''
                    }`}
                  >
                    {exam.text}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-4 pt-3 border-t border-slate-100 dark:border-slate-800/80">
                  <div className="flex items-center gap-2 text-xs font-mono-nums text-slate-500 dark:text-slate-400">
                    <span>{exam.requiredWpm} WPM</span>
                    <span aria-hidden="true">·</span>
                    <span>{exam.durationSec / 60} min</span>
                    <span aria-hidden="true">·</span>
                    <span>{exam.backspaceDefault === 'strict' ? 'No Backspace' : 'Standard'}</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onStartExam(exam)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-lg bg-[#0F766E] hover:bg-[#115E59] dark:bg-[#14B8A6] dark:hover:bg-[#2DD4BF] text-white dark:text-[#081312] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Start Exam
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
