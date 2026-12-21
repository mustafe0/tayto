import { createServerFn } from '@tanstack/react-start';
import { geminiInput } from './gemini-input';
import { buildSpeechRequest, composeSpeechStyle, extractAudioBase64 } from './tts-core';
export const requestGemini = createServerFn({ method: 'POST' })
  .inputValidator((input: unknown) => geminiInput.parse(input))
  .handler(async ({ data }) => {
    try {
      const { callGoogle, prepareVoice } = await import('./gemini.server');
      const { configuredGoogleKeys, googleKeyPool } = await import('./gemini-key-pool.server');
      return await googleKeyPool.run(configuredGoogleKeys(process.env), async (key, signal) => {
        if (data.action === 'signature') {
          const voice = await prepareVoice(key, data.id, signal);
          return { ok: true as const, voice };
        }
        const voice = data.voice.startsWith('signature:') ? (await prepareVoice(key, data.voice.slice(10), signal)).id : data.voice;
        if (!voice) throw new Error('Could not prepare the selected voice.');
        const response = await callGoogle(key, '/interactions', 'POST', buildSpeechRequest(data.text, voice, composeSpeechStyle(data.style, data.dialect)), signal);
        const audio = extractAudioBase64(response);
        if (!audio) throw new Error('Google returned no playable audio. Please try again.');
        return { ok: true as const, audio };
      });
    } catch (error) {
      // Never return provider payloads, request headers, or credential values.
      return { ok: false as const, error: error instanceof Error && !/fetch|network|timeout|body|connection/i.test(error.message) ? error.message : 'Speech service could not be reached. Please try again later.' };
    }
  });
