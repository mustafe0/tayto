import { expect, test } from 'vitest';
import { deliveryGuidance, SPEECH_STYLES } from './speech-styles';
import { buildSpeechRequest } from './tts-core';

test.each(SPEECH_STYLES)('$label provides distinct expression in both languages without changing text', preset => {
  for (const language of ['Somali', 'English'] as const) {
    const text = language === 'Somali' ? 'Subax wanaagsan. Sidee tahay?' : 'Good morning. How are you?';
    const style = deliveryGuidance(preset.id, language, 'slower', 'lower', 'expressive');
    expect(style).toContain(preset.guidance);
    expect(style).toContain(`Speak ${language} clearly`);
    expect(style).toContain('Pace: slower; pitch: lower; emotion: expressive');
    expect(style.length).toBeLessThanOrEqual(300);
    expect(buildSpeechRequest(text, 'Charon', style).input[0]?.content[0]?.text).toBe(text);
    expect(buildSpeechRequest(text, 'Charon', style).input[0]?.content[0]?.annotations[0]?.style).toBe(style);
  }
});
test('all seven modes have unique vocal instructions', () => {
  expect(SPEECH_STYLES).toHaveLength(7);
  expect(new Set(SPEECH_STYLES.map(s => s.guidance)).size).toBe(7);
});