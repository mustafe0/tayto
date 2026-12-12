import { z } from 'zod';
import { MAX_TEXT_CHARS, SIGNATURE_VOICES } from './tts-core';
const allowedVoices = new Set(['Zubenelgenubi', 'Charon', 'Sulafat', 'Erinome', 'Puck', 'Aoede', ...SIGNATURE_VOICES.map(v => `signature:${v.id}`)]);
export const geminiInput = z.discriminatedUnion('action', [
  z.object({ action: z.literal('speech'), text: z.string().refine(v => !!v.trim() && [...v].length <= MAX_TEXT_CHARS, 'Text must contain 1–5,000 characters.'), voice: z.string().refine(v => allowedVoices.has(v), 'Unsupported voice.'), style: z.string().min(1).max(300), dialect: z.enum(['standard', 'banaadiri']) }).strict(),
  z.object({ action: z.literal('signature'), id: z.string().refine(v => SIGNATURE_VOICES.some(p => p.id === v), 'Unsupported signature voice.') }).strict(),
]);
