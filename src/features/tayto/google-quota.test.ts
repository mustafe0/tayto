import { expect, test } from 'vitest';
import { quotaMessage } from './google-quota';

test('reports the actual daily quota and rounds the provider wait up to minutes', () => {
  const result = quotaMessage({ error: { message: 'Rate limit exceeded (limit: 10 requests per day on Free Tier). Please retry in 1h4m44s or upgrade at a-private-link.' } });
  expect(result.seconds).toBe(3884);
  expect(result.message).toContain('10 cod maalintii');
  expect(result.message).toContain('65 daqiiqo');
  expect(result.message).not.toContain('a-private-link');
});

test('does not invent a daily limit for a generic rate limit', () => {
  expect(quotaMessage({ error: { message: 'Too many requests' } }).seconds).toBe(0);
  expect(quotaMessage({ error: { message: 'Too many requests' } }).message).not.toContain('10 cod');
});