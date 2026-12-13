import { act, renderHook } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { useVoicePreview } from './use-voice-preview';
import { VOICE_SAMPLES } from './voice-samples';

afterEach(() => vi.restoreAllMocks());

test.each(['signature:sagal', 'signature:onkod', 'signature:hilaac', 'signature:dayax', 'signature:dabayl', 'signature:badda', 'Erinome', 'Puck', 'Aoede'])('%s preview plays saved media without requesting speech', async id => {
  const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
  vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {});
  const fetch = vi.spyOn(globalThis, 'fetch');
  const sample = VOICE_SAMPLES.find(v => v.id === id);
  if (!sample) throw new Error(`Missing sample for ${id}`);
  const { result, unmount } = renderHook(() => useVoicePreview(VOICE_SAMPLES));
  await act(async () => { await result.current.playPreview(id); });
  const player = play.mock.instances[0];
  expect(player instanceof HTMLMediaElement ? player.getAttribute('src') : null).toBe(sample.url);
  expect(fetch).not.toHaveBeenCalled();
  unmount();
});

test('plays the saved clip immediately without requesting generated speech', async () => {
  const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
  vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {});
  const fetch = vi.spyOn(globalThis, 'fetch');
  const { result, unmount } = renderHook(() => useVoicePreview([
    { id: 'signature:dayax', label: 'Ubax', url: '/saved-ubax.wav', duration: 8, text: 'Subax wanaagsan.' },
  ]));
  await act(async () => { await result.current.playPreview('signature:dayax'); });
  expect(play).toHaveBeenCalledTimes(1);
  const player = play.mock.instances[0];
  expect(player instanceof HTMLMediaElement ? player.getAttribute('src') : null).toBe('/saved-ubax.wav');
  expect(fetch).not.toHaveBeenCalled();
  unmount();
});

test('switching voices stops the previous sample and clicking again stops playback', async () => {
  const pause = vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
  const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
  vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {});
  const { result, unmount } = renderHook(() => useVoicePreview([
    { id: 'Charon', label: 'Cabdi', url: '/cabdi.wav', duration: 8, text: '' },
    { id: 'Sulafat', label: 'Sahra', url: '/sahra.wav', duration: 8, text: '' },
  ]));
  await act(async () => { await result.current.playPreview('Charon'); });
  await act(async () => { await result.current.playPreview('Sulafat'); });
  expect(play).toHaveBeenCalledTimes(2);
  expect(pause).toHaveBeenCalledTimes(2);
  const player = play.mock.instances[1];
  expect(player instanceof HTMLMediaElement ? player.getAttribute('src') : null).toBe('/sahra.wav');
  await act(async () => { await result.current.playPreview('Sulafat'); });
  expect(play).toHaveBeenCalledTimes(2);
  expect(pause).toHaveBeenCalledTimes(3);
  expect(result.current.loadingId).toBeNull();
  unmount();
});