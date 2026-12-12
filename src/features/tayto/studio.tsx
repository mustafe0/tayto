import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Download, Link2, LoaderCircle, Play, RotateCcw, Sparkles, Square, Trash2, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import logo from '@/assets/tayto-logo.png.asset.json';
import { buildSpeechRequest, buildVoiceDesignRequest, composeSpeechStyle, extractAudioBase64, makeAudioFilename, MAX_TEXT_CHARS, SIGNATURE_VOICES } from './tts-core';

const voices = [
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
const signatureOrder = ['onkod', 'sagal', 'dabayl', 'badda', 'hilaac', 'dayax'];
const sample = 'Subax wanaagsan. Ku soo dhowow Tayto. Qoraalka aad qorto wuxuu isu beddeli karaa maqal, si aad u dhageysato oo ula wadaagto qof kasta.';
type GoogleVoice = { id?: string; name?: string; display_name?: string; type?: string; prompted?: { input?: string }; sample_audio?: { data?: string; mime_type?: string } };
type VoiceState = { id?: string; sampleUrl?: string; message: string };
type AudioResult = { url: string; filename: string; details: string };

function providerError(status: number): string {
  if (status === 400 || status === 404) return 'The request was rejected. Check that Gemini TTS is enabled for your Google AI Studio project, then try again.';
  if (status === 401 || status === 403) return 'Your API key was rejected or is not allowed to use this model. Check your Gemini API key and TTS access in Google AI Studio.';
  if (status === 429) return 'The request limit or quota has been reached. Wait a moment or check your Google AI Studio API quota.';
  if (status >= 500) return 'Google Gemini is temporarily unavailable. Please try again shortly.';
  return `Google Gemini request failed (HTTP ${status}). Please try again.`;
}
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
  const [keyInput, setKeyInput] = useState('');
  const key = useRef('');
  const keyVersion = useRef(0);
  const [connected, setConnected] = useState(false);
  const [selected, setSelected] = useState('Charon');
  const [expanded, setExpanded] = useState(false);
  const [style, setStyle] = useState(styles[0]?.[0] ?? 'clear, natural Somali speech with careful pronunciation');
  const [dialect, setDialect] = useState('standard');
  const [generating, setGenerating] = useState(false);
  const [busyVoice, setBusyVoice] = useState<string | null>(null);
  const busy = useRef(false);
  const [signatureStates, setSignatureStates] = useState<Record<string, VoiceState>>({});
  const [result, setResult] = useState<AudioResult | null>(null);
  const [status, setStatus] = useState('');
  const [error, setError] = useState(false);
  const player = useRef<HTMLAudioElement>(null);
  const editor = useRef<HTMLTextAreaElement>(null);
  const urls = useRef(new Set<string>());
  const profile = SIGNATURE_VOICES.find(v => `signature:${v.id}` === selected);
  const voiceLabel = profile?.label ?? voices.find(v => v.id === selected)?.label ?? 'Cabdi';
  const count = [...text].length;
  function notify(message: string, isError = false) { setStatus(message); setError(isError); }
  function release(url?: string) { if (url) { URL.revokeObjectURL(url); urls.current.delete(url); } }
  function keepBlob(blob: Blob) { const url = URL.createObjectURL(blob); urls.current.add(url); return url; }
  useEffect(() => {
    const activeUrls = urls.current;
    function clearKey() { key.current = ''; keyVersion.current += 1; }
    window.addEventListener('pagehide', clearKey);
    return () => { clearKey(); window.removeEventListener('pagehide', clearKey); for (const url of activeUrls) URL.revokeObjectURL(url); };
  }, []);

  async function google(path: string, method = 'GET', body?: unknown): Promise<unknown> {
    const currentKey = key.current;
    if (!currentKey) throw new Error('Connect your Gemini API key first.');
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta${path}`, {
      method, headers: { 'x-goog-api-key': currentKey, ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    if (!response.ok) throw new Error(providerError(response.status));
    if (method === 'DELETE') return null;
    return response.json();
  }
  async function prepareSignature(id: string): Promise<string | null> {
    if (busy.current) return null;
    const persona = SIGNATURE_VOICES.find(v => v.id === id);
    if (!persona || !key.current) return null;
    const version = keyVersion.current;
    busy.current = true; setBusyVoice(id);
    setSignatureStates(prev => ({ ...prev, [id]: { ...prev[id], message: 'Checking your Google project for this voice…' } }));
    try {
      const query = new URLSearchParams({ type: 'prompted', search: persona.displayName, page_size: '1000' });
      const listing = await google(`/voices?${query}`) as { voices?: GoogleVoice[] };
      const existing = listing.voices?.find(v => v.display_name === persona.displayName && v.type === 'prompted' && v.prompted?.input === persona.prompt);
      const existingId = existing?.id ?? existing?.name?.split('/').pop();
      const voice = existingId ? { ...existing, ...await google(`/voices/${encodeURIComponent(existingId)}`) as GoogleVoice } : await google('/voices', 'POST', buildVoiceDesignRequest(id)) as GoogleVoice;
      if (version !== keyVersion.current) return null;
      const voiceId = voice.id ?? voice.name?.split('/').pop();
      if (!voiceId) throw new Error('Google did not return a custom voice ID. Please try again.');
      const sampleUrl = voice.sample_audio?.data ? keepBlob(audioBlob(voice.sample_audio.data, voice.sample_audio.mime_type)) : undefined;
      setSignatureStates(prev => { release(prev[id]?.sampleUrl); return { ...prev, [id]: { id: voiceId, ...(sampleUrl ? { sampleUrl } : {}), message: existingId ? 'Found and reused your matching saved voice.' : 'Created and saved to your Google project. Future selections will reuse it.' } }; });
      return voiceId;
    } catch (e) {
      if (version === keyVersion.current) { const message = messageOf(e); setSignatureStates(prev => ({ ...prev, [id]: { message } })); notify(message, true); }
      return null;
    } finally { busy.current = false; setBusyVoice(null); }
  }
  function selectVoice(id: string) {
    setSelected(id);
    if (id.startsWith('signature:')) {
      const signatureId = id.slice(10);
      if (key.current) void prepareSignature(signatureId);
      else { setSignatureStates(prev => ({ ...prev, [signatureId]: { message: 'Connect your Gemini API key to create or reuse this voice before generating speech.' } })); notify('This voice is selected. Connect your Gemini API key before generating speech.'); }
    } else {
      setExpanded(false);
      if (id === 'Puck') setStyle('playful, amused, lightly comedic');
      if (id === 'Aoede') setStyle('cheerful, warm, lightly comedic');
    }
  }
  function connect(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (connected) {
      key.current = ''; keyVersion.current += 1; setConnected(false); setKeyInput('');
      for (const state of Object.values(signatureStates)) release(state.sampleUrl);
      setSignatureStates({});
      notify('Your API key has been removed from this tab.');
      return;
    }
    const candidate = keyInput.trim();
    if (candidate.length < 20 || /\s/.test(candidate)) { notify('That key does not look valid. Paste the full Gemini API key without spaces.', true); return; }
    key.current = candidate; keyVersion.current += 1; setKeyInput(''); setConnected(true);
    notify('Your key is held in this tab only. Google will validate it when you generate speech.');
    if (profile) void prepareSignature(profile.id);
  }
  async function deleteVoice(id: string) {
    const state = signatureStates[id];
    const persona = SIGNATURE_VOICES.find(v => v.id === id);
    if (!state?.id || !persona || !key.current || busy.current || !window.confirm(`Delete ${persona.label} from your Google AI Studio project? This cannot be undone.`)) return;
    const version = keyVersion.current;
    busy.current = true; setBusyVoice(id);
    try {
      await google(`/voices/${encodeURIComponent(state.id)}`, 'DELETE');
      if (version !== keyVersion.current) return;
      release(state.sampleUrl);
      setSignatureStates(prev => ({ ...prev, [id]: { message: 'Deleted from your Google project.' } }));
      setSelected(prev => prev === `signature:${id}` ? 'Charon' : prev);
      notify('Deleted from your Google project.');
    } catch (e) { notify(messageOf(e), true); }
    finally { busy.current = false; setBusyVoice(null); }
  }
  async function generate() {
    if (!key.current || generating || busy.current || !text.trim() || count > MAX_TEXT_CHARS) return;
    const version = keyVersion.current;
    const label = voiceLabel;
    const selectedDialect = dialect;
    setGenerating(true); notify('Sending your text to Google Gemini to generate speech…');
    player.current?.pause(); release(result?.url); setResult(null);
    try {
      const voiceId = profile ? signatureStates[profile.id]?.id ?? await prepareSignature(profile.id) : selected;
      if (!voiceId) throw new Error('Could not prepare the selected signature voice. Please try again.');
      if (version !== keyVersion.current) return;
      const response = await google('/interactions', 'POST', buildSpeechRequest(text, voiceId, composeSpeechStyle(style, selectedDialect)));
      if (version !== keyVersion.current) return;
      const encoded = extractAudioBase64(response);
      if (!encoded) throw new Error('Google returned no playable WAV audio. Check your model access and try again.');
      const blob = audioBlob(encoded);
      const bytes = new Uint8Array(await blob.arrayBuffer());
      if (bytes.length < 48 || String.fromCharCode(...bytes.subarray(0, 4)) !== 'RIFF' || String.fromCharCode(...bytes.subarray(8, 12)) !== 'WAVE') throw new Error('The response was not a valid WAV file. Please try again or choose another voice.');
      const url = keepBlob(blob);
      setResult({ url, filename: makeAudioFilename(label), details: `${label} · ${selectedDialect === 'banaadiri' ? 'Banaadiri · experimental' : 'Standard Somali'} · WAV` });
      notify('Your speech is ready. Listen or download the WAV file.');
    } catch (e) { if (version === keyVersion.current) notify(messageOf(e), true); }
    finally { setGenerating(false); }
  }
  const hint = generating ? 'Generating your speech…' : !connected ? profile ? 'Connect your Gemini API key to create and use this signature voice.' : 'Connect your Gemini API key to start generating speech.' : !text.trim() ? 'Enter Somali text to enable speech generation.' : 'Your text is sent directly to Google Gemini TTS.';
  return <div className="studio shell">
    <header className="topbar"><a className="brand" href="#top" aria-label="Tayto home"><img className="brand-image" src={logo.url} alt="Tayto" /></a><span className="model-chip"><span className="chip-dot" />GEMINI TTS</span></header>
    <main id="top">
      <section className="workspace" aria-label="Text and voice settings">
        <article className="panel editor-panel">
          <div className="panel-heading"><div><h1>Somali text to speech</h1><p className="editor-subtitle">Add your script, then choose a voice and style.</p></div><span className="language-pill"><span className="chip-dot" />Somali</span></div>
          <label className="sr-only" htmlFor="text-input">Somali text to convert to speech</label>
          <textarea ref={editor} id="text-input" placeholder="Type or paste Somali text here…" spellCheck value={text} onChange={e => setText([...e.target.value].slice(0, MAX_TEXT_CHARS).join(''))} />
          <div className="editor-bottom"><div className="editor-tools"><Button variant="studioText" onClick={() => { setText(sample); editor.current?.focus(); notify('A Somali sample has been inserted. Edit it however you like.'); }}><Sparkles />Insert sample</Button><span className="tool-divider" /><Button variant="studioMuted" onClick={() => { setText(''); editor.current?.focus(); notify('The text field has been cleared.'); }}>Clear</Button></div><div className="editor-actions"><span className={`char-count${count >= 4500 ? ' near-limit' : ''}`}><strong>{count.toLocaleString('en-US')}</strong> / 5,000</span><Button variant="studioPrimary" disabled={!connected || generating || busyVoice !== null || !text.trim() || count > MAX_TEXT_CHARS} onClick={() => void generate()} aria-label={generating ? 'Generating speech' : 'Generate speech'}>{generating ? <LoaderCircle className="spin" /> : <Play />}<span>{generating ? 'Generating speech…' : 'Generate speech'}</span></Button></div></div>
        </article>
        <aside className="panel voice-panel" aria-label="Voice and delivery settings">
          <div className="panel-heading voice-section-heading"><h2>Choose a voice</h2><Wave /></div>
          <Button variant="studioPicker" aria-expanded={expanded} aria-controls="voice-list" onClick={() => setExpanded(!expanded)}><span className="voice-picker-current"><small>Selected voice</small><strong>{voiceLabel}</strong></span><span className="voice-picker-action">Browse voices<ChevronDown /></span></Button>
          {expanded && <div className="voice-list" id="voice-list" role="group" aria-label="Available Somali and signature voices">
            {voices.map(v => <Button key={v.id} variant="studioVoice" aria-pressed={selected === v.id} onClick={() => selectVoice(v.id)} disabled={busyVoice !== null || generating}><span className="voice-avatar">{v.label[0]}</span><span className="voice-description"><strong>{v.label}</strong><small>{v.description}</small></span><span className="voice-check">{selected === v.id && <Check />}</span></Button>)}
            <p className="signature-notice">Select a signature voice to create or reuse it. Google stores it in your project for up to one year of inactivity (200-voice project limit); provider limits or charges may apply. Not a clone of a real person.</p>
            {signatureOrder.map(id => { const v = SIGNATURE_VOICES.find(item => item.id === id); if (!v) return null; const state = signatureStates[id]; const active = selected === `signature:${id}`; return <div key={id} className="signature-card"><Button variant="studioVoice" aria-pressed={active} aria-expanded={active} disabled={busyVoice !== null || generating} onClick={() => selectVoice(`signature:${id}`)}><span className="voice-avatar signature-avatar">{v.label[0]}</span><span className="voice-description"><strong>{v.label}</strong><small>Signature · {v.tagline.split(' · ')[1]}</small></span><span className="voice-check">{active && <Check />}</span></Button>{active && <div className="signature-tools">{state?.sampleUrl && <audio controls src={state.sampleUrl} aria-label={`${v.label} voice sample`} />}<p role="status">{state?.message}</p>{state?.id && <Button variant="studioMuted" disabled={!connected || busyVoice !== null || generating} onClick={() => void deleteVoice(id)}><Trash2 />Delete from Google project</Button>}</div>}</div>; })}
          </div>}
          <div className="style-control"><label htmlFor="style-select"><span className="style-title">SPEAKING STYLE</span><span className="style-note">How should it sound?</span></label><div className="select-wrap"><select id="style-select" value={style} disabled={generating} onChange={e => setStyle(e.target.value)}>{styles.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select><ChevronDown /></div><p className="field-note">Playful styles affect delivery; actual laughter is not guaranteed.</p></div>
          <div className="style-control"><label htmlFor="dialect-select"><span className="style-title">DIALECT</span><span className="style-note">Regional guidance</span></label><div className="select-wrap"><select id="dialect-select" value={dialect} disabled={generating} onChange={e => setDialect(e.target.value)}><option value="standard">Standard Somali</option><option value="banaadiri">Banaadiri (experimental)</option></select><ChevronDown /></div><p className="field-note">Banaadiri guidance is experimental; pronunciation may be inaccurate.</p></div>
        </aside>
      </section>
      <section className="connection-card" aria-labelledby="connection-title"><div className="connection-icon"><Link2 /></div><div className="connection-copy"><div className="connection-title-row"><h2 id="connection-title">{connected ? 'Gemini connected' : 'Connect Gemini'}</h2><span className={`connection-state${connected ? ' connected' : ''}`}><span />{connected ? 'Connected' : 'Not connected'}</span></div><p>Enter a Google AI Studio API key to generate speech. Your key stays in this tab and is never saved by the app.</p></div><form className="key-form" onSubmit={connect}><label className="sr-only" htmlFor="api-key">Gemini API key</label><input id="api-key" type="password" placeholder={connected ? 'Key is held safely in this tab' : 'Paste your Gemini API key'} autoComplete="off" autoCapitalize="off" spellCheck={false} value={keyInput} disabled={connected} onChange={e => setKeyInput(e.target.value)} /><Button variant={connected ? 'studioRemove' : 'studioPrimary'} type="submit">{connected ? 'Remove key' : 'Connect'}</Button></form><div className="connection-footnote"><Info />Your key and text are sent directly to Google. Provider limits and charges may apply.</div></section>
      <div className="create-row"><Sparkles /><span>AI voice · {profile ? 'Gemini-designed signature voice' : 'prebuilt synthetic voice'}</span></div><p className="action-hint">{hint}</p>
      <section className="panel result-panel" aria-labelledby="result-heading"><div className="result-heading"><div><div className="section-kicker">YOUR AUDIO</div><h2 id="result-heading">Generated speech</h2></div><span className={`result-badge${generating ? ' generating' : error ? ' error' : result ? ' complete' : ''}`}>{generating ? 'GENERATING' : error ? 'ERROR' : result ? 'COMPLETE' : 'READY'}</span></div>
        {result ? <div className="audio-result"><div className="audio-meta"><span className="audio-file-icon">WAV</span><div><strong>{result.filename}</strong><small>{result.details}</small></div></div><audio ref={player} src={result.url} controls preload="metadata" aria-label="Generated speech audio" /><div className="result-actions"><Button variant="studioText" onClick={() => { if (player.current) { player.current.currentTime = 0; void player.current.play().catch(() => notify('Press play on the audio player to listen.')); } }}><RotateCcw />Replay</Button><Button variant="studioMuted" onClick={() => { if (player.current) { player.current.pause(); player.current.currentTime = 0; } }}><Square />Stop</Button><Button variant="studioPrimary" asChild><a href={result.url} download={result.filename}><Download />Download WAV</a></Button></div></div> : <div className="result-empty"><Wave large /><p>{generating ? 'Creating your Somali speech…' : 'Your audio will appear here after generation.'}</p></div>}
        <div className={`status-message${error ? ' error-text' : ''}`} role="status" aria-live="polite">{status}</div>
      </section>
    </main>
  </div>;
}
