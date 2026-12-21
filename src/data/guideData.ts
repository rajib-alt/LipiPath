export interface ConjunctEntry {
  conjunct: string;
  parts: string;
  keys: string;
  example: string;
}

export const COMMON_CONJUNCTS: ConjunctEntry[] = [
  { conjunct: 'ক্ষ', parts: 'ক + ্ + ষ', keys: 'J + G + Shift+N', example: 'শিক্ষা, পক্ষ, অক্ষর' },
  { conjunct: 'জ্ঞ', parts: 'জ + ্ + ঞ', keys: 'U + G + Shift+I', example: 'বিজ্ঞান, জ্ঞান, বিজ্ঞপ্তি' },
  { conjunct: 'ক্ত', parts: 'ক + ্ + ত', keys: 'J + G + K', example: 'যুক্ত, রক্ত, বক্তব্য' },
  { conjunct: 'ন্ত', parts: 'ন + ্ + ত', keys: 'B + G + K', example: 'অত্যন্ত, কিন্তু, সিদ্ধান্ত' },
  { conjunct: 'স্ত', parts: 'স + ্ + ত', keys: 'N + G + K', example: 'প্রস্তুত, বাস্তব, স্তর' },
  { conjunct: 'স্থ', parts: 'স + ্ + থ', keys: 'N + G + Shift+K', example: 'সংস্থা, ব্যবস্থা, স্থান' },
  { conjunct: 'ন্দ', parts: 'ন + ্ + দ', keys: 'B + G + L', example: 'আনন্দ, পছন্দ, নিন্দা' },
  { conjunct: 'দ্ধ', parts: 'দ + ্ + ধ', keys: 'L + G + Shift+L', example: 'বদ্ধ, বুদ্ধি, যুদ্ধ' },
  { conjunct: 'ত্র', parts: 'ত + ্র', keys: 'K + Z', example: 'মন্ত্রণালয়, পত্র, মাত্র' },
  { conjunct: 'ক্র', parts: 'ক + ্র', keys: 'J + Z', example: 'ক্রমশ, প্রক্রিয়া, চক্র' },
  { conjunct: 'প্র', parts: 'প + ্র', keys: 'R + Z', example: 'প্রশ্ন, প্রথম, প্রধান' },
  { conjunct: 'শ্য', parts: 'শ + ্য', keys: 'Shift+M + Shift+Z', example: 'আবশ্যক, দৃশ্য' },
  { conjunct: 'ক্য', parts: 'ক + ্য', keys: 'J + Shift+Z', example: 'বাক্য, ঐক্য, লক্ষ্য' },
  { conjunct: 'র্ম', parts: 'র্ + ম (reph)', keys: 'M + Shift+A', example: 'কর্ম, ধর্ম, কর্মচারী' },
  { conjunct: 'র্ত', parts: 'র্ + ত (reph)', keys: 'K + Shift+A', example: 'বর্তমান, শর্ত, কর্তৃপক্ষ' },
  { conjunct: 'স্ব', parts: 'স + ্ + ব', keys: 'N + G + H', example: 'স্বাধীন, স্বচ্ছ, স্বাক্ষর' },
  { conjunct: 'প্ত', parts: 'প + ্ + ত', keys: 'R + G + K', example: 'দপ্তর, সপ্তাহ, প্রাপ্ত' },
  { conjunct: 'ষ্ট্র', parts: 'ষ + ্ + ট + ্র', keys: 'Shift+N + G + T + Z', example: 'রাষ্ট্র, রাষ্ট্রপতি' },
  { conjunct: 'ঙ্গ', parts: 'ঙ + ্ + গ', keys: 'Q + G + O', example: 'বঙ্গ, অঙ্গ, সংযুক্ত' },
  { conjunct: 'ম্প', parts: 'ম + ্ + প', keys: 'M + G + R', example: 'কম্পিউটার, সম্পূর্ণ' },
];

export const BIJOY_CORE_RULES = [
  {
    title: 'The G Key is the Link (হসন্ত)',
    summary: 'Press G between two consonants to join them into a conjunct (e.g., ক + G + ত = ক্ত). Hold Shift+G to type the Dari (।).',
  },
  {
    title: 'Independent Vowels via G + Kar',
    summary: 'Press G followed by a vowel kar key: G+F = আ, G+D = ই, G+S = উ, G+C = এ. Exceptions: অ is Shift+F and ও is X.',
  },
  {
    title: 'Pre-kar Order (ি, ে, ৈ)',
    summary: 'Type left-side vowel signs before the consonant: D + J = কি, C + J = কে, Shift+C + J = কৈ. Right-side signs (া, ী, ু, ূ, ৃ) come after the consonant.',
  },
  {
    title: 'Split Vowels (ো and ৌ)',
    summary: 'Wrap the consonant between two keys: C + J + F = কো, and C + J + Shift+X = কৌ.',
  },
  {
    title: 'Fala & Reph Shortcuts',
    summary: 'Z adds Rofala (্র) after a letter (K+Z = ত্র). Shift+Z adds Jofala (্য). Shift+A adds Reph (র্) after the consonant (M+Shift+A = র্ম).',
  },
];

export const POSTURE_TIPS = [
  { title: 'Find the Home Row Bumps', detail: 'Feel the tiny raised ridges on F (left index) and J (right index) with your eyes closed before starting.' },
  { title: 'Curved Fingers, Neutral Wrists', detail: 'Keep fingers gently curved over ASDF and JKL;. Hover your wrists slightly off the desk edge.' },
  { title: 'Opposite-Hand Shift', detail: 'When typing a shifted letter with the right hand (like খ or ভ), hold Left Shift with your left pinky, and vice versa.' },
  { title: 'Eyes on the Passage', detail: 'Use the on-screen visual keyboard and hand diagram instead of looking down at your physical keyboard.' },
];
