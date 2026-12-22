import { expect, test } from 'vitest';
import { resolveAssetUrl } from './asset-url';

test('Lovable continues serving its own saved assets', () => {
  expect(resolveAssetUrl('/__l5e/assets-v1/sample/voice.wav', '')).toBe('/__l5e/assets-v1/sample/voice.wav');
});
test('external hosting resolves images and samples against the configured origin', () => {
  for (const file of ['logo.png', 'voice.wav']) {
    expect(resolveAssetUrl(`/__l5e/assets-v1/sample/${file}`, 'https://tayto.lovable.app/')).toBe(`https://tayto.lovable.app/__l5e/assets-v1/sample/${file}`);
  }
});
test('does not rewrite other assets or accept an insecure origin', () => {
  expect(resolveAssetUrl('/favicon.png', 'https://tayto.lovable.app')).toBe('/favicon.png');
  expect(resolveAssetUrl('https://example.com/voice.wav', 'https://tayto.lovable.app')).toBe('https://example.com/voice.wav');
  expect(() => resolveAssetUrl('/__l5e/assets-v1/sample/voice.wav', 'http://example.com')).toThrow('HTTPS');
});