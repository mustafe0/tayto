import { useEffect, useRef, useState } from 'react';

export type VoiceSample = { id: string; label: string; url: string; duration?: number; text?: string };

/** Preview saved media only; this hook never requests new speech. */
export function useVoicePreview(samples: readonly VoiceSample[]) {
  const audio = useRef<HTMLAudioElement | null>(null);
  const activeId = useRef<string | null>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState('');

  useEffect(() => {
    const player = new Audio();
    player.preload = 'auto';
    audio.current = player;
    function reset() { activeId.current = null; setPlayingId(null); setLoadingId(null); }
    function started() { setLoadingId(null); setPlayingId(activeId.current); }
    function failed() { reset(); setPreviewError('Muunadda lama ciyaari karo. Fadlan mar kale isku day.'); }
    player.addEventListener('playing', started);
    player.addEventListener('ended', reset);
    player.addEventListener('error', failed);
    return () => {
      player.pause();
      player.removeEventListener('playing', started);
      player.removeEventListener('ended', reset);
      player.removeEventListener('error', failed);
      player.removeAttribute('src');
      player.load();
      audio.current = null;
    };
  }, []);

  function stopPreview() {
    audio.current?.pause();
    activeId.current = null;
    setPlayingId(null);
    setLoadingId(null);
  }

  async function playPreview(id: string) {
    const sample = samples.find(item => item.id === id);
    const player = audio.current;
    if (!sample || !player) return;
    if (activeId.current === id) { stopPreview(); return; }
    player.pause();
    activeId.current = id;
    setPlayingId(null);
    setLoadingId(id);
    setPreviewError('');
    player.src = sample.url;
    try { await player.play(); }
    catch {
      if (activeId.current !== id) return;
      stopPreview();
      setPreviewError('Muunadda lama ciyaari karo. Fadlan mar kale isku day.');
    }
  }

  return { playingId, loadingId, previewError, playPreview, stopPreview };
}