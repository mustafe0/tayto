import { afterEach, expect, test, vi } from 'vitest';
import { webcrypto } from 'node:crypto';
import { SIGNATURE_VOICES } from './tts-core';

afterEach(() => { vi.unstubAllGlobals(); vi.resetModules(); });

test.each(['sagal', 'onkod', 'hilaac', 'dayax', 'dabayl', 'badda'])('reuses %s without fetching a sample or creating another voice', async id => {
  vi.stubGlobal('crypto', webcrypto);
  const profile = SIGNATURE_VOICES.find(v => v.id === id);
  if (!profile) throw new Error('Missing requested signature');
  const fetch = vi.fn().mockResolvedValue(new Response(JSON.stringify({ voices: [{ id: `voice_${id}`, display_name: profile.displayName, type: 'prompted', prompted: { input: profile.prompt } }] }), { status: 200 }));
  vi.stubGlobal('fetch', fetch);
  const { prepareVoice } = await import('./gemini.server');
  expect(await prepareVoice('test-owner-credential', id)).toEqual({ id: `voice_${id}` });
  expect(await prepareVoice('test-owner-credential', id)).toEqual({ id: `voice_${id}` });
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(fetch.mock.calls[0]?.[1]?.method).toBe('GET');
});