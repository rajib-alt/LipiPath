import { useState } from 'react';
import { BIJOY_CORE_RULES, COMMON_CONJUNCTS, POSTURE_TIPS } from '../data/guideData';
import type { KeyDef, Language } from '../types';
import { FINGER_INFO, KEY_BY_CODE, getShiftSideForFinger } from '../utils/keyboardMap';
import { VisualKeyboard } from './VisualKeyboard';

export function GuideView() {
  const [language, setLanguage] = useState<Language>('bn');
  const [showShift, setShowShift] = useState(false);
  const [selectedKey, setSelectedKey] = useState<KeyDef>(() => KEY_BY_CODE.get('KeyF')!);

  const fingerInfo = FINGER_INFO[selectedKey.finger];
  const shiftSide = showShift ? (getShiftSideForFinger(selectedKey.finger) === 'ShiftLeft' ? 'Left Shift' : 'Right Shift') : null;

  return (
    <div className="flex flex-col gap-10">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-slate-200/80 dark:border-slate-800">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Hand Placement &amp; Bijoy Guide
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Click any key below to see which finger presses it, its Bijoy Bangla letter, and its shifted counterpart.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center p-1 rounded-lg bg-slate-200/70 dark:bg-[#211C13]">
            <button
              type="button"
              onClick={() => setLanguage('bn')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                language === 'bn'
                  ? 'bg-white dark:bg-[#4C422E] text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Bangla (Bijoy)
            </button>
            <button
              type="button"
              onClick={() => setLanguage('en')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                language === 'en'
                  ? 'bg-white dark:bg-[#4C422E] text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              English
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowShift((v) => !v)}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
              showShift
                ? 'border-[#0F766E] dark:border-[#2DD4BF] bg-teal-50 dark:bg-teal-950/35 text-[#0F766E] dark:text-[#5EEAD4]'
                : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            {showShift ? 'Shift Layer: On' : 'Show Shift Layer'}
          </button>
        </div>
      </div>

      {/* Selected Key Readout */}
      <div className="flex flex-col gap-5">
        <div className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#362E20] p-5 flex flex-wrap items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <div className="w-16 h-16 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#423826] flex flex-col items-center justify-center shrink-0">
              <span className="text-[10px] font-mono text-slate-400 dark:text-slate-500">
                {selectedKey.en.toUpperCase()}
              </span>
              <span
                className={`leading-none mt-0.5 font-semibold text-slate-900 dark:text-slate-100 ${
                  language === 'bn' && !selectedKey.isSpecial
                    ? 'font-bangla text-2xl'
                    : 'font-mono text-lg'
                }`}
              >
                {language === 'bn'
                  ? showShift
                    ? selectedKey.bnShift
                    : selectedKey.bn
                  : showShift
                    ? selectedKey.enShift
                    : selectedKey.en}
              </span>
            </div>

            <div className="flex flex-col gap-1">
              <div className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {fingerInfo.label}
                {shiftSide ? ` · Hold ${shiftSide}` : ''}
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="font-mono">Key: {selectedKey.en.toUpperCase()}</span>
                {!selectedKey.isSpecial && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>
                      Normal: <strong className="font-bangla text-slate-800 dark:text-slate-200 text-sm">{selectedKey.bn}</strong>
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      Shift: <strong className="font-bangla text-slate-800 dark:text-slate-200 text-sm">{selectedKey.bnShift}</strong>
                    </span>
                  </>
                )}
                {selectedKey.isHomeBump && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#0F766E] dark:text-[#5EEAD4]">Home row tactile bump key</span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="text-xs text-slate-500 dark:text-slate-400 max-w-xs">
            Always rest left fingers on <span className="font-mono text-slate-700 dark:text-slate-300">A S D F</span> and right fingers on <span className="font-mono text-slate-700 dark:text-slate-300">J K L ;</span> with thumbs resting lightly on Space.
          </div>
        </div>

        {/* Interactive Explorer Keyboard + Hands */}
        <VisualKeyboard
          language={language}
          targetCode={selectedKey.code}
          targetShift={showShift}
          showShiftedLayer={showShift}
          showHands={true}
          compact={false}
          onKeySelect={(k) => setSelectedKey(k)}
        />
      </div>

      {/* Posture & Home Row Tips */}
      <section className="flex flex-col gap-4">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Beginner Posture Checklist
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 pt-1">
          {POSTURE_TIPS.map((tip, idx) => (
            <div key={tip.title} className="flex flex-col gap-1.5 border-t border-slate-200 dark:border-slate-800 pt-3">
              <span className="text-xs font-mono-nums text-slate-400 dark:text-slate-500">
                0{idx + 1}.
              </span>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {tip.title}
              </h3>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                {tip.detail}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Core Bijoy Rules */}
      <section className="flex flex-col gap-4">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Essential Bijoy Typing Rules
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {BIJOY_CORE_RULES.map((rule) => (
            <div
              key={rule.title}
              className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#362E20] p-5 flex flex-col gap-1.5"
            >
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {rule.title}
              </h3>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400 font-bangla text-[14px]">
                {rule.summary}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Top 20 Conjuncts Reference Table */}
      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Top 20 Govt Exam Conjuncts (যুক্তাক্ষর)
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Most frequent Bijoy key sequences in official Bangla passages
          </span>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#362E20]">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4">Conjunct</th>
                <th className="py-3 px-4">Components</th>
                <th className="py-3 px-4">Bijoy Key Sequence</th>
                <th className="py-3 px-4">Example Words</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {COMMON_CONJUNCTS.map((item) => (
                <tr key={item.conjunct} className="hover:bg-slate-50/70 dark:hover:bg-[#433927]/60 transition-colors">
                  <td className="py-2.5 px-4 font-bangla text-xl font-semibold text-slate-900 dark:text-slate-100">
                    {item.conjunct}
                  </td>
                  <td className="py-2.5 px-4 font-bangla text-sm text-slate-600 dark:text-slate-300">
                    {item.parts}
                  </td>
                  <td className="py-2.5 px-4 font-mono text-xs font-medium text-[#0F766E] dark:text-[#5EEAD4]">
                    {item.keys}
                  </td>
                  <td className="py-2.5 px-4 font-bangla text-sm text-slate-600 dark:text-slate-400">
                    {item.example}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
