import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SOUND_PROFILE_LIST,
  classifyMechanicalKey,
  getKeySoundParams,
  keyCodePitchOffset,
} from './sound.ts';

test('classifyMechanicalKey distinguishes space, backspace, enter, and normal keys', () => {
  assert.equal(classifyMechanicalKey('Space'), 'space');
  assert.equal(classifyMechanicalKey(' '), 'space');
  assert.equal(classifyMechanicalKey('Backspace'), 'backspace');
  assert.equal(classifyMechanicalKey('Enter'), 'enter');
  assert.equal(classifyMechanicalKey('KeyF'), 'char');
  assert.equal(classifyMechanicalKey('Digit4'), 'char');
  assert.equal(classifyMechanicalKey(''), 'char');
});

test('keyCodePitchOffset is deterministic and stays within [-1, 1]', () => {
  const a1 = keyCodePitchOffset('KeyA');
  const a2 = keyCodePitchOffset('KeyA');
  const z = keyCodePitchOffset('KeyZ');
  assert.equal(a1, a2);
  assert.ok(a1 >= -1 && a1 <= 1);
  assert.ok(z >= -1 && z <= 1);
  assert.notEqual(a1, z);
  assert.equal(keyCodePitchOffset(''), 0);
});

test('getKeySoundParams gives distinct frequency profiles for tactile, clicky, and thocky', () => {
  const tactile = getKeySoundParams('tactile', 'char', false);
  const clicky = getKeySoundParams('clicky', 'char', false);
  const thocky = getKeySoundParams('thocky', 'char', false);

  assert.equal(SOUND_PROFILE_LIST.length, 3);
  assert.ok(clicky.clickGain > tactile.clickGain);
  assert.ok(tactile.clickGain > thocky.clickGain);
  assert.ok(clicky.noiseFilterFreq > tactile.noiseFilterFreq);
  assert.ok(tactile.noiseFilterFreq > thocky.noiseFilterFreq);
  assert.ok(thocky.bodyStartFreq < tactile.bodyStartFreq);
  assert.ok(tactile.bodyStartFreq < clicky.bodyStartFreq);
  assert.ok(thocky.bodyGain > clicky.bodyGain);
});

test('spacebar sounds deeper and longer than character keys across profiles', () => {
  for (const profile of ['tactile', 'clicky', 'thocky'] as const) {
    const charParams = getKeySoundParams(profile, 'char', false);
    const spaceParams = getKeySoundParams(profile, 'space', false);
    assert.ok(spaceParams.bodyStartFreq < charParams.bodyStartFreq);
    assert.ok(spaceParams.noiseFilterFreq < charParams.noiseFilterFreq);
    assert.ok(spaceParams.bodyDuration > charParams.bodyDuration);
  }
});

test('error keystrokes add a subtle low error tone and dampen filter frequency', () => {
  const ok = getKeySoundParams('tactile', 'char', false);
  const err = getKeySoundParams('tactile', 'char', true);
  assert.equal(ok.errorToneGain, 0);
  assert.ok(err.errorToneGain > 0);
  assert.ok(err.noiseFilterFreq < ok.noiseFilterFreq);
  assert.ok(err.bodyStartFreq <= ok.bodyStartFreq);
});

test('backspace has softer click transient than standard char press', () => {
  const charParams = getKeySoundParams('clicky', 'char', false);
  const bsParams = getKeySoundParams('clicky', 'backspace', false);
  assert.ok(bsParams.clickGain < charParams.clickGain);
  assert.ok(bsParams.noiseGain < charParams.noiseGain);
});
