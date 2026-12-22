import { SIGNATURE_VOICES } from './tts-core';
import { resolveAssetUrl } from './asset-url';

type SampleAsset = { url: string };
const assets = import.meta.glob<SampleAsset>('/src/assets/voice-samples/*.wav.asset.json', { eager: true, import: 'default' });
const voices = [
  { id: 'Zubenelgenubi', label: 'Nuur' },
  { id: 'Charon', label: 'Cabdi' },
  { id: 'Sulafat', label: 'Sahra' },
  { id: 'Erinome', label: 'Ayaan' },
  { id: 'Puck', label: 'Liibaan' },
  { id: 'Aoede', label: 'Nimco' },
  ...SIGNATURE_VOICES.map(voice => ({ id: `signature:${voice.id}`, label: voice.label })),
];

/** Only previously generated, uploaded clips may appear in the preview catalog. */
export const VOICE_SAMPLES = voices.flatMap(voice => {
  const asset = assets[`/src/assets/voice-samples/${voice.label.toLowerCase()}.wav.asset.json`];
  return asset?.url ? [{ ...voice, url: resolveAssetUrl(asset.url), language: voice.id.startsWith('signature:') ? 'English' : 'Somali' }] : [];
});