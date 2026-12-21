import type { KeyStep, Language, PassageToken } from '../types';
import { CHAR_TO_KEYDEF } from './keyboardMap';

/**
 * Authentic Bijoy Bayanno (Unicode-compatible) fixed key mapping.
 * Used both for:
 *  1) Converting physical English QWERTY keypresses to Bangla in real-time (zero software needed)
 *  2) Decomposing Bangla target passages into step-by-step physical keystroke guides
 */

export const BIJOY_KEY_MAP: Record<string, string> = {
  // Consonants
  q: 'ঙ', Q: 'ং',
  w: 'য', W: 'য়',
  e: 'ড', E: 'ঢ',
  r: 'প', R: 'ফ',
  t: 'ট', T: 'ঠ',
  y: 'চ', Y: 'ছ',
  u: 'জ', U: 'ঝ',
  i: 'হ', I: 'ঞ',
  o: 'গ', O: 'ঘ',
  p: 'ড়', P: 'ঢ়',

  h: 'ব', H: 'ভ',
  j: 'ক', J: 'খ',
  k: 'ত', K: 'থ',
  l: 'দ', L: 'ধ',

  v: 'র', V: 'ল',
  b: 'ন', B: 'ণ',
  n: 'স', N: 'ষ',
  m: 'ম', M: 'শ',

  // Vowels, Kar signs, Modifiers
  a: 'ৃ', A: 'র্',
  s: 'ু', S: 'ূ',
  d: 'ি', D: 'ী',
  f: 'া', F: 'অ',
  g: '্', G: '।',

  z: '্র', Z: '্য',
  x: 'ও', X: 'ৌ',
  c: 'ে', C: 'ৈ',

  // Special Bangla signs
  '\\': 'ৎ',
  '|': 'ঃ',
  '&': 'ঁ',
  '$': '৳',

  // Digits
  '0': '০',
  '1': '১',
  '2': '২',
  '3': '৩',
  '4': '৪',
  '5': '৫',
  '6': '৬',
  '7': '৭',
  '8': '৮',
  '9': '৯',

  // Common punctuation
  ' ': ' ',
  ',': ',',
  '.': '.',
  ';': ';',
  ':': ':',
  "'": "'",
  '"': '"',
  '-': '-',
  '_': '_',
  '(': '(',
  ')': ')',
  '/': '/',
  '?': '?',
  '!': '!',
  '=': '=',
  '+': '+',
  '%': '%',
};

/** Independent vowels constructed by pressing `g` (link) + vowel kar key */
export const LINK_TO_VOWEL: Record<string, string> = {
  f: 'আ',
  d: 'ই',
  D: 'ঈ',
  s: 'উ',
  S: 'ঊ',
  a: 'ঋ',
  c: 'এ',
  C: 'ঐ',
  X: 'ঔ',
};

/** Reverse lookup: independent vowel -> Bijoy key sequence */
const VOWEL_TO_KEYS: Record<string, Array<{ key: string; note?: string }>> = {
  'অ': [{ key: 'F', note: 'Shift + F' }],
  'আ': [{ key: 'g', note: 'Link + F' }, { key: 'f', note: 'Completes আ' }],
  'ই': [{ key: 'g', note: 'Link + D' }, { key: 'd', note: 'Completes ই' }],
  'ঈ': [{ key: 'g', note: 'Link + Shift+D' }, { key: 'D', note: 'Completes ঈ' }],
  'উ': [{ key: 'g', note: 'Link + S' }, { key: 's', note: 'Completes উ' }],
  'ঊ': [{ key: 'g', note: 'Link + Shift+S' }, { key: 'S', note: 'Completes ঊ' }],
  'ঋ': [{ key: 'g', note: 'Link + A' }, { key: 'a', note: 'Completes ঋ' }],
  'এ': [{ key: 'g', note: 'Link + C' }, { key: 'c', note: 'Completes এ' }],
  'ঐ': [{ key: 'g', note: 'Link + Shift+C' }, { key: 'C', note: 'Completes ঐ' }],
  'ও': [{ key: 'x', note: 'Direct key X' }],
  'ঔ': [{ key: 'g', note: 'Link + Shift+X' }, { key: 'X', note: 'Completes ঔ' }],
};

