import { expect, test } from 'vitest';
import { combineDialogueWavs, parseDialogue } from './conversation';

const speakers = [{ name: 'Cabdi', voice: 'Charon' }, { name: 'Sagal', voice: 'signature:sagal' }];
test.each(['Cabdi: Asc Sagal, sidee tahay maanta?\nSagal: Wcs Cabdi, waan fiicanahay.', 'Cabdi: Hello Sagal!\nSagal: Hello Cabdi!'])('preserves speaker order and separate voice assignments: %s', text => {
  const turns = parseDialogue(text, speakers);
  expect(turns.map(t => t.voice)).toEqual(['Charon', 'signature:sagal']);
  expect(turns.map(t => t.text)).toEqual(text.split('\n').map(line => line.slice(line.indexOf(':') + 2)));
});
test('supports custom names and multiline speech without reading names', () => {
  expect(parseDialogue('Ali: Salaan!\nWaa sidee?\nHodan: Waan fiicanahay.\nAli: Mahadsanid.', [{ name: 'Ali', voice: 'Charon' }, { name: 'Hodan', voice: 'Aoede' }])).toEqual([
    { name: 'Ali', voice: 'Charon', text: 'Salaan!\nWaa sidee?' }, { name: 'Hodan', voice: 'Aoede', text: 'Waan fiicanahay.' }, { name: 'Ali', voice: 'Charon', text: 'Mahadsanid.' },
  ]);
});
test('unknown names cannot silently become another speaker', () => { expect(() => parseDialogue('Cabdi: Hi\nHodan: Hi', speakers)).toThrow('Unknown speaker'); });
test('requires distinct names', () => { expect(() => parseDialogue('Cabdi: Hi', [speakers[0]!, { name: 'cabdi', voice: 'Puck' }])).toThrow('different speaker names'); });
test('requires distinct voices', () => { expect(() => parseDialogue('Cabdi: Hi\nSagal: Hi', [speakers[0]!, { name: 'Sagal', voice: 'Charon' }])).toThrow('different voice'); });
test('requires dialogue from both speakers', () => { expect(() => parseDialogue('Cabdi: Hi', speakers)).toThrow('both speakers'); });
test('bounds dialogue length and turn count', () => {
  expect(() => parseDialogue('x'.repeat(5001), speakers)).toThrow('5,000');
  expect(() => parseDialogue(Array.from({ length: 25 }, (_, i) => `${i % 2 ? 'Sagal' : 'Cabdi'}: Hi`).join('\n'), speakers)).toThrow('24');
});
function wav(samples: number[], rate = 1000) {
  const bytes = new Uint8Array(44 + samples.length * 2); const v = new DataView(bytes.buffer);
  for (const [offset, value] of [[0, 'RIFF'], [8, 'WAVE'], [12, 'fmt '], [36, 'data']] as const) bytes.set(new TextEncoder().encode(value), offset);
  v.setUint32(4, bytes.length - 8, true); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); v.setUint32(40, samples.length * 2, true);
  samples.forEach((sample, i) => v.setInt16(44 + i * 2, sample, true)); return bytes;
}
test('joins both voices in order with 300 ms silence and correct WAV lengths', () => {
  const combined = combineDialogueWavs([wav([11, 22]), wav([33, 44])]); const view = new DataView(combined.buffer);
  expect(view.getUint32(40, true)).toBe(608);
  expect(view.getUint32(4, true)).toBe(combined.length - 8);
  expect(view.getInt16(44, true)).toBe(11); expect(view.getInt16(46, true)).toBe(22);
  expect(Array.from(combined.slice(48, 648)).every(b => b === 0)).toBe(true);
  expect(view.getInt16(648, true)).toBe(33); expect(view.getInt16(650, true)).toBe(44);
});
test('rejects invalid, truncated and mismatched WAV files', () => {
  expect(() => combineDialogueWavs([new Uint8Array(44)])).toThrow('not a WAV');
  expect(() => combineDialogueWavs([wav([1]).slice(0, 44)])).toThrow('incomplete');
  expect(() => combineDialogueWavs([wav([1]), wav([2], 2000)])).toThrow('different audio formats');
});