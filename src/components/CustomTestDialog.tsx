import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { Language } from '../types';

interface CustomTestDialogProps {
  defaultLanguage: Language;
  defaultDurationSec: number;
  onStart: (config: {
    title: string;
    language: Language;
    text: string;
    durationSec: number;
    targetWpm: number;
  }) => void;
  onClose: () => void;
}

export function CustomTestDialog({
  defaultLanguage,
  defaultDurationSec,
  onStart,
  onClose,
}: CustomTestDialogProps) {
  const [title, setTitle] = useState('Custom Speed Test');
  const [language, setLanguage] = useState<Language>(defaultLanguage);
  const [durationSec, setDurationSec] = useState<number>(defaultDurationSec || 180);
  const [targetWpm, setTargetWpm] = useState<number>(defaultLanguage === 'bn' ? 20 : 25);
  const [text, setText] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = text.replace(/\s+/g, ' ').trim();
    if (cleaned.length < 12) {
      setError('Please enter or paste at least 12 characters of practice text.');
      return;
    }
    setError('');
    onStart({
      title: title.trim() || 'Custom Speed Test',
      language,
      text: cleaned,
      durationSec,
      targetWpm: Math.max(5, Math.min(120, Number(targetWpm) || 20)),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 dark:bg-black/65 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="custom-test-title"
    >
      <div className="w-full max-w-xl rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#423927] p-6 shadow-xl">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h2 id="custom-test-title" className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              Create Custom Speed Test
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Paste any Bangla or English passage to practice with the Bijoy key guide.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close custom test dialog"
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="flex flex-col gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
              Session Title
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Ministry Mock Passage"
                className="h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#221C13] text-sm font-normal text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
              />
            </label>

            <div className="flex flex-col gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
              Language
              <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#221C13]">
                <button
                  type="button"
                  onClick={() => {
                    setLanguage('bn');
                    setTargetWpm(20);
                  }}
                  className={`h-7 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    language === 'bn'
                      ? 'bg-white dark:bg-[#4A402C] text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  Bangla (Bijoy)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLanguage('en');
                    setTargetWpm(25);
                  }}
                  className={`h-7 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    language === 'en'
                      ? 'bg-white dark:bg-[#4A402C] text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  English
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <label className="flex flex-col gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
              Time Limit
              <select
                value={durationSec}
                onChange={(e) => setDurationSec(Number(e.target.value))}
                className="h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#221C13] text-sm font-normal text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
              >
                <option value={60}>1 minute</option>
                <option value={120}>2 minutes</option>
                <option value={180}>3 minutes</option>
                <option value={300}>5 minutes (Grade 15/16)</option>
                <option value={600}>10 minutes (Grade 13/14)</option>
              </select>
            </label>

            <label className="flex flex-col gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
              Target Net WPM
              <input
                type="number"
                min={5}
                max={120}
                value={targetWpm}
                onChange={(e) => setTargetWpm(Number(e.target.value))}
                className="h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#221C13] text-sm font-normal tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
              />
            </label>
          </div>

          <label className="flex flex-col gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
            Passage Text
            <textarea
              rows={5}
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                if (error) setError('');
              }}
              placeholder={
                language === 'bn'
                  ? 'এখানে যেকোনো বাংলা অনুচ্ছেদ পেস্ট করুন...'
                  : 'Paste any English paragraph or office memo here...'
              }
              className={`p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#221C13] text-sm font-normal text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#0F766E] resize-none ${
                language === 'bn' ? 'font-bangla text-base' : ''
              }`}
            />
          </label>

          {error && (
            <p className="text-xs text-rose-600 dark:text-rose-400" role="alert">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-medium rounded-lg bg-[#0F766E] hover:bg-[#115E59] dark:bg-[#14B8A6] dark:hover:bg-[#2DD4BF] text-white dark:text-[#1A150B] transition-colors cursor-pointer"
            >
              Start Test
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
