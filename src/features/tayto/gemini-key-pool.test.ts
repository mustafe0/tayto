import { afterEach, expect, test, vi } from 'vitest';
import { webcrypto } from 'node:crypto';
import { configuredGoogleKeys, GeminiKeyPool, GoogleServiceError } from './gemini-key-pool.server';
import { SIGNATURE_VOICES } from './tts-core';

afterEach(() => { vi.unstubAllGlobals(); });
const keys = Array.from({ length: 10 }, (_, i) => `fake-credential-${i + 1}`);
const unavailable = () => new GoogleServiceError('Unavailable', true);

test('loads all ten numbered secrets in numeric order, skipping empty and duplicate entries', () => {
  const env = Object.fromEntries(keys.map((key, i) => [i === 0 ? 'GOOGLE_API_KEY' : `GOOGLE_API_KEY${i + 1}`, key]));
  expect(configuredGoogleKeys(env)).toEqual(keys);
  expect(configuredGoogleKeys({ GOOGLE_API_KEY: ' a ', GOOGLE_API_KEY2: '', GOOGLE_API_KEY3: 'a', GOOGLE_API_KEY10: 'b' })).toEqual(['a', 'b']);
});

test('tries keys 1 through 10 on quota failures and keeps the successful key', async () => {
  const pool = new GeminiKeyPool();
  const work = vi.fn(async (key: string) => { if (key !== keys[9]) throw unavailable(); return 'audio'; });
  expect(await pool.run(keys, work)).toBe('audio');
  expect(work.mock.calls.map(([key]) => key)).toEqual(keys);
  work.mockClear();
  expect(await pool.run(keys, work)).toBe('audio');
  expect(work.mock.calls.map(([key]) => key)).toEqual([keys[9]]);
});

test('wraps from key 10 back to key 1 when key 10 fails', async () => {
  const pool = new GeminiKeyPool();
  await pool.run(keys, async key => { if (key !== keys[9]) throw unavailable(); return 'ready'; });
  const work = vi.fn(async (key: string) => { if (key === keys[9]) throw unavailable(); return 'audio'; });
  expect(await pool.run(keys, work)).toBe('audio');
  expect(work.mock.calls.map(([key]) => key)).toEqual([keys[9], keys[0]]);
});

test('stops after one pass when all keys fail and starts the next request at key 1', async () => {
  const pool = new GeminiKeyPool();
  const work = vi.fn(async () => { throw unavailable(); });
  await expect(pool.run(keys, work)).rejects.toThrow('Adeegga codka hadda lama heli karo');
  expect(work).toHaveBeenCalledTimes(10);
  const next = vi.fn(async () => 'audio');
  expect(await pool.run(keys, next)).toBe('audio');
  expect(next.mock.calls[0]).toEqual([keys[0], expect.any(AbortSignal)]);
});

test('does not rotate on invalid text or unsupported requests', async () => {
  const work = vi.fn(async () => { throw new GoogleServiceError('Invalid request', false); });
  await expect(new GeminiKeyPool().run(keys, work)).rejects.toThrow('Invalid request');
  expect(work).toHaveBeenCalledTimes(1);
});

test('does not call Google when no credentials are configured', async () => {
  const work = vi.fn();
  await expect(new GeminiKeyPool().run([], work)).rejects.toThrow('weli lama diyaarin');
  expect(work).not.toHaveBeenCalled();
});

test.each([401, 403, 429, 500, 503])('fails over after Google returns %i', async status => {
  vi.stubGlobal('fetch', vi.fn()
    .mockResolvedValueOnce(new Response('{}', { status }))
    .mockResolvedValueOnce(new Response('{"audio":"ready"}', { status: 200 })));
  const { callGoogle } = await import('./gemini.server');
  expect(await new GeminiKeyPool().run(keys, (key, signal) => callGoogle(key, '/interactions', 'POST', {}, signal))).toEqual({ audio: 'ready' });
});

test('fails over on invalid API key reported as a 400 error', async () => {
  vi.stubGlobal('fetch', vi.fn()
    .mockResolvedValueOnce(new Response('{"error":{"details":[{"reason":"API_KEY_INVALID"}]}}', { status: 400 }))
    .mockResolvedValueOnce(new Response('{}', { status: 200 })));
  const { callGoogle } = await import('./gemini.server');
  await expect(new GeminiKeyPool().run(keys, key => callGoogle(key, '/interactions'))).resolves.toEqual({});
});

test('fails over on a connection failure without leaking its message', async () => {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValueOnce(new Error('private details')).mockResolvedValueOnce(new Response('{}')));
  const { callGoogle } = await import('./gemini.server');
  await expect(new GeminiKeyPool().run(keys, key => callGoogle(key, '/interactions'))).resolves.toEqual({});
});

test('fails over when Google drops the connection while returning the audio body', async () => {
  const broken = new Response('{}', { status: 200 });
  vi.spyOn(broken, 'json').mockRejectedValue(new Error('error reading a body from connection'));
  vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(broken).mockResolvedValueOnce(new Response('{"audio":"ready"}', { status: 200 })));
  const { callGoogle } = await import('./gemini.server');
  const work = vi.fn((key: string, signal: AbortSignal) => callGoogle(key, '/interactions', 'POST', {}, signal));
  await expect(new GeminiKeyPool().run(keys, work)).resolves.toEqual({ audio: 'ready' });
  expect(work).toHaveBeenCalledTimes(2);
});

test('resolves a signature in the next credential project before retrying speech', async () => {
  vi.stubGlobal('crypto', webcrypto);
  const profile = SIGNATURE_VOICES.find(v => v.id === 'sagal');
  if (!profile) throw new Error('Missing Sagal');
  const fetch = vi.fn(async (url: string, options: RequestInit) => {
    const key = (options.headers as Record<string, string>)['x-goog-api-key'];
    if (url.includes('/voices?')) return new Response(JSON.stringify({ voices: [{ id: `voice-${key}`, display_name: profile.displayName, type: 'prompted', prompted: { input: profile.prompt } }] }));
    if (key === keys[0]) return new Response('{}', { status: 429 });
    expect(JSON.parse(String(options.body))).toEqual({ voice: `voice-${keys[1]}` });
    return new Response('{"audio":"ready"}');
  });
  vi.stubGlobal('fetch', fetch);
  const { prepareVoice, callGoogle } = await import('./gemini.server');
  const result = await new GeminiKeyPool().run(keys, async (key, signal) => {
    const voice = await prepareVoice(key, 'sagal', signal);
    return callGoogle(key, '/interactions', 'POST', { voice: voice.id }, signal);
  });
  expect(result).toEqual({ audio: 'ready' });
  expect(fetch).toHaveBeenCalledTimes(4);
});