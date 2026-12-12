import { describe, expect, it } from 'vitest';
import { geminiInput } from './gemini-input';
describe('Owner-funded Gemini boundary', () => {
  it('accepts speech without any visitor key', () => {
    expect(geminiInput.parse({ action: 'speech', text: 'Subax wanaagsan.', voice: 'Charon', style: 'calm', dialect: 'standard' }).action).toBe('speech');
  });
  it('rejects visitor-supplied keys', () => {
    expect(geminiInput.safeParse({ action: 'speech', text: 'Subax wanaagsan.', voice: 'Charon', style: 'calm', dialect: 'standard', apiKey: 'not-allowed' }).success).toBe(false);
  });
  it('rejects deletion of owner resources', () => {
    expect(geminiInput.safeParse({ action: 'delete', id: 'shared-voice' }).success).toBe(false);
  });
  it('rejects arbitrary provider voices', () => {
    expect(geminiInput.safeParse({ action: 'speech', text: 'Subax wanaagsan.', voice: 'arbitrary-id', style: 'calm', dialect: 'standard' }).success).toBe(false);
  });
  it('rejects more than 5000 Unicode characters', () => {
    expect(geminiInput.safeParse({ action: 'speech', text: '😀'.repeat(5001), voice: 'Charon', style: 'calm', dialect: 'standard' }).success).toBe(false);
  });
});