/** Single Bangla consonant / sign -> Bijoy physical key */
const CHAR_TO_BIJOY_KEY: Record<string, string> = {
  // Normalized NFC/NFD safe variants for য়, ড়, ঢ়
  'ঙ': 'q', 'ং': 'Q',
  'য': 'w', 'য়': 'W', 'য়': 'W',
  'ড': 'e', 'ঢ': 'E',
  'প': 'r', 'ফ': 'R',
  'ট': 't', 'ঠ': 'T',
  'চ': 'y', 'ছ': 'Y',
  'জ': 'u', 'ঝ': 'U',
  'হ': 'i', 'ঞ': 'I',
  'গ': 'o', 'ঘ': 'O',
  'ড়': 'p', 'ড়': 'p', 'ঢ়': 'P', 'ঢ়': 'P',

  'ব': 'h', 'ভ': 'H',
  'ক': 'j', 'খ': 'J',
  'ত': 'k', 'থ': 'K',
  'দ': 'l', 'ধ': 'L',

  'র': 'v', 'ল': 'V',
  'ন': 'b', 'ণ': 'B',
  'স': 'n', 'ষ': 'N',
  'ম': 'm', 'শ': 'M',

  'ৃ': 'a',
  'ু': 's', 'ূ': 'S',
  'ি': 'd', 'ী': 'D',
  'া': 'f',
  '্': 'g', '।': 'G',
  'ে': 'c', 'ৈ': 'C',
  'ৌ': 'X',

  'ৎ': '\\',
  'ঃ': '|',
  'ঁ': '&',
  '৳': '$',

  '০': '0', '১': '1', '২': '2', '৩': '3', '৪': '4',
  '৫': '5', '৬': '6', '৭': '7', '৮': '8', '৯': '9',
};

const BANGLA_CONSONANTS = new Set([
  'ক', 'খ', 'গ', 'ঘ', 'ঙ',
  'চ', 'ছ', 'জ', 'ঝ', 'ঞ',
  'ট', 'ঠ', 'ড', 'ঢ', 'ণ',
  'ত', 'থ', 'দ', 'ধ', 'ন',
  'প', 'ফ', 'ব', 'ভ', 'ম',
  'য', 'র', 'ল', 'শ', 'ষ', 'স', 'হ',
  'ড়', 'ঢ়', 'য়', 'ড়', 'ঢ়', 'য়',
]);

const HASANTA = '\u09CD';
const NUKTA = '\u09BC';
const PRE_KARS = new Set(['ি', 'ৈ', 'ে']); // Typed BEFORE the consonant cluster in Bijoy!
const SPLIT_KARS: Record<string, { pre: string; post: string }> = {
  'ো': { pre: 'ে', post: 'া' }, // c + consonant + f
  'ৌ': { pre: 'ে', post: 'ৌ' }, // c + consonant + X
};
const POST_KARS = new Set(['া', 'ী', 'ু', 'ূ', 'ৃ']);
const POST_SIGNS = new Set(['ঁ', 'ং', 'ঃ']);

/** Normalize composed/decomposed nukta letters so য+় -> য়, ড+় -> ড়, ঢ+় -> ঢ় */
export function normalizeBangla(text: string): string {
  return text
    .replace(/\u09AF\u09BC/g, 'য়')
    .replace(/\u09DF/g, 'য়')
    .replace(/\u09A1\u09BC/g, 'ড়')
    .replace(/\u09DC/g, 'ড়')
    .replace(/\u09A2\u09BC/g, 'ঢ়')
    .replace(/\u09DD/g, 'ঢ়')
    .replace(/\u200C|\u200D/g, '') // Strip invisible ZWNJ/ZWJ
    .replace(/\r\n/g, ' ')
    .replace(/\n/g, ' ')
    .replace(/\s+/g, ' ');
}

function isConsonant(ch: string): boolean {
  return BANGLA_CONSONANTS.has(ch);
}

/**
 * Splits a normalized Bangla word or string into visual grapheme/syllable chunks
 * that match how a typist enters them in Bijoy (handling conjuncts, pre-kars, reph,
 * rofala, jofala, and split kars ো / ৌ).
 */
interface RawStep {
  key: string;
  bijoyGlyph: string;
  note?: string;
}

function makeKeyStep(raw: RawStep, tokenIndex: number): KeyStep {
  const mapped = CHAR_TO_KEYDEF.get(raw.key);
  if (mapped) {
    return {
      key: raw.key,
      code: mapped.def.code,
      shift: mapped.shift,
      keyLabel: mapped.def.code === 'Space' ? 'Space' : mapped.def.enShift,
      bijoyGlyph: raw.bijoyGlyph,
      tokenIndex,
      note: raw.note,
    };
  }
  return {
    key: raw.key,
    code: raw.key === ' ' ? 'Space' : '',
    shift: raw.key !== raw.key.toLowerCase(),
    keyLabel: raw.key === ' ' ? 'Space' : raw.key.toUpperCase(),
    bijoyGlyph: raw.bijoyGlyph,
    tokenIndex,
    note: raw.note,
  };
}

