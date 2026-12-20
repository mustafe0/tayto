import { MAX_TEXT_CHARS } from './tts-core';

export const MAX_DIALOGUE_TURNS = 24;
export type DialogueSpeaker = { name: string; voice: string };
export type DialogueTurn = { text: string; voice: string; name: string };

/** Names are labels, never part of the spoken transcript. Continuation lines retain their wording. */
export function parseDialogue(text: string, speakers: readonly DialogueSpeaker[]): DialogueTurn[] {
  if ([...text].length > MAX_TEXT_CHARS) throw new Error('Dialogue must contain at most 5,000 characters.');
  const first = speakers[0]; const second = speakers[1];
  if (speakers.length !== 2 || !first || !second) throw new Error('Choose two speakers.');
  const normalized = speakers.map(s => ({ ...s, name: s.name.trim() }));
  if (normalized.some(s => !s.name || s.name.length > 40 || /[:\r\n]/.test(s.name))) throw new Error('Each speaker needs a name of 1–40 characters without a colon.');
  if (normalized[0]?.name.toLocaleLowerCase() === normalized[1]?.name.toLocaleLowerCase()) throw new Error('Use two different speaker names.');
  if (first.voice === second.voice) throw new Error('Choose a different voice for each speaker.');
  const turns: DialogueTurn[] = [];
  for (const line of text.replace(/\r\n/g, '\n').split('\n')) {
    if (!line.trim()) continue;
    const colon = line.indexOf(':');
    const prefix = colon < 0 ? '' : line.slice(0, colon).trim();
    const speaker = normalized.find(s => s.name.toLocaleLowerCase() === prefix.toLocaleLowerCase());
    if (speaker) {
      const spoken = line.slice(colon + 1).replace(/^ /, '');
      if (!spoken.trim()) throw new Error(`Add dialogue after ${speaker.name}:`);
      turns.push({ name: speaker.name, voice: speaker.voice, text: spoken });
    } else if (colon >= 0) {
      throw new Error(`Unknown speaker “${prefix}”. Start each turn with one of the two speaker names.`);
    } else {
      const last = turns.at(-1);
      if (!last) throw new Error('Start the dialogue with a speaker name followed by a colon.');
      last.text += `\n${line}`;
    }
  }
  if (!turns.length) throw new Error('Enter a dialogue first.');
  if (turns.length > MAX_DIALOGUE_TURNS) throw new Error(`Use at most ${MAX_DIALOGUE_TURNS} speaking turns per generation.`);
  if (!normalized.every(s => turns.some(t => t.name === s.name))) throw new Error('Include dialogue for both speakers.');
  return turns;
}

function tag(bytes: Uint8Array, start: number) { return String.fromCharCode(...bytes.subarray(start, start + 4)); }
function readWav(bytes: Uint8Array) {
  if (tag(bytes, 0) !== 'RIFF' || tag(bytes, 8) !== 'WAVE') throw new Error('A dialogue segment is not a WAV file.');
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let fmt: Uint8Array | undefined; let data: Uint8Array | undefined;
  for (let offset = 12; offset + 8 <= bytes.length;) {
    const size = view.getUint32(offset + 4, true);
    if (offset + 8 + size > bytes.length) throw new Error('A dialogue WAV segment is incomplete.');
    if (tag(bytes, offset) === 'fmt ') fmt = bytes.subarray(offset + 8, offset + 8 + size);
    if (tag(bytes, offset) === 'data') data = bytes.subarray(offset + 8, offset + 8 + size);
    offset += 8 + size + (size % 2);
  }
  if (!fmt || fmt.length < 16 || !data?.length) throw new Error('A dialogue segment has no playable audio.');
  const format = new DataView(fmt.buffer, fmt.byteOffset, fmt.byteLength);
  if (format.getUint16(0, true) !== 1 || format.getUint16(14, true) !== 16) throw new Error('Dialogue requires 16-bit PCM WAV audio.');
  const channels = format.getUint16(2, true); const rate = format.getUint32(4, true);
  if (!channels || !rate || format.getUint16(12, true) !== channels * 2 || data.length % (channels * 2)) throw new Error('Invalid dialogue audio format.');
  return { fmt: fmt.slice(0, 16), data, channels, rate };
}

/** Stitch PCM, not WAV headers; add a 300 ms silence only between turns. Browser-independent. */
export function combineDialogueWavs(segments: readonly Uint8Array[]): Uint8Array<ArrayBuffer> {
  const parsed = segments.map(readWav); const first = parsed[0];
  if (!first) throw new Error('No dialogue audio was generated.');
  if (parsed.some(p => p.fmt.some((byte, index) => byte !== first.fmt[index]))) throw new Error('Dialogue segments have different audio formats. Try again.');
  const gap = Math.round(first.rate * 0.3) * first.channels * 2;
  const length = parsed.reduce((total, p) => total + p.data.length, 0) + gap * (parsed.length - 1);
  if (length > 40_000_000) throw new Error('Dialogue audio is too large. Use a shorter conversation.');
  const output = new Uint8Array(44 + length); const view = new DataView(output.buffer);
  function writeTag(offset: number, value: string) { output.set(new TextEncoder().encode(value), offset); }
  writeTag(0, 'RIFF'); view.setUint32(4, 36 + length, true); writeTag(8, 'WAVE');
  writeTag(12, 'fmt '); view.setUint32(16, 16, true); output.set(first.fmt, 20);
  writeTag(36, 'data'); view.setUint32(40, length, true);
  let offset = 44;
  for (const [index, part] of parsed.entries()) { output.set(part.data, offset); offset += part.data.length + (index < parsed.length - 1 ? gap : 0); }
  return output;
}