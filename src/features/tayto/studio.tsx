import { useEffect, useRef, useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { requestGemini } from './gemini.functions';
import { Check, ChevronDown, Download, LoaderCircle, Play, RotateCcw, Sparkles, Square } from 'lucide-react';
import { Button } from '@/components/ui/button';
import logo from '@/assets/tayto-logo.png.asset.json';
import { makeAudioFilename, MAX_TEXT_CHARS, SIGNATURE_VOICES } from './tts-core';
import { VOICE_SAMPLES } from './voice-samples';
import { useVoicePreview } from './use-voice-preview';
import { SAGAL_STORY } from './sagal-story';
import { deliveryGuidance, SPEECH_STYLES, STYLE_DEFAULTS } from './speech-styles';
import type { SpeechLanguage, SpeechStyleId } from './speech-styles';
import { combineDialogueWavs, parseDialogue } from './conversation';
import type { DialogueSpeaker } from './conversation';
import { StyleSection } from './style-section';
import { estimateGenerationProgress } from './generation-progress';
import { resolveAssetUrl } from './asset-url';

const prebuiltVoices = [
  { id: 'Zubenelgenubi', label: 'Nuur', description: 'Male · calm and warm' },
  { id: 'Charon', label: 'Cabdi', description: 'Male · clear and articulate' },
  { id: 'Sulafat', label: 'Sahra', description: 'Female · gentle and composed' },
  { id: 'Erinome', label: 'Ayaan', description: 'Female · bright and natural' },
  { id: 'Puck', label: 'Liibaan', description: 'Male · playful and upbeat' },
  { id: 'Aoede', label: 'Nimco', description: 'Female · cheerful and warm' },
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
  const [style, setStyle] = useState<SpeechStyleId>('standard');
  const [language, setLanguage] = useState<SpeechLanguage>('Somali');
  const [speed, setSpeed] = useState('natural');
  const [pitch, setPitch] = useState('natural');
  const [intensity, setIntensity] = useState('balanced');
  const [speakers, setSpeakers] = useState<DialogueSpeaker[]>([{ name: 'Cabdi', voice: 'Charon' }, { name: 'Sagal', voice: 'signature:sagal' }]);
  const [dialect, setDialect] = useState('standard');
  const [generating, setGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const progressPhase = useRef({ completed: 0, total: 1, startedAt: 0 });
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
  useEffect(() => {
    if (!generating) return;
    const timer = window.setInterval(() => {
      const phase = progressPhase.current;
      setProgress(previous => Math.max(previous, estimateGenerationProgress(phase.completed, phase.total, Date.now() - phase.startedAt)));
    }, 500);
    return () => window.clearInterval(timer);
  }, [generating]);

  function applyStyle(id: SpeechStyleId) {
    setStyle(id);
    const defaults = STYLE_DEFAULTS[id];
    setSpeed(defaults.speed);
    setPitch(defaults.pitch);
    setIntensity(defaults.intensity);
  }
  function selectVoice(id: string) {
    stopPreview();
    setSelected(id);
    setExpanded(false);
    notify('');
    if (id === 'signature:sagal') applyStyle('storytelling');
    if (id === 'Puck' || id === 'Aoede') applyStyle('funny');
  }
  function insertSample() {
    if (style === 'conversation') {
      const first = speakers[0]?.name || 'Cabdi'; const second = speakers[1]?.name || 'Sagal';
      setText(language === 'Somali' ? `${first}: Asc ${second}, sidee tahay maanta?\n\n${second}: Wcs ${first}, waan fiicanahay. Adiguna sidee tahay?\n\n${first}: Aniguna waan fiicanahay. Maxaad maanta qabanaysaa?\n\n${second}: Waxaan rabaa inaan kula sheekaysto.` : `${first}: Hello ${second}, how are you today?\n\n${second}: Hello ${first}, I’m well. How are you?\n\n${first}: I’m well too. What are your plans today?\n\n${second}: I’d like to have a chat with you.`);
    } else if (language === 'English') setText('Good morning. Welcome to Tayto. Turn your words into speech, listen, and share your story.');
    else { setText(selected === 'signature:sagal' ? SAGAL_STORY : sample); if (selected === 'signature:sagal') applyStyle('storytelling'); }
    editor.current?.focus(); notify('A sample has been inserted. Edit it however you like.');
  }
  async function generate() {
    if (generating || !text.trim() || count > MAX_TEXT_CHARS) return;
    let turns;
    try { turns = style === 'conversation' ? parseDialogue(text, speakers) : [{ text, voice: selected, name: voiceLabel }]; }
    catch (e) { notify(messageOf(e), true); return; }
    const label = style === 'conversation' ? speakers.map(s => s.name.trim()).join(' & ') : voiceLabel;
    const selectedDialect = dialect;
    const selectedLanguage = language;
    const guidance = deliveryGuidance(style, language, speed, pitch, intensity);
    const styleLabel = SPEECH_STYLES.find(s => s.id === style)?.label ?? 'Standard';
    stopPreview();
    progressPhase.current = { completed: 0, total: turns.length, startedAt: Date.now() };
    setProgress(0);
    setGenerating(true); notify('Sending your text to Google Gemini to generate speech…');
    player.current?.pause(); release(result?.url); setResult(null);
    try {
      const segments: Uint8Array[] = []; let totalBytes = 0;
      for (const [index, turn] of turns.entries()) {
        if (turns.length > 1) notify(`Creating dialogue ${index + 1} / ${turns.length} · ${turn.name}…`);
        const response = await callGemini({ data: { action: 'speech', text: turn.text, voice: turn.voice, style: guidance, dialect: selectedLanguage === 'Somali' && selectedDialect === 'banaadiri' ? 'banaadiri' : 'standard' } });
        if (!response.ok) throw new Error(response.error);
        const encoded = 'audio' in response ? response.audio : undefined;
        if (!encoded) throw new Error('Google returned no playable WAV audio. Please try again.');
        const bytes = new Uint8Array(await audioBlob(encoded).arrayBuffer());
        if (bytes.length < 48 || String.fromCharCode(...bytes.subarray(0, 4)) !== 'RIFF' || String.fromCharCode(...bytes.subarray(8, 12)) !== 'WAVE') throw new Error('The response was not a valid WAV file. Please try again or choose another voice.');
        totalBytes += bytes.length;
        if (totalBytes > 40_000_000) throw new Error('Dialogue audio is too large. Use a shorter conversation.');
        segments.push(bytes);
        progressPhase.current = { completed: index + 1, total: turns.length, startedAt: Date.now() };
        setProgress(estimateGenerationProgress(index + 1, turns.length, 0));
      }
      const combined = combineDialogueWavs(segments);
      const blob = new Blob([combined], { type: 'audio/wav' });
      const url = keepBlob(blob);
      setResult({ url, filename: makeAudioFilename(label), details: `${label} · ${selectedLanguage === 'English' ? 'English' : selectedDialect === 'banaadiri' ? 'Banaadiri · experimental' : 'Standard Somali'} · ${styleLabel} · WAV` });
      setProgress(100);
      notify('Your speech is ready. Listen or download the WAV file.');
    } catch (e) { notify(messageOf(e), true); }
    finally { setGenerating(false); }
  }
  return <div className="studio shell">
    <header className="topbar"><a className="brand" href="#top" aria-label="Tayto home"><img className="brand-image" src={resolveAssetUrl(logo.url)} alt="Tayto" /></a><span className="model-chip"><span className="chip-dot" />GEMINI TTS</span></header>
    <main id="top">
      <section className="workspace" aria-label="Text and voice settings">
        <article className="panel editor-panel">
          <div className="panel-heading"><div><h1>{language} text to speech</h1><p className="editor-subtitle">{style === 'conversation' ? 'Write your dialogue in order, using each character’s name.' : 'Add your script, then choose a voice and style.'}</p></div><select className="language-pill" aria-label="Speech language" value={language} disabled={generating} onChange={e => setLanguage(e.target.value === 'English' ? 'English' : 'Somali')}><option value="Somali">Somali</option><option value="English">English</option></select></div>
          <label className="sr-only" htmlFor="text-input">{style === 'conversation' ? 'Conversation dialogue' : `${language} text to convert to speech`}</label>
          <textarea ref={editor} id="text-input" placeholder={style === 'conversation' ? `${speakers[0]?.name || 'Cabdi'}: …\n${speakers[1]?.name || 'Sagal'}: …` : `Type or paste ${language} text here…`} spellCheck disabled={generating} value={text} onChange={e => setText([...e.target.value].slice(0, MAX_TEXT_CHARS).join(''))} />
          <div className="editor-bottom"><div className="editor-tools"><Button variant="studioText" disabled={generating} onClick={insertSample}><Sparkles />Insert sample</Button><span className="tool-divider" /><Button variant="studioMuted" disabled={generating} onClick={() => { setText(''); editor.current?.focus(); notify('The text field has been cleared.'); }}>Clear</Button></div><div className="editor-actions"><span className={`char-count${count >= 4500 ? ' near-limit' : ''}`}><strong>{count.toLocaleString('en-US')}</strong> / 5,000</span><Button variant="studioPrimary" disabled={generating || !text.trim() || count > MAX_TEXT_CHARS} onClick={() => void generate()} aria-label={generating ? 'Generating speech' : 'Generate speech'}>{generating ? <LoaderCircle className="spin" /> : <Play />}<span>{generating ? 'Generating speech…' : 'Generate speech'}</span></Button></div></div>
        </article>
        <StyleSection selected={style} onSelect={id => { stopPreview(); applyStyle(id); notify(''); }} disabled={generating} speakers={speakers} onSpeaker={(index, speaker) => { stopPreview(); setSpeakers(previous => previous.map((s, i) => i === index ? speaker : s)); }} voices={voices} preview={previewButton} speed={speed} pitch={pitch} intensity={intensity} onSpeed={setSpeed} onPitch={setPitch} onIntensity={setIntensity} />
        <aside className="panel voice-panel" aria-label="Voice and delivery settings">
          {style !== 'conversation' && <>
          <div className="panel-heading voice-section-heading"><h2>Choose a voice</h2><Wave /></div>
          <Button variant="studioPicker" disabled={generating} aria-expanded={expanded} aria-controls="voice-list" onClick={() => setExpanded(!expanded)}><span className="voice-picker-current"><small>Selected voice</small><strong>{voiceLabel}</strong></span><span className="voice-picker-action">Browse voices<ChevronDown /></span></Button>
          {previewButton(selected, voiceLabel, true)}
          {profile && <p className="field-note">Muunad hore · English{profile.id === 'sagal' ? ' · Sheekadaada Storytelling weli lama duubin: xadka Google ayaa dhammaaday.' : ''}</p>}
          {previewError && <p className="preview-error" role="status">{previewError}</p>}
          {expanded && <div className="voice-list" id="voice-list" role="group" aria-label="Available Somali and signature voices">
            {voices.map(v => <div key={v.id} className="voice-option"><Button variant="studioVoice" aria-pressed={selected === v.id} onClick={() => selectVoice(v.id)} disabled={generating}><span className="voice-avatar">{v.label[0]}</span><span className="voice-description"><strong>{v.label}</strong><small>{v.description}</small></span><span className="voice-check">{selected === v.id && <Check />}</span></Button>{previewButton(v.id, v.label)}</div>)}
          </div>}
          </>}
          {language === 'Somali' ? <div className="style-control"><label htmlFor="dialect-select"><span className="style-title">DIALECT</span><span className="style-note">Regional guidance</span></label><div className="select-wrap"><select id="dialect-select" value={dialect} disabled={generating} onChange={e => setDialect(e.target.value)}><option value="standard">Standard Somali</option><option value="banaadiri">Banaadiri (experimental)</option></select><ChevronDown /></div><p className="field-note">Banaadiri guidance is experimental; pronunciation may be inaccurate.</p></div> : <p className="field-note">English speech · the same voices and expressive styles.</p>}
        </aside>
      </section>
      <section className="panel result-panel" aria-labelledby="result-heading"><div className="result-heading"><div><div className="section-kicker">YOUR AUDIO</div><h2 id="result-heading">Generated speech</h2></div><span className={`result-badge${generating ? ' generating' : error ? ' error' : result ? ' complete' : ''}`}>{generating ? 'GENERATING' : error ? 'ERROR' : result ? 'COMPLETE' : 'READY'}</span></div>
        {(generating || result || (error && progress > 0)) && <div className={`generation-progress${error && !result ? ' failed' : ''}`}>
          <div className="generation-progress-heading"><span>{result ? 'Speech ready' : error ? 'Generation interrupted' : 'Generating speech'}</span><strong>{progress}%</strong></div>
          <div className="generation-progress-track" role="progressbar" aria-label="Speech generation progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress} aria-valuetext={`${progress}%${generating ? ' · estimated' : ''}`}><div className="generation-progress-fill" style={{ width: `${progress}%` }} /></div>
          <p>{result ? '100% complete · ready to listen and download' : error ? 'Not completed. Please try again.' : 'Estimated progress · 100% when your audio is ready'}</p>
        </div>}
        {result ? <div className="audio-result"><div className="audio-meta"><span className="audio-file-icon">WAV</span><div><strong>{result.filename}</strong><small>{result.details}</small></div></div><audio ref={player} src={result.url} controls preload="metadata" onPlay={stopPreview} aria-label="Generated speech audio" /><div className="result-actions"><Button variant="studioText" onClick={() => { if (player.current) { player.current.currentTime = 0; void player.current.play().catch(() => notify('Press play on the audio player to listen.')); } }}><RotateCcw />Replay</Button><Button variant="studioMuted" onClick={() => { if (player.current) { player.current.pause(); player.current.currentTime = 0; } }}><Square />Stop</Button><Button variant="studioPrimary" asChild><a href={result.url} download={result.filename}><Download />Download WAV</a></Button></div></div> : <div className="result-empty"><Wave large /><p>{generating ? 'Creating your Somali speech…' : 'Your audio will appear here after generation.'}</p></div>}
        <div className={`status-message${error ? ' error-text' : ''}`} role="status" aria-live="polite">{status}</div>
      </section>
    </main>
  </div>;
}
