import { expect, test } from 'vitest';
import { VOICE_SAMPLES } from './voice-samples';
import { SIGNATURE_VOICES } from './tts-core';

test('each selectable voice has a previously saved audio sample', () => {
  expect(VOICE_SAMPLES.map(sample => sample.id).sort()).toEqual([
    'Zubenelgenubi', 'Charon', 'Sulafat', 'Erinome', 'Puck', 'Aoede',
    ...SIGNATURE_VOICES.map(voice => `signature:${voice.id}`),
  ].sort());
  for (const sample of VOICE_SAMPLES) {
    expect(new URL(sample.url, 'https://tayto.lovable.app').pathname).toMatch(/^\/__l5e\/assets-v1\/[^/]+\/[^/]+\.wav$/);
  }
});