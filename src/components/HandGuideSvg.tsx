import type { FingerId } from '../types';
import { FINGER_INFO } from '../utils/keyboardMap';

interface HandGuideSvgProps {
  activeFinger: FingerId | null;
  shiftFinger: FingerId | null;
  /** Compact inline mode used under the keyboard during active typing */
  compact?: boolean;
}

export function HandGuideSvg({ activeFinger, shiftFinger, compact = true }: HandGuideSvgProps) {
  const isHighlighted = (id: FingerId) => activeFinger === id;
  const isShiftFinger = (id: FingerId) => shiftFinger === id && activeFinger !== id;

  const fingerFill = (id: FingerId) => {
    if (isHighlighted(id)) return FINGER_INFO[id].accentHex;
    if (isShiftFinger(id)) return '#4B9B8E';
    return 'currentColor';
  };

  const fingerOpacity = (id: FingerId) => {
    if (isHighlighted(id)) return 0.92;
    if (isShiftFinger(id)) return 0.8;
    return 0.12;
  };

  const fingerStroke = (id: FingerId) => {
    if (isHighlighted(id)) return FINGER_INFO[id].accentHex;
    if (isShiftFinger(id)) return '#4B9B8E';
    return 'currentColor';
  };

  const strokeOpacity = (id: FingerId) => {
    if (isHighlighted(id) || isShiftFinger(id)) return 0.95;
    return 0.34;
  };

  const height = compact ? 72 : 124;

  return (
    <div
      className="flex items-center justify-center gap-16 sm:gap-28 text-slate-700 dark:text-slate-200 select-none"
      aria-label="Visual finger placement guide"
    >
      {/* Left Hand */}
      <div className="flex flex-col items-center gap-0.5">
        <svg
          width={compact ? 142 : 206}
          height={height}
          viewBox="0 0 200 116"
          className="overflow-visible"
          role="img"
          aria-label="Left hand finger placement"
        >
          {/* Palm silhouette */}
          <path
            d="M 38 112 L 38 78 Q 38 60 56 58 L 118 58 Q 134 58 138 74 L 138 112 Z"
            fill="currentColor"
            fillOpacity="0.06"
            stroke="currentColor"
            strokeOpacity="0.22"
            strokeWidth="1.5"
          />
          {/* Left Pinky */}
          <rect
            x="38"
            y="28"
            width="20"
            height="42"
            rx="10"
            fill={fingerFill('left-pinky')}
            fillOpacity={fingerOpacity('left-pinky')}
            stroke={fingerStroke('left-pinky')}
            strokeOpacity={strokeOpacity('left-pinky')}
            strokeWidth="1.75"
          />
          {/* Left Ring */}
          <rect
            x="63"
            y="14"
            width="21"
            height="52"
            rx="10.5"
            fill={fingerFill('left-ring')}
            fillOpacity={fingerOpacity('left-ring')}
            stroke={fingerStroke('left-ring')}
            strokeOpacity={strokeOpacity('left-ring')}
            strokeWidth="1.75"
          />
          {/* Left Middle */}
          <rect
            x="89"
            y="6"
            width="22"
            height="60"
            rx="11"
            fill={fingerFill('left-middle')}
            fillOpacity={fingerOpacity('left-middle')}
            stroke={fingerStroke('left-middle')}
            strokeOpacity={strokeOpacity('left-middle')}
            strokeWidth="1.75"
          />
          {/* Left Index */}
          <rect
            x="116"
            y="14"
            width="21"
            height="52"
            rx="10.5"
            fill={fingerFill('left-index')}
            fillOpacity={fingerOpacity('left-index')}
            stroke={fingerStroke('left-index')}
            strokeOpacity={strokeOpacity('left-index')}
            strokeWidth="1.75"
          />
          {/* Left Thumb */}
          <path
            d="M 140 76 L 166 56 Q 176 50 181 59 Q 186 68 176 76 L 146 98 Z"
            fill={fingerFill('left-thumb')}
            fillOpacity={fingerOpacity('left-thumb')}
            stroke={fingerStroke('left-thumb')}
            strokeOpacity={strokeOpacity('left-thumb')}
            strokeWidth="1.75"
          />
          {/* Home row anchor dots (A S D F) */}
          <text x="48" y="88" textAnchor="middle" className="text-[10px] font-mono fill-current opacity-50">A</text>
          <text x="73.5" y="88" textAnchor="middle" className="text-[10px] font-mono fill-current opacity-50">S</text>
          <text x="100" y="88" textAnchor="middle" className="text-[10px] font-mono fill-current opacity-50">D</text>
          <text x="126.5" y="88" textAnchor="middle" className="text-[10px] font-mono font-semibold fill-current opacity-80">F</text>
          <line x1="121.5" y1="92" x2="131.5" y2="92" stroke="currentColor" strokeOpacity="0.6" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
        <span className="text-[11px] text-slate-500 dark:text-slate-400">
          Left hand
          {activeFinger && FINGER_INFO[activeFinger].hand === 'left'
            ? ` · ${FINGER_INFO[activeFinger].label.replace('Left ', '')}`
            : shiftFinger && FINGER_INFO[shiftFinger].hand === 'left'
              ? ' · Hold Shift'
              : ''}
        </span>
      </div>

      {/* Right Hand */}
      <div className="flex flex-col items-center gap-0.5">
        <svg
          width={compact ? 142 : 206}
          height={height}
          viewBox="0 0 200 116"
          className="overflow-visible"
          role="img"
          aria-label="Right hand finger placement"
        >
          {/* Palm silhouette */}
          <path
            d="M 62 112 L 62 74 Q 66 58 82 58 L 144 58 Q 162 60 162 78 L 162 112 Z"
            fill="currentColor"
            fillOpacity="0.06"
            stroke="currentColor"
            strokeOpacity="0.22"
            strokeWidth="1.5"
          />
          {/* Right Thumb */}
          <path
            d="M 60 76 L 34 56 Q 24 50 19 59 Q 14 68 24 76 L 54 98 Z"
            fill={fingerFill('right-thumb')}
            fillOpacity={fingerOpacity('right-thumb')}
            stroke={fingerStroke('right-thumb')}
            strokeOpacity={strokeOpacity('right-thumb')}
            strokeWidth="1.75"
          />
          {/* Right Index */}
          <rect
            x="63"
            y="14"
            width="21"
            height="52"
            rx="10.5"
            fill={fingerFill('right-index')}
            fillOpacity={fingerOpacity('right-index')}
            stroke={fingerStroke('right-index')}
            strokeOpacity={strokeOpacity('right-index')}
            strokeWidth="1.75"
          />
          {/* Right Middle */}
          <rect
            x="89"
            y="6"
            width="22"
            height="60"
            rx="11"
            fill={fingerFill('right-middle')}
            fillOpacity={fingerOpacity('right-middle')}
            stroke={fingerStroke('right-middle')}
            strokeOpacity={strokeOpacity('right-middle')}
            strokeWidth="1.75"
          />
          {/* Right Ring */}
          <rect
            x="115"
            y="14"
            width="21"
            height="52"
            rx="10.5"
            fill={fingerFill('right-ring')}
            fillOpacity={fingerOpacity('right-ring')}
            stroke={fingerStroke('right-ring')}
            strokeOpacity={strokeOpacity('right-ring')}
            strokeWidth="1.75"
          />
          {/* Right Pinky */}
          <rect
            x="141"
            y="28"
            width="20"
            height="42"
            rx="10"
            fill={fingerFill('right-pinky')}
            fillOpacity={fingerOpacity('right-pinky')}
            stroke={fingerStroke('right-pinky')}
            strokeOpacity={strokeOpacity('right-pinky')}
            strokeWidth="1.75"
          />
          {/* Home row anchor dots (J K L ;) */}
          <text x="73.5" y="88" textAnchor="middle" className="text-[10px] font-mono font-semibold fill-current opacity-80">J</text>
          <line x1="68.5" y1="92" x2="78.5" y2="92" stroke="currentColor" strokeOpacity="0.6" strokeWidth="1.5" strokeLinecap="round" />
          <text x="100" y="88" textAnchor="middle" className="text-[10px] font-mono fill-current opacity-50">K</text>
          <text x="125.5" y="88" textAnchor="middle" className="text-[10px] font-mono fill-current opacity-50">L</text>
          <text x="151" y="88" textAnchor="middle" className="text-[10px] font-mono fill-current opacity-50">;</text>
        </svg>
        <span className="text-[11px] text-slate-500 dark:text-slate-400">
          Right hand
          {activeFinger && FINGER_INFO[activeFinger].hand === 'right'
            ? ` · ${FINGER_INFO[activeFinger].label.replace('Right ', '')}`
            : shiftFinger && FINGER_INFO[shiftFinger].hand === 'right'
              ? ' · Hold Shift'
              : ''}
        </span>
      </div>
    </div>
  );
}
