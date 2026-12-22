import type { FingerId, KeyAccuracyStat, KeyDef, Language } from '../types';
import { FINGER_INFO, KEYBOARD_ROWS, KEY_BY_CODE, getShiftSideForFinger } from '../utils/keyboardMap';
import { getHeatmapLevel, getKeyErrorRate } from '../utils/weakKeys';
import { HandGuideSvg } from './HandGuideSvg';

interface VisualKeyboardProps {
  language: Language;
  /** Physical DOM code of the next required key (e.g., 'KeyD', 'Space') */
  targetCode?: string | null;
  /** Whether Shift must be held for the target key */
  targetShift?: boolean;
  /** Physical DOM code currently pressed or recently tapped */
  pressedCode?: string | null;
  /** Toggle showing shifted layer legends (useful on Guide explorer) */
  showShiftedLayer?: boolean;
  /** Whether to show the illustrated left/right hands underneath */
  showHands?: boolean;
  /** Interactive click callback (used on Guide explorer screen) */
  onKeySelect?: (keyDef: KeyDef) => void;
  /** Compact vertical sizing for TypingStage */
  compact?: boolean;
  /** Optional per-key accuracy statistics to render an error heatmap overlay */
  heatmapStats?: Record<string, KeyAccuracyStat>;
}

export function VisualKeyboard({
  language,
  targetCode = null,
  targetShift = false,
  pressedCode = null,
  showShiftedLayer = false,
  showHands = true,
  onKeySelect,
  compact = true,
  heatmapStats,
}: VisualKeyboardProps) {
  const targetDef = targetCode ? KEY_BY_CODE.get(targetCode) ?? null : null;
  const activeFinger: FingerId | null = targetDef ? targetDef.finger : null;
  const shiftSideCode = targetShift && targetDef ? getShiftSideForFinger(targetDef.finger) : null;
  const shiftFinger: FingerId | null = shiftSideCode
    ? shiftSideCode === 'ShiftLeft'
      ? 'left-pinky'
      : 'right-pinky'
    : null;

  const isShiftActive = showShiftedLayer || targetShift;

  return (
    <div className="w-full flex flex-col gap-2">
      {/* Keyboard Shell */}
      <div
        className="paper-texture w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-[#EAE0C0] dark:bg-[#241F15] p-2 sm:p-2.5 shadow-xs"
        aria-label={heatmapStats ? 'Per-key accuracy heatmap keyboard' : 'Interactive on-screen keyboard'}
      >
        <div className="flex flex-col gap-1">
          {KEYBOARD_ROWS.map((row, rIdx) => (
            <div key={rIdx} className="flex gap-1 w-full">
              {row.map((keyDef) => {
                const isTarget = keyDef.code === targetCode;
                const isShiftTarget = keyDef.code === shiftSideCode;
                const isPressed = keyDef.code === pressedCode;
                const fingerInfo = FINGER_INFO[keyDef.finger];
                const stat = heatmapStats?.[keyDef.code];
                const heatLevel = heatmapStats ? getHeatmapLevel(stat) : 'none';
                const errPct = stat ? getKeyErrorRate(stat) : 0;

                const widthFlex = keyDef.width ?? 1;
                const baseHeight = compact ? 'h-[39px]' : 'h-[50px]';

                const showBangla = language === 'bn' && !keyDef.isSpecial;
                const mainBn = isShiftActive ? keyDef.bnShift : keyDef.bn;
                const altBn = isShiftActive ? keyDef.bn : keyDef.bnShift;
                const mainEn = isShiftActive ? keyDef.enShift : keyDef.en;

                let stateClasses =
                  'bg-[#FFFDF3] dark:bg-[#3F3625] text-[#1A150B] dark:text-[#FFF5D6] border-[#C9BB92] dark:border-[#786848]';

                if (heatmapStats) {
                  if (heatLevel === 'high') {
                    stateClasses =
                      'bg-rose-100 dark:bg-rose-950/65 text-rose-950 dark:text-rose-100 border-rose-400 dark:border-rose-600/80';
                  } else if (heatLevel === 'mid') {
                    stateClasses =
                      'bg-amber-100 dark:bg-amber-950/60 text-amber-950 dark:text-amber-100 border-amber-400 dark:border-amber-600/70';
                  } else if (heatLevel === 'low') {
                    stateClasses =
                      'bg-yellow-50 dark:bg-yellow-950/35 text-slate-900 dark:text-slate-100 border-yellow-300 dark:border-yellow-700/60';
                  } else if (heatLevel === 'clean') {
                    stateClasses =
                      'bg-emerald-50 dark:bg-emerald-950/35 text-emerald-950 dark:text-emerald-100 border-emerald-300/80 dark:border-emerald-700/60';
                  }
                } else if (isTarget) {
                  stateClasses =
                    'bg-[#0F766E] dark:bg-[#14B8A6] text-white dark:text-[#1A150B] border-[#0F766E] dark:border-[#14B8A6] shadow-sm';
                } else if (isShiftTarget) {
                  stateClasses =
                    'bg-teal-600/15 dark:bg-teal-400/20 text-[#0F766E] dark:text-[#5EEAD4] border-[#0F766E] dark:border-[#2DD4BF]';
                }

                if (isPressed) {
                  stateClasses += ' translate-y-[1px] scale-[0.97]';
                }

                const borderBottomColor =
                  !heatmapStats && !isTarget && !isShiftTarget ? fingerInfo.zoneClass : '';

                const titleText =
                  heatmapStats && stat
                    ? `${keyDef.en.toUpperCase()}${showBangla ? ` (${mainBn})` : ''}: ${stat.misses} misses / ${stat.hits + stat.misses} presses (${errPct}% error)`
                    : undefined;

                const content = (
                  <>
                    {/* Top-left: subtle English keycap label */}
                    {!keyDef.isSpecial && (
                      <span
                        className={`absolute top-[3px] left-[5px] text-[9px] font-mono leading-none ${
                          isTarget && !heatmapStats
                            ? 'text-white/90 dark:text-[#1A150B]/85'
                            : 'text-[#5C4E32] dark:text-[#DECDA0]'
                        }`}
                      >
                        {showBangla
                          ? keyDef.en.toUpperCase()
                          : isShiftActive
                            ? keyDef.en
                            : keyDef.enShift !== keyDef.en.toUpperCase()
                              ? keyDef.enShift
                              : ''}
                      </span>
                    )}

                    {/* Top-right: Heatmap error % when active, otherwise secondary Bangla shift char */}
                    {heatmapStats && stat && stat.misses > 0 ? (
                      <span
                        className={`absolute top-[2px] right-[4px] text-[9px] font-mono font-semibold leading-none ${
                          heatLevel === 'high'
                            ? 'text-rose-700 dark:text-rose-300'
                            : heatLevel === 'mid'
                              ? 'text-amber-700 dark:text-amber-300'
                              : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {errPct}%
                      </span>
                    ) : (
                      showBangla &&
                      altBn !== mainBn && (
                        <span
                          className={`absolute top-[3px] right-[5px] text-[9px] font-bangla leading-none ${
                            isTarget && !heatmapStats
                              ? 'text-white/85 dark:text-[#1A150B]/80'
                              : 'text-[#5C4E32] dark:text-[#DECDA0]'
                          }`}
                        >
                          {altBn}
                        </span>
                      )
                    )}

                    {/* Center primary glyph */}
                    <span
                      className={`leading-none ${
                        keyDef.isSpecial
                          ? 'text-[11px] font-medium tracking-tight'
                          : showBangla
                            ? `${compact ? 'text-[14px] mt-2.5' : 'text-[17px] mt-3'} font-bangla font-semibold`
                            : `${compact ? 'text-[13px]' : 'text-[15px]'} font-mono font-medium`
                      }`}
                    >
                      {showBangla ? mainBn : mainEn}
                    </span>

                    {/* Raised tactile home-row bumps for F and J */}
                    {keyDef.isHomeBump && (
                      <span
                        className={`absolute bottom-[3px] left-1/2 -translate-x-1/2 w-3 h-[2px] rounded-full ${
                          isTarget && !heatmapStats
                            ? 'bg-white/90 dark:bg-[#1A150B]/90'
                            : 'bg-[#6A5A3A] dark:bg-[#D8C594]'
                        }`}
                        aria-hidden="true"
                      />
                    )}
                  </>
                );

                const commonClass = `relative flex items-center justify-center rounded-lg border transition-all duration-100 select-none ${baseHeight} ${stateClasses} ${borderBottomColor}`;

                if (onKeySelect) {
                  return (
                    <button
                      key={keyDef.code}
                      type="button"
                      onClick={() => onKeySelect(keyDef)}
                      title={titleText}
                      style={{ flexGrow: widthFlex, flexBasis: 0 }}
                      className={`${commonClass} hover:border-[#0F766E] dark:hover:border-[#2DD4BF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F766E] cursor-pointer`}
                      aria-label={
                        showBangla
                          ? `${keyDef.en.toUpperCase()} key, Bangla ${mainBn}, ${fingerInfo.label}`
                          : `${mainEn} key, ${fingerInfo.label}`
                      }
                    >
                      {content}
                    </button>
                  );
                }

                return (
                  <div
                    key={keyDef.code}
                    title={titleText}
                    style={{ flexGrow: widthFlex, flexBasis: 0 }}
                    className={commonClass}
                  >
                    {content}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Optional compact legend when Heatmap mode is active */}
      {heatmapStats && (
        <div className="flex flex-wrap items-center justify-center gap-4 text-[11px] text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-emerald-100 dark:bg-emerald-950/60 border border-emerald-400/70" />
            0% errors
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-yellow-100 dark:bg-yellow-950/50 border border-yellow-400/70" />
            Low (&lt;12%)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-amber-100 dark:bg-amber-950/60 border border-amber-400" />
            Medium (12–27%)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-rose-100 dark:bg-rose-950/70 border border-rose-400" />
            High (28%+)
          </span>
        </div>
      )}

      {/* Illustrated hands aligned cleanly beneath */}
      {showHands && !heatmapStats && (
        <div className="pt-1">
          <HandGuideSvg activeFinger={activeFinger} shiftFinger={shiftFinger} compact={compact} />
        </div>
      )}
    </div>
  );
}
