import { useEffect, useRef, useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { requestGemini } from './gemini.functions';
import { Check, ChevronDown, Download, LoaderCircle, Play, RotateCcw, Sparkles, Square } from 'lucide-react';
import { Button } from '@/components/ui/button';
import logo from '@/assets/tayto-logo.png.asset.json';
import { makeAudioFilename, MAX_TEXT_CHARS, SIGNATURE_VOICES } from './tts-core';
import { VOICE_SAMPLES } from './voice-samples';
import { useVoicePreview } from './use-voice-preview';
import { SAGAL_STORY, STORYTELLING_STYLE } from './sagal-story';

const prebuiltVoices = [
  { id: 'Zubenelgenubi', label: 'Nuur', description: 'Male · calm and warm' },
  { id: 'Charon', label: 'Cabdi', description: 'Male · clear and articulate' },
  { id: 'Sulafat', label: 'Sahra', description: 'Female · gentle and composed' },
  { id: 'Erinome', label: 'Ayaan', description: 'Female · bright and natural' },
  { id: 'Puck', label: 'Liibaan', description: 'Male · playful and upbeat' },
  { id: 'Aoede', label: 'Nimco', description: 'Female · cheerful and warm' },
];
const styles = [
  ['clear, natural Somali speech with careful pronunciation', 'Natural & clear'],
  ['warm and calm, speaking at a relaxed pace', 'Calm'],
  ['warm, expressive storytelling with measured pacing', 'Storytelling'],
  ['bright, upbeat and energetic, with clear diction', 'Energetic'],
  ['confident, informative and even-paced narration', 'Informative'],
  ['playful, amused, lightly comedic', 'Playful (masculine)'],
  ['cheerful, warm, lightly comedic', 'Playful (feminine)'],
];
const voices = [...prebuiltVoices, ...SIGNATURE_VOICES.map(v => ({ id: `signature:${v.id}`, label: v.label, description: `${v.gender === 'female' ? 'Female' : 'Male'} · ${v.tagline.split(' · ')[1] ?? v.persona}` }))];
const sample = 'Subax wanaagsan. Ku soo dhowow Tayto. Qoraalka aad qorto wuxuu isu beddeli karaa maqal, si aad u dhageysato oo ula wadaagto qof kasta.';
type AudioResult = { url: string; filename: string; details: string };

function messageOf(error: unknown): string {
  if (error instanceof TypeError) return 'Could not reach Google Gemini. Check your internet connection and browser access to the API.';
  return error instanceof Error ? error.message : 'An unexpected error occurred. Please try again.';
}
function audioBlob(data: string, mime = 'audio/wav'): Blob {
  return new Blob([Uint8Array.from(atob(data), character => character.charCodeAt(0))], { type: mime });
}
function Wave({ large = false }: { large?: boolean }) {
  return <span className={large ? 'empty-wave' : 'voice-wave'} aria-hidden="true">{Array.from({ length: large ? 11 : 5 }, (_, i) => <i key={i} />)}</span>;
}

export function Studio() {
  const [text, setText] = useState('');
  const callGemini = useServerFn(requestGemini);
  const [selected, setSelected] = useState('Charon');
  const [expanded, setExpanded] = useState(false);
  const [style, setStyle] = useState(styles[0]?.[0] ?? 'clear, natural Somali speech with careful pronunciation');
  const [dialect, setDialect] = useState('standard');
  const [generating, setGenerating] = useState(false);
  const [result, setResult] = useState<AudioResult | null>(null);
  const [status, setStatus] = useState('');
  const [error, setError] = useState(false);
  const player = useRef<HTMLAudioElement>(null);
  const editor = useRef<HTMLTextAreaElement>(null);
  const { playingId, loadingId, previewError, playPreview, stopPreview } = useVoicePreview(VOICE_SAMPLES);
  const urls = useRef(new Set<string>());
  const profile = SIGNATURE_VOICES.find(v => `signature:${v.id}` === selected);
  const voiceLabel = profile?.label ?? voices.find(v => v.id === selected)?.label ?? 'Cabdi';
  const count = [...text].length;
  function notify(message: string, isError = false) { setStatus(message); setError(isError); }
  function release(url?: string) { if (url) { URL.revokeObjectURL(url); urls.current.delete(url); } }
  function keepBlob(blob: Blob) { const url = URL.createObjectURL(blob); urls.current.add(url); return url; }
  function previewButton(id: string, label: string, withLabel = false) {
    if (!VOICE_SAMPLES.some(sample => sample.id === id)) return null;
    const active = playingId === id || loadingId === id;
    const title = `${active ? 'Jooji' : 'Dhagayso'} muunadda ${label}`;
    return <Button variant="ghost" size={withLabel ? 'default' : 'icon'} className={withLabel ? 'selected-preview' : 'voice-preview'} title={title} aria-label={title} aria-pressed={active} disabled={generating} onClick={() => { player.current?.pause(); void playPreview(id); }}>{loadingId === id ? <LoaderCircle className="spin" /> : playingId === id ? <Square /> : <Play />}{withLabel && <span>{active ? 'Jooji muunadda' : `Dhagayso ${label}`}</span>}</Button>;
  }
  useEffect(() => {
    const activeUrls = urls.current;
    return () => { for (const url of activeUrls) URL.revokeObjectURL(url); };
  }, []);

  function selectVoice(id: string) {
    stopPreview();
    setSelected(id);
    setExpanded(false);
    notify('');
    if (id === 'signature:sagal') setStyle(STORYTELLING_STYLE);
    if (id === 'Puck') setStyle('playful, amused, lightly comedic');
    if (id === 'Aoede') setStyle('cheerful, warm, lightly comedic');
  }
  async function generate() {
    if (generating || !text.trim() || count > MAX_TEXT_CHARS) return;
    const label = voiceLabel;
    const selectedDialect = dialect;
    stopPreview();
    setGenerating(true); notify('Sending your text to Google Gemini to generate speech…');
    player.current?.pause(); release(result?.url); setResult(null);
    try {
      const response = await callGemini({ data: { action: 'speech', text, voice: selected, style, dialect: selectedDialect === 'banaadiri' ? 'banaadiri' : 'standard' } });
      if (!response.ok) throw new Error(response.error);
      const encoded = 'audio' in response ? response.audio : undefined;
      if (!encoded) throw new Error('Google returned no playable WAV audio. Please try again.');
      const blob = audioBlob(encoded);
      const bytes = new Uint8Array(await blob.arrayBuffer());
      if (bytes.length < 48 || String.fromCharCode(...bytes.subarray(0, 4)) !== 'RIFF' || String.fromCharCode(...bytes.subarray(8, 12)) !== 'WAVE') throw new Error('The response was not a valid WAV file. Please try again or choose another voice.');
      const url = keepBlob(blob);
      setResult({ url, filename: makeAudioFilename(label), details: `${label} · ${selectedDialect === 'banaadiri' ? 'Banaadiri · experimental' : 'Standard Somali'} · WAV` });
      notify('Your speech is ready. Listen or download the WAV file.');
    } catch (e) { notify(messageOf(e), true); }
    finally { setGenerating(false); }
  }
  const hint = generating ? 'Generating your speech…' : !text.trim() ? 'Enter Somali text to enable speech generation.' : 'Ready to generate your Somali speech.';
  return <div className="studio shell">
    <header className="topbar"><a className="brand" href="#top" aria-label="Tayto home"><img className="brand-image" src={logo.url} alt="Tayto" /></a><span className="model-chip"><span className="chip-dot" />GEMINI TTS</span></header>
    <main id="top">
      <section className="workspace" aria-label="Text and voice settings">
        <article className="panel editor-panel">
          <div className="panel-heading"><div><h1>Somali text to speech</h1><p className="editor-subtitle">Add your script, then choose a voice and style.</p></div><span className="language-pill"><span className="chip-dot" />Somali</span></div>
          <label className="sr-only" htmlFor="text-input">Somali text to convert to speech</label>
          <textarea ref={editor} id="text-input" placeholder="Type or paste Somali text here…" spellCheck value={text} onChange={e => setText([...e.target.value].slice(0, MAX_TEXT_CHARS).join(''))} />
          <div className="editor-bottom"><div className="editor-tools"><Button variant="studioText" onClick={() => { setText(selected === 'signature:sagal' ? SAGAL_STORY : sample); if (selected === 'signature:sagal') setStyle(STORYTELLING_STYLE); editor.current?.focus(); notify('A Somali sample has been inserted. Edit it however you like.'); }}><Sparkles />Insert sample</Button><span className="tool-divider" /><Button variant="studioMuted" onClick={() => { setText(''); editor.current?.focus(); notify('The text field has been cleared.'); }}>Clear</Button></div><div className="editor-actions"><span className={`char-count${count >= 4500 ? ' near-limit' : ''}`}><strong>{count.toLocaleString('en-US')}</strong> / 5,000</span><Button variant="studioPrimary" disabled={generating || !text.trim() || count > MAX_TEXT_CHARS} onClick={() => void generate()} aria-label={generating ? 'Generating speech' : 'Generate speech'}>{generating ? <LoaderCircle className="spin" /> : <Play />}<span>{generating ? 'Generating speech…' : 'Generate speech'}</span></Button></div></div>
        </article>
        <aside className="panel voice-panel" aria-label="Voice and delivery settings">
          <div className="panel-heading voice-section-heading"><h2>Choose a voice</h2><Wave /></div>
          <Button variant="studioPicker" aria-expanded={expanded} aria-controls="voice-list" onClick={() => setExpanded(!expanded)}><span className="voice-picker-current"><small>Selected voice</small><strong>{voiceLabel}</strong></span><span className="voice-picker-action">Browse voices<ChevronDown /></span></Button>
          {previewButton(selected, voiceLabel, true)}
          {profile && <p className="field-note">Muunad hore · English{profile.id === 'sagal' ? ' · Sheekadaada Storytelling weli lama duubin: xadka Google ayaa dhammaaday.' : ''}</p>}
          {previewError && <p className="preview-error" role="status">{previewError}</p>}
          {expanded && <div className="voice-list" id="voice-list" role="group" aria-label="Available Somali and signature voices">
            {voices.map(v => <div key={v.id} className="voice-option"><Button variant="studioVoice" aria-pressed={selected === v.id} onClick={() => selectVoice(v.id)} disabled={generating}><span className="voice-avatar">{v.label[0]}</span><span className="voice-description"><strong>{v.label}</strong><small>{v.description}</small></span><span className="voice-check">{selected === v.id && <Check />}</span></Button>{previewButton(v.id, v.label)}</div>)}
          </div>}
          <div className="style-control"><label htmlFor="style-select"><span className="style-title">SPEAKING STYLE</span><span className="style-note">How should it sound?</span></label><div className="select-wrap"><select id="style-select" value={style} disabled={generating} onChange={e => setStyle(e.target.value)}>{styles.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select><ChevronDown /></div><p className="field-note">Playful styles affect delivery; actual laughter is not guaranteed.</p></div>
          <div className="style-control"><label htmlFor="dialect-select"><span className="style-title">DIALECT</span><span className="style-note">Regional guidance</span></label><div className="select-wrap"><select id="dialect-select" value={dialect} disabled={generating} onChange={e => setDialect(e.target.value)}><option value="standard">Standard Somali</option><option value="banaadiri">Banaadiri (experimental)</option></select><ChevronDown /></div><p className="field-note">Banaadiri guidance is experimental; pronunciation may be inaccurate.</p></div>
        </aside>
      </section>
      <div className="create-row"><Sparkles /><span>AI voice · {profile ? 'Gemini-designed signature voice' : 'prebuilt synthetic voice'}</span></div><p className="action-hint">{hint}</p>
      <section className="panel result-panel" aria-labelledby="result-heading"><div className="result-heading"><div><div className="section-kicker">YOUR AUDIO</div><h2 id="result-heading">Generated speech</h2></div><span className={`result-badge${generating ? ' generating' : error ? ' error' : result ? ' complete' : ''}`}>{generating ? 'GENERATING' : error ? 'ERROR' : result ? 'COMPLETE' : 'READY'}</span></div>
        {result ? <div className="audio-result"><div className="audio-meta"><span className="audio-file-icon">WAV</span><div><strong>{result.filename}</strong><small>{result.details}</small></div></div><audio ref={player} src={result.url} controls preload="metadata" onPlay={stopPreview} aria-label="Generated speech audio" /><div className="result-actions"><Button variant="studioText" onClick={() => { if (player.current) { player.current.currentTime = 0; void player.current.play().catch(() => notify('Press play on the audio player to listen.')); } }}><RotateCcw />Replay</Button><Button variant="studioMuted" onClick={() => { if (player.current) { player.current.pause(); player.current.currentTime = 0; } }}><Square />Stop</Button><Button variant="studioPrimary" asChild><a href={result.url} download={result.filename}><Download />Download WAV</a></Button></div></div> : <div className="result-empty"><Wave large /><p>{generating ? 'Creating your Somali speech…' : 'Your audio will appear here after generation.'}</p></div>}
        <div className={`status-message${error ? ' error-text' : ''}`} role="status" aria-live="polite">{status}</div>
      </section>
    </main>
  </div>;
}
