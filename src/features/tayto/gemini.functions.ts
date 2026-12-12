import { createServerFn } from '@tanstack/react-start';
import { geminiInput } from './gemini-input';
import { buildSpeechRequest, composeSpeechStyle, extractAudioBase64 } from './tts-core';
export const requestGemini = createServerFn({ method: 'POST' })
  .inputValidator((input: unknown) => geminiInput.parse(input))
  .handler(async ({ data }) => {
    const key = process.env['GOOGLE_API_KEY'];
    if (!key) return { ok: false as const, error: 'Speech service is not configured yet. Please try again later.' };
    try {
      const { callGoogle, prepareVoice } = await import('./gemini.server');
      if (data.action === 'signature') {
        const voice = await prepareVoice(key, data.id);
        return { ok: true as const, voice };
      }
      const voice = data.voice.startsWith('signature:') ? (await prepareVoice(key, data.voice.slice(10))).id : data.voice;
      if (!voice) throw new Error('Could not prepare the selected voice.');
      const response = await callGoogle(key, '/interactions', 'POST', buildSpeechRequest(data.text, voice, composeSpeechStyle(data.style, data.dialect)));
      const audio = extractAudioBase64(response);
      if (!audio) throw new Error('Google returned no playable audio. Please try again.');
      return { ok: true as const, audio };
    } catch (error) {
      // Never return provider payloads, request headers, or credential values.
      return { ok: false as const, error: error instanceof Error && !/fetch|network|timeout/i.test(error.message) ? error.message : 'Speech service could not be reached. Please try again later.' };
    }
  });
