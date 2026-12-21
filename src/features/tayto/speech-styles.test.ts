import { expect, test } from 'vitest';
import { deliveryGuidance, SPEECH_STYLES, STYLE_DEFAULTS } from './speech-styles';
import { buildSpeechRequest } from './tts-core';

test.each(SPEECH_STYLES)('$label provides distinct expression in both languages without changing text', preset => {
  for (const language of ['Somali', 'English'] as const) {
    const text = language === 'Somali' ? 'Subax wanaagsan. Sidee tahay?' : 'Good morning. How are you?';
    const style = deliveryGuidance(preset.id, language, 'slower', 'lower', 'expressive');
    expect(style).toContain(preset.guidance);
    expect(style).toContain(`Speak ${language} clearly`);
    expect(style).toContain('slower pace; lower pitch; expressive emotional intensity');
    expect(style.length).toBeLessThanOrEqual(300);
    expect(buildSpeechRequest(text, 'Charon', style).input[0]?.content[0]?.text).toBe(text);
    expect(buildSpeechRequest(text, 'Charon', style).input[0]?.content[0]?.annotations[0]?.style).toBe(style);
  }
});
test('all seven modes have unique vocal instructions', () => {
  expect(SPEECH_STYLES).toHaveLength(7);
  expect(new Set(SPEECH_STYLES.map(s => s.guidance)).size).toBe(7);
});

test('angry mode starts with audible anger instead of balanced neutral delivery', () => {
  expect(STYLE_DEFAULTS.angry).toEqual({ speed: 'natural', pitch: 'lower', intensity: 'expressive' });
  expect(deliveryGuidance('angry', 'Somali', STYLE_DEFAULTS.angry.speed, STYLE_DEFAULTS.angry.pitch, STYLE_DEFAULTS.angry.intensity)).toMatch(/Angry, frustrated, forceful.*lower pitch.*expressive emotional intensity/);
});

test('each expressive mode supplies its own delivery defaults', () => {
  expect(STYLE_DEFAULTS.energetic).toEqual({ speed: 'faster', pitch: 'higher', intensity: 'expressive' });
  expect(STYLE_DEFAULTS.storytelling).toEqual({ speed: 'slower', pitch: 'lower', intensity: 'balanced' });
  expect(STYLE_DEFAULTS.sad).toEqual({ speed: 'slower', pitch: 'lower', intensity: 'expressive' });
  expect(STYLE_DEFAULTS.funny).toEqual({ speed: 'natural', pitch: 'higher', intensity: 'expressive' });
  expect(STYLE_DEFAULTS.conversation).toEqual({ speed: 'natural', pitch: 'natural', intensity: 'balanced' });
});