/**
 * Parses a consonant cluster starting at index `i` inside normalized `chars[]`.
 * Returns the cluster text, whether it starts with reph (র্), its body key steps,
 * and the new index after any attached kar/signs.
 */
function parseBanglaSyllable(chars: string[], start: number): {
  end: number;
  text: string;
  rawSteps: RawStep[];
} {
  let i = start;
  const n = chars.length;

  // Check if starts with reph: র + ্ + consonant (not ZWNJ)
  let hasReph = false;
  if (chars[i] === 'র' && chars[i + 1] === HASANTA && i + 2 < n && isConsonant(chars[i + 2])) {
    hasReph = true;
    i += 2;
  }

  // Parse base consonant + conjunct chain (C + ্ + C ...)
  const bodySteps: RawStep[] = [];
  if (i < n && isConsonant(chars[i])) {
    const first = chars[i];
    const fk = CHAR_TO_BIJOY_KEY[first];
    bodySteps.push({ key: fk ?? first, bijoyGlyph: first });
    i += 1;

    while (i + 1 < n && chars[i] === HASANTA && isConsonant(chars[i + 1])) {
      const nextC = chars[i + 1];
      if (nextC === 'র') {
        // Rofala (্র) -> z key in Bijoy
        bodySteps.push({ key: 'z', bijoyGlyph: '্র', note: 'Rofala (Z)' });
        i += 2;
      } else if (nextC === 'য') {
        // Jofala (্য) -> Shift+Z key in Bijoy
        bodySteps.push({ key: 'Z', bijoyGlyph: '্য', note: 'Jofala (Shift+Z)' });
        i += 2;
      } else {
        bodySteps.push({ key: 'g', bijoyGlyph: '্', note: 'Link (G)' });
        const nk = CHAR_TO_BIJOY_KEY[nextC];
        bodySteps.push({ key: nk ?? nextC, bijoyGlyph: nextC, note: 'Conjunct' });
        i += 2;
      }
    }

    // Trailing standalone hasanta (e.g., lesson drills like ক্)
    if (i < n && chars[i] === HASANTA && (i + 1 >= n || !isConsonant(chars[i + 1]))) {
      bodySteps.push({ key: 'g', bijoyGlyph: '্', note: 'Hasanta (G)' });
      i += 1;
    }
  }

  // Parse optional vowel kar sign
  let preKarStep: RawStep | null = null;
  const postKarSteps: RawStep[] = [];

  if (i < n) {
    const ch = chars[i];
    if (PRE_KARS.has(ch)) {
      const pk = CHAR_TO_BIJOY_KEY[ch];
      preKarStep = { key: pk, bijoyGlyph: ch, note: 'Pre-kar (type before consonant)' };
      i += 1;
    } else if (ch in SPLIT_KARS) {
      const split = SPLIT_KARS[ch];
      const preKey = CHAR_TO_BIJOY_KEY[split.pre];
      const postKey = CHAR_TO_BIJOY_KEY[split.post];
      preKarStep = { key: preKey, bijoyGlyph: split.pre, note: 'First part of ' + ch + ' (C)' };
      postKarSteps.push({
        key: postKey,
        bijoyGlyph: split.post,
        note: ch === 'ো' ? 'Completes ো (F)' : 'Completes ৌ (Shift+X)',
      });
      i += 1;
    } else if (POST_KARS.has(ch)) {
      const pk = CHAR_TO_BIJOY_KEY[ch];
      postKarSteps.push({ key: pk, bijoyGlyph: ch });
      i += 1;
    }
  }

  // Optional trailing anusvara / chandrabindu / visarga
  const signSteps: RawStep[] = [];
  while (i < n && POST_SIGNS.has(chars[i])) {
    const sk = CHAR_TO_BIJOY_KEY[chars[i]];
    signSteps.push({ key: sk, bijoyGlyph: chars[i] });
    i += 1;
  }

  // Assemble authentic Bijoy typing order:
  // [pre-kar] + [consonant/conjunct body] + [reph Shift+A] + [post-kar] + [signs]
  // Note: in Bijoy Classic Unicode, Reph (A) is typed AFTER the consonant (before post-kar)
  const rawSteps: RawStep[] = [];
  if (preKarStep) rawSteps.push(preKarStep);
  rawSteps.push(...bodySteps);
  if (hasReph) rawSteps.push({ key: 'A', bijoyGlyph: 'র্', note: 'Reph (Shift+A after letter)' });
  rawSteps.push(...postKarSteps);
  rawSteps.push(...signSteps);

  return {
    end: i,
    text: chars.slice(start, i).join(''),
    rawSteps,
  };
}

