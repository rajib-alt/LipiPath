import type { FingerId, KeyDef } from '../types';

export interface FingerInfo {
  id: FingerId;
  label: string;
  hand: 'left' | 'right';
  /** Subtle neutral-safe accent used for key zone tint & SVG highlight */
  zoneClass: string;
  zoneBgLight: string;
  zoneBgDark: string;
  accentHex: string;
}

export const FINGER_INFO: Record<FingerId, FingerInfo> = {
  'left-pinky': {
    id: 'left-pinky',
    label: 'Left Pinky',
    hand: 'left',
    zoneClass: 'border-b-2 border-b-rose-400/70 dark:border-b-rose-400/60',
    zoneBgLight: '#FFF1F2',
    zoneBgDark: '#26181C',
    accentHex: '#E11D48',
  },
  'left-ring': {
    id: 'left-ring',
    label: 'Left Ring',
    hand: 'left',
    zoneClass: 'border-b-2 border-b-amber-400/80 dark:border-b-amber-400/60',
    zoneBgLight: '#FFFBEB',
    zoneBgDark: '#241F14',
    accentHex: '#D97706',
  },
  'left-middle': {
    id: 'left-middle',
    label: 'Left Middle',
    hand: 'left',
    zoneClass: 'border-b-2 border-b-emerald-400/80 dark:border-b-emerald-400/60',
    zoneBgLight: '#ECFDF5',
    zoneBgDark: '#12241F',
    accentHex: '#059669',
  },
  'left-index': {
    id: 'left-index',
    label: 'Left Index',
    hand: 'left',
    zoneClass: 'border-b-2 border-b-sky-400/80 dark:border-b-sky-400/60',
    zoneBgLight: '#F0F9FF',
    zoneBgDark: '#12212B',
    accentHex: '#0284C7',
  },
  'left-thumb': {
    id: 'left-thumb',
    label: 'Left Thumb',
    hand: 'left',
    zoneClass: 'border-b-2 border-b-teal-500/70 dark:border-b-teal-400/60',
    zoneBgLight: '#F0FDFA',
    zoneBgDark: '#102423',
    accentHex: '#0F766E',
  },
  'right-thumb': {
    id: 'right-thumb',
    label: 'Right Thumb',
    hand: 'right',
    zoneClass: 'border-b-2 border-b-teal-500/70 dark:border-b-teal-400/60',
    zoneBgLight: '#F0FDFA',
    zoneBgDark: '#102423',
    accentHex: '#0F766E',
  },
  'right-index': {
    id: 'right-index',
    label: 'Right Index',
    hand: 'right',
    zoneClass: 'border-b-2 border-b-indigo-400/80 dark:border-b-indigo-400/60',
    zoneBgLight: '#EEF2FF',
    zoneBgDark: '#171B2B',
    accentHex: '#4F46E5',
  },
  'right-middle': {
    id: 'right-middle',
    label: 'Right Middle',
    hand: 'right',
    zoneClass: 'border-b-2 border-b-emerald-400/80 dark:border-b-emerald-400/60',
    zoneBgLight: '#ECFDF5',
    zoneBgDark: '#12241F',
    accentHex: '#059669',
  },
  'right-ring': {
    id: 'right-ring',
    label: 'Right Ring',
    hand: 'right',
    zoneClass: 'border-b-2 border-b-amber-400/80 dark:border-b-amber-400/60',
    zoneBgLight: '#FFFBEB',
    zoneBgDark: '#241F14',
    accentHex: '#D97706',
  },
  'right-pinky': {
    id: 'right-pinky',
    label: 'Right Pinky',
    hand: 'right',
    zoneClass: 'border-b-2 border-b-rose-400/70 dark:border-b-rose-400/60',
    zoneBgLight: '#FFF1F2',
    zoneBgDark: '#26181C',
    accentHex: '#E11D48',
  },
};

export const KEYBOARD_ROWS: KeyDef[][] = [
  // Row 0: Numbers
  [
    { code: 'Backquote', en: '`', enShift: '~', bn: '`', bnShift: '~', finger: 'left-pinky' },
    { code: 'Digit1', en: '1', enShift: '!', bn: '১', bnShift: '!', finger: 'left-pinky' },
    { code: 'Digit2', en: '2', enShift: '@', bn: '২', bnShift: '@', finger: 'left-ring' },
    { code: 'Digit3', en: '3', enShift: '#', bn: '৩', bnShift: '#', finger: 'left-middle' },
    { code: 'Digit4', en: '4', enShift: '$', bn: '৪', bnShift: '৳', finger: 'left-index' },
    { code: 'Digit5', en: '5', enShift: '%', bn: '৫', bnShift: '%', finger: 'left-index' },
    { code: 'Digit6', en: '6', enShift: '^', bn: '৬', bnShift: '^', finger: 'right-index' },
    { code: 'Digit7', en: '7', enShift: '&', bn: '৭', bnShift: 'ঁ', finger: 'right-index' },
    { code: 'Digit8', en: '8', enShift: '*', bn: '৮', bnShift: '*', finger: 'right-middle' },
    { code: 'Digit9', en: '9', enShift: '(', bn: '৯', bnShift: '(', finger: 'right-ring' },
    { code: 'Digit0', en: '0', enShift: ')', bn: '০', bnShift: ')', finger: 'right-pinky' },
    { code: 'Minus', en: '-', enShift: '_', bn: '-', bnShift: '_', finger: 'right-pinky' },
    { code: 'Equal', en: '=', enShift: '+', bn: '=', bnShift: '+', finger: 'right-pinky' },
    { code: 'Backspace', en: '⌫', enShift: '⌫', bn: '⌫', bnShift: '⌫', finger: 'right-pinky', width: 1.85, isSpecial: true },
  ],
  // Row 1: Top QWERTY
  [
    { code: 'Tab', en: 'Tab', enShift: 'Tab', bn: 'Tab', bnShift: 'Tab', finger: 'left-pinky', width: 1.45, isSpecial: true },
    { code: 'KeyQ', en: 'q', enShift: 'Q', bn: 'ঙ', bnShift: 'ং', finger: 'left-pinky' },
    { code: 'KeyW', en: 'w', enShift: 'W', bn: 'য', bnShift: 'য়', finger: 'left-ring' },
    { code: 'KeyE', en: 'e', enShift: 'E', bn: 'ড', bnShift: 'ঢ', finger: 'left-middle' },
    { code: 'KeyR', en: 'r', enShift: 'R', bn: 'প', bnShift: 'ফ', finger: 'left-index' },
    { code: 'KeyT', en: 't', enShift: 'T', bn: 'ট', bnShift: 'ঠ', finger: 'left-index' },
    { code: 'KeyY', en: 'y', enShift: 'Y', bn: 'চ', bnShift: 'ছ', finger: 'right-index' },
    { code: 'KeyU', en: 'u', enShift: 'U', bn: 'জ', bnShift: 'ঝ', finger: 'right-index' },
    { code: 'KeyI', en: 'i', enShift: 'I', bn: 'হ', bnShift: 'ঞ', finger: 'right-middle' },
    { code: 'KeyO', en: 'o', enShift: 'O', bn: 'গ', bnShift: 'ঘ', finger: 'right-ring' },
    { code: 'KeyP', en: 'p', enShift: 'P', bn: 'ড়', bnShift: 'ঢ়', finger: 'right-pinky' },
    { code: 'BracketLeft', en: '[', enShift: '{', bn: '[', bnShift: '{', finger: 'right-pinky' },
    { code: 'BracketRight', en: ']', enShift: '}', bn: ']', bnShift: '}', finger: 'right-pinky' },
    { code: 'Backslash', en: '\\', enShift: '|', bn: 'ৎ', bnShift: 'ঃ', finger: 'right-pinky', width: 1.4 },
  ],
  // Row 2: Home Row
  [
    { code: 'CapsLock', en: 'Caps', enShift: 'Caps', bn: 'Caps', bnShift: 'Caps', finger: 'left-pinky', width: 1.75, isSpecial: true },
    { code: 'KeyA', en: 'a', enShift: 'A', bn: 'ৃ', bnShift: 'র্', finger: 'left-pinky' },
    { code: 'KeyS', en: 's', enShift: 'S', bn: 'ু', bnShift: 'ূ', finger: 'left-ring' },
    { code: 'KeyD', en: 'd', enShift: 'D', bn: 'ি', bnShift: 'ী', finger: 'left-middle' },
    { code: 'KeyF', en: 'f', enShift: 'F', bn: 'া', bnShift: 'অ', finger: 'left-index', isHomeBump: true },
    { code: 'KeyG', en: 'g', enShift: 'G', bn: '্', bnShift: '।', finger: 'left-index' },
    { code: 'KeyH', en: 'h', enShift: 'H', bn: 'ব', bnShift: 'ভ', finger: 'right-index' },
    { code: 'KeyJ', en: 'j', enShift: 'J', bn: 'ক', bnShift: 'খ', finger: 'right-index', isHomeBump: true },
    { code: 'KeyK', en: 'k', enShift: 'K', bn: 'ত', bnShift: 'থ', finger: 'right-middle' },
    { code: 'KeyL', en: 'l', enShift: 'L', bn: 'দ', bnShift: 'ধ', finger: 'right-ring' },
    { code: 'Semicolon', en: ';', enShift: ':', bn: ';', bnShift: ':', finger: 'right-pinky' },
    { code: 'Quote', en: "'", enShift: '"', bn: "'", bnShift: '"', finger: 'right-pinky' },
    { code: 'Enter', en: 'Enter', enShift: 'Enter', bn: 'Enter', bnShift: 'Enter', finger: 'right-pinky', width: 2.1, isSpecial: true },
  ],
  // Row 3: Bottom Row
  [
    { code: 'ShiftLeft', en: 'Shift', enShift: 'Shift', bn: 'Shift', bnShift: 'Shift', finger: 'left-pinky', width: 2.25, isSpecial: true },
    { code: 'KeyZ', en: 'z', enShift: 'Z', bn: '্র', bnShift: '্য', finger: 'left-pinky' },
    { code: 'KeyX', en: 'x', enShift: 'X', bn: 'ও', bnShift: 'ৌ', finger: 'left-ring' },
    { code: 'KeyC', en: 'c', enShift: 'C', bn: 'ে', bnShift: 'ৈ', finger: 'left-middle' },
    { code: 'KeyV', en: 'v', enShift: 'V', bn: 'র', bnShift: 'ল', finger: 'left-index' },
    { code: 'KeyB', en: 'b', enShift: 'B', bn: 'ন', bnShift: 'ণ', finger: 'left-index' },
    { code: 'KeyN', en: 'n', enShift: 'N', bn: 'স', bnShift: 'ষ', finger: 'right-index' },
    { code: 'KeyM', en: 'm', enShift: 'M', bn: 'ম', bnShift: 'শ', finger: 'right-index' },
    { code: 'Comma', en: ',', enShift: '<', bn: ',', bnShift: '<', finger: 'right-middle' },
    { code: 'Period', en: '.', enShift: '>', bn: '.', bnShift: '>', finger: 'right-ring' },
    { code: 'Slash', en: '/', enShift: '?', bn: '/', bnShift: '?', finger: 'right-pinky' },
    { code: 'ShiftRight', en: 'Shift', enShift: 'Shift', bn: 'Shift', bnShift: 'Shift', finger: 'right-pinky', width: 2.6, isSpecial: true },
  ],
  // Row 4: Spacebar Row
  [
    { code: 'ControlLeft', en: 'Ctrl', enShift: 'Ctrl', bn: 'Ctrl', bnShift: 'Ctrl', finger: 'left-pinky', width: 1.4, isSpecial: true },
    { code: 'AltLeft', en: 'Alt', enShift: 'Alt', bn: 'Alt', bnShift: 'Alt', finger: 'left-thumb', width: 1.4, isSpecial: true },
    { code: 'Space', en: 'Space', enShift: 'Space', bn: 'Space', bnShift: 'Space', finger: 'right-thumb', width: 6.4, isSpecial: true },
    { code: 'AltRight', en: 'Alt', enShift: 'Alt', bn: 'Alt', bnShift: 'Alt', finger: 'right-thumb', width: 1.4, isSpecial: true },
    { code: 'ControlRight', en: 'Ctrl', enShift: 'Ctrl', bn: 'Ctrl', bnShift: 'Ctrl', finger: 'right-pinky', width: 1.4, isSpecial: true },
  ],
];

export const KEY_BY_CODE: Map<string, KeyDef> = new Map(
  KEYBOARD_ROWS.flat().map((k) => [k.code, k])
);

export const CHAR_TO_KEYDEF: Map<string, { def: KeyDef; shift: boolean }> = (() => {
  const map = new Map<string, { def: KeyDef; shift: boolean }>();
  for (const row of KEYBOARD_ROWS) {
    for (const def of row) {
      if (def.isSpecial && def.code !== 'Space') continue;
      if (def.code === 'Space') {
        map.set(' ', { def, shift: false });
        continue;
      }
      map.set(def.en, { def, shift: false });
      map.set(def.enShift, { def, shift: true });
    }
  }
  return map;
})();

export function getShiftSideForFinger(finger: FingerId): 'ShiftLeft' | 'ShiftRight' {
  // Opposite hand presses Shift for proper ergonomic touch typing
  return FINGER_INFO[finger].hand === 'left' ? 'ShiftRight' : 'ShiftLeft';
}
