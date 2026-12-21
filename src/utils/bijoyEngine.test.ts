import test from 'node:test';
import assert from 'node:assert/strict';
import { compilePassage, convertBijoyKeysToUnicode, normalizeBangla } from './bijoyEngine';

test('convertBijoyKeysToUnicode handles independent vowels via g-link and direct keys', () => {
  assert.equal(convertBijoyKeysToUnicode('F'), 'অ');
  assert.equal(convertBijoyKeysToUnicode('gf'), 'আ');
  assert.equal(convertBijoyKeysToUnicode('gd'), 'ই');
  assert.equal(convertBijoyKeysToUnicode('gD'), 'ঈ');
  assert.equal(convertBijoyKeysToUnicode('gs'), 'উ');
  assert.equal(convertBijoyKeysToUnicode('gS'), 'ঊ');
  assert.equal(convertBijoyKeysToUnicode('ga'), 'ঋ');
  assert.equal(convertBijoyKeysToUnicode('gc'), 'এ');
  assert.equal(convertBijoyKeysToUnicode('gC'), 'ঐ');
  assert.equal(convertBijoyKeysToUnicode('x'), 'ও');
  assert.equal(convertBijoyKeysToUnicode('gX'), 'ঔ');
});

test('convertBijoyKeysToUnicode handles pre-kars, split-kars, conjuncts, fala, and reph', () => {
  assert.equal(convertBijoyKeysToUnicode('dj'), 'কি');
  assert.equal(convertBijoyKeysToUnicode('jD'), 'কী');
  assert.equal(convertBijoyKeysToUnicode('js'), 'কু');
  assert.equal(convertBijoyKeysToUnicode('jS'), 'কূ');
  assert.equal(convertBijoyKeysToUnicode('cj'), 'কে');
  assert.equal(convertBijoyKeysToUnicode('Cj'), 'কৈ');
  assert.equal(convertBijoyKeysToUnicode('cjf'), 'কো');
  assert.equal(convertBijoyKeysToUnicode('cjX'), 'কৌ');
  assert.equal(convertBijoyKeysToUnicode('jgN'), 'ক্ষ');
  assert.equal(convertBijoyKeysToUnicode('ugI'), 'জ্ঞ');
  assert.equal(convertBijoyKeysToUnicode('jz'), 'ক্র');
  assert.equal(convertBijoyKeysToUnicode('jZ'), 'ক্য');
  assert.equal(convertBijoyKeysToUnicode('mA'), 'র্ম');
  assert.equal(convertBijoyKeysToUnicode('hfQVfclM'), 'বাংলাদেশ');
  assert.equal(convertBijoyKeysToUnicode('G'), '।');
  assert.equal(convertBijoyKeysToUnicode('$'), '৳');
  assert.equal(convertBijoyKeysToUnicode('\\'), 'ৎ');
  assert.equal(convertBijoyKeysToUnicode('|'), 'ঃ');
  assert.equal(convertBijoyKeysToUnicode('&'), 'ঁ');
});

test('compilePassage decomposes Bangla words into exact Bijoy keystrokes that round-trip', () => {
  const sample = 'বাংলাদেশ আমি সরকারি কাজ করি।';
  const { steps } = compilePassage(sample, 'bn');
  const keys = steps.map((s) => s.key).join('');
  assert.equal(convertBijoyKeysToUnicode(keys), normalizeBangla(sample));
});

test('compilePassage handles conjuncts, split kars, reph, and pre-kars round-trip', () => {
  const words = 'শিক্ষা বিজ্ঞান কর্ম কম্পিউটার অফিস সরকারি';
  const { steps } = compilePassage(words, 'bn');
  const keys = steps.map((s) => s.key).join('');
  assert.equal(convertBijoyKeysToUnicode(keys), normalizeBangla(words));
});

test('compilePassage handles English 1:1 mapping cleanly', () => {
  const text = 'Office 2026!';
  const { tokens, steps } = compilePassage(text, 'en');
  assert.equal(tokens.length, text.length);
  assert.equal(steps.map((s) => s.key).join(''), text);
  assert.equal(steps[0].shift, true);
  assert.equal(steps[6].code, 'Space');
});