/**
 * Splits text into grapheme array safely keeping nukta-composed letters (ড়, ঢ়, য়) as single units.
 */
function toNormalizedChars(text: string): string[] {
  const norm = normalizeBangla(text);
  const raw = Array.from(norm);
  const out: string[] = [];
  for (let i = 0; i < raw.length; i++) {
    if (i + 1 < raw.length && raw[i + 1] === NUKTA) {
      out.push(normalizeBangla(raw[i] + raw[i + 1]));
      i += 1;
    } else {
      out.push(raw[i]);
    }
  }
  return out;
}

/**
 * Compiles any Bangla or English passage into display tokens + exact physical key steps.
 */
export function compilePassage(
  text: string,
  language: Language
): { tokens: PassageToken[]; steps: KeyStep[] } {
  const cleanText = text.replace(/\r\n/g, ' ').replace(/\n/g, ' ').replace(/\s+/g, ' ').trim();
  const tokens: PassageToken[] = [];
  const steps: KeyStep[] = [];

  if (language === 'en') {
    const chars = Array.from(cleanText);
    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i];
      const stepStart = steps.length;
      const keyLabel = ch === ' ' ? 'Space' : ch;
      steps.push(makeKeyStep({ key: ch, bijoyGlyph: keyLabel }, tokens.length));
      tokens.push({
        text: ch,
        isSpace: ch === ' ',
        stepStart,
        stepEnd: steps.length,
      });
    }
    return { tokens, steps };
  }

  // Bangla (Bijoy Bayanno decomposition)
  const chars = toNormalizedChars(cleanText);
  let i = 0;
  while (i < chars.length) {
    const ch = chars[i];
    const stepStart = steps.length;

    if (ch === ' ') {
      steps.push(makeKeyStep({ key: ' ', bijoyGlyph: 'Space' }, tokens.length));
      tokens.push({ text: ' ', isSpace: true, stepStart, stepEnd: steps.length });
      i += 1;
      continue;
    }

    if (ch in VOWEL_TO_KEYS) {
      const seq = VOWEL_TO_KEYS[ch];
      for (const s of seq) {
        steps.push(makeKeyStep({ key: s.key, bijoyGlyph: BIJOY_KEY_MAP[s.key] ?? ch, note: s.note }, tokens.length));
      }
      tokens.push({ text: ch, isSpace: false, stepStart, stepEnd: steps.length });
      i += 1;
      continue;
    }

    if (isConsonant(ch)) {
      const syl = parseBanglaSyllable(chars, i);
      for (const s of syl.rawSteps) {
        steps.push(makeKeyStep(s, tokens.length));
      }
      tokens.push({
        text: syl.text,
        isSpace: false,
        stepStart,
        stepEnd: steps.length,
      });
      i = syl.end;
      continue;
    }

    // Standalone kar sign (for beginner drills like "া ি ু ৃ ্") or punctuation/digits
    const mappedKey = CHAR_TO_BIJOY_KEY[ch];
    if (mappedKey) {
      steps.push(makeKeyStep({ key: mappedKey, bijoyGlyph: ch }, tokens.length));
    } else {
      steps.push(makeKeyStep({ key: ch, bijoyGlyph: ch }, tokens.length));
    }
    tokens.push({ text: ch, isSpace: false, stepStart, stepEnd: steps.length });
    i += 1;
  }

  return { tokens, steps };
}

/**
 * Converts a sequence of raw physical Bijoy ASCII keys into live readable Unicode Bangla text.
 * Supports:
 *  - Independent vowels via `g` + kar (`gf`->আ, `gd`->ই, `gD`->ঈ, `gs`->উ, `gS`->ঊ, `ga`->ঋ, `gc`->এ, `gC`->ঐ, `gX`->ঔ)
 *  - Pre-kar reordering (`dj` -> কি, `Dj` -> কী, `cj` -> কে, `Cj` -> কৈ)
 *  - Split kars (`cjf` -> কো, `cjX` -> কৌ)
 *  - Reph placement (`hAf` -> র্বা? wait: `v`+`g`+`m` or `m`+`A` -> র্ম)
 *  - Rofala (`z` -> ্র) and Jofala (`Z` -> ্য)
 *  - Full conjuncts (`jgN` -> ক্ষ, `ugI` -> জ্ঞ)
 */
export function convertBijoyKeysToUnicode(rawKeys: string): string {
  const keys = Array.from(rawKeys);
  const out: string[] = [];

  const getLastConsonantClusterStart = (): number => {
    let idx = out.length - 1;
    if (idx < 0) return -1;
    // Step back across consonant clusters joined by hasanta
    while (idx >= 0) {
      const ch = out[idx];
      if (isConsonant(ch)) {
        if (idx >= 2 && out[idx - 1] === HASANTA && isConsonant(out[idx - 2])) {
          idx -= 2;
        } else {
          return idx;
        }
      } else {
        return -1;
      }
    }
    return -1;
  };

  let pendingPreKar: string | null = null;
  let pendingLink = false;

  const flushPendingPreKarBeforeCluster = () => {
    // Kept until a consonant arrives, or emitted standalone if non-consonant follows
    if (pendingPreKar) {
      out.push(pendingPreKar);
      pendingPreKar = null;
    }
  };

  for (let i = 0; i < keys.length; i++) {
    const k = keys[i];

    // 1. Handle pending link (`g`) for independent vowels or conjunct joiner
    if (pendingLink) {
      pendingLink = false;
      if (k in LINK_TO_VOWEL) {
        flushPendingPreKarBeforeCluster();
        out.push(LINK_TO_VOWEL[k]);
        continue;
      }
      // Otherwise emit hasanta + handle current key normally
      out.push(HASANTA);
    }

    if (k === 'g') {
      pendingLink = true;
      continue;
    }

    // 2. Pre-kars (`d`=ি, `c`=ে, `C`=ৈ) wait to attach AFTER the upcoming consonant cluster
    if (k === 'd' || k === 'c' || k === 'C') {
      if (pendingPreKar) out.push(pendingPreKar);
      pendingPreKar = BIJOY_KEY_MAP[k];
      continue;
    }

    // 3. Reph (`A` = র্) typed after consonant moves BEFORE the consonant cluster
    if (k === 'A') {
      const start = getLastConsonantClusterStart();
      if (start >= 0) {
        out.splice(start, 0, 'র', HASANTA);
      } else {
        out.push('র', HASANTA);
      }
      const next = keys[i + 1];
      if (pendingPreKar && next !== 'g' && next !== 'z' && next !== 'Z' && next !== 'A') {
        out.push(pendingPreKar);
        pendingPreKar = null;
      }
      continue;
    }

    // 4. Rofala (`z` = ্র) and Jofala (`Z` = ্য)
    if (k === 'z' || k === 'Z') {
      out.push(HASANTA, k === 'z' ? 'র' : 'য');
      const next = keys[i + 1];
      if (pendingPreKar && next !== 'g' && next !== 'z' && next !== 'Z' && next !== 'A') {
        out.push(pendingPreKar);
        pendingPreKar = null;
      }
      continue;
    }

    // 5. Split-kar completion when `pendingPreKar === 'ে'` and consonant already pushed
    // e.g. `c` + `j` + `f` -> `ক` + `ো` (we detect when `out` ends with `ে`!)
    if ((k === 'f' || k === 'X') && out.length > 0 && out[out.length - 1] === 'ে' && !pendingPreKar) {
      out[out.length - 1] = k === 'f' ? 'ো' : 'ৌ';
      continue;
    }

    // 6. Standard mapped Bijoy character
    const mapped = BIJOY_KEY_MAP[k] ?? k;
    if (isConsonant(mapped)) {
      out.push(mapped);
      // Peek ahead: if next key is `g` (conjunct joiner) or `z`/`Z` (fala), wait before attaching pre-kar!
      const next = keys[i + 1];
      if (pendingPreKar && next !== 'g' && next !== 'z' && next !== 'Z' && next !== 'A') {
        out.push(pendingPreKar);
        pendingPreKar = null;
      }
    } else {
      // Non-consonant (space, digit, punctuation, standalone kar)
      if (pendingPreKar) {
        out.push(pendingPreKar);
        pendingPreKar = null;
      }
      out.push(mapped);
    }
  }

  if (pendingLink) out.push(HASANTA);
  if (pendingPreKar) out.push(pendingPreKar);

  return out.join('');
}

/**
 * Checks whether a physical keyboard event is a valid printable keystroke for our typing engine.
 */
export function isPrintableTypingKey(key: string): boolean {
  return key.length === 1;
}

/**
 * Returns a concise human-readable helper text describing how to press a given KeyStep.
 */
export function describeKeyStep(step: KeyStep, language: Language): string {
  if (step.code === 'Space') {
    return 'Press Space';
  }
  const base = step.shift ? `Shift + ${step.keyLabel}` : step.keyLabel;
  if (language === 'bn' && step.bijoyGlyph) {
    return `${base} → ${step.bijoyGlyph}`;
  }
  return base;
}
