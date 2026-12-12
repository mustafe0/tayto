export const TTS_MODEL = 'gemini-3.8-flash-tts';
export const MAX_TEXT_CHARS = 5000;

export const SIGNATURE_VOICES = Object.freeze([
  Object.freeze({
    id: 'dayax',
    label: 'Dayax',
    displayName: 'Tayto Signature — Dayax',
    tagline: 'Moonlit storyteller · warm and velvet-low',
    gender: 'female',
    pitch: 'low',
    persona: 'Intimate storyteller',
    context: 'Somali storytelling and audiobooks',
    description: 'A rounded, warm lower-register voice with a soft texture, patient cadence, and intimate storytelling presence.',
    prompt: 'Create an original fictional feminine Somali storyteller with a low, rounded, velvet-smooth voice, close and intimate like a midnight fireside story. Use slow, graceful phrasing and soft emotional warmth; pronounce Somali naturally and do not imitate any real person.',
  }),
  Object.freeze({
    id: 'hilaac',
    label: 'Hilaac',
    displayName: 'Tayto Signature — Hilaac',
    tagline: 'Bright force · crisp and spirited',
    gender: 'male',
    pitch: 'high',
    persona: 'Expressive presenter',
    context: 'Somali narration and announcements',
    description: 'A clear, forward voice with bright resonance, precise articulation, agile intonation, and confident energy.',
    prompt: 'Create an original fictional masculine Somali presenter with bright, high, electric resonance and crisp, sparkling consonants. Let the rhythm move quickly and confidently while staying smooth and clear in Somali; never imitate a real person or turn it into a caricature.',
  }),
  Object.freeze({
    id: 'badda',
    label: 'Badda',
    displayName: 'Tayto Signature — Badda',
    tagline: 'Deep tide · resonant and composed',
    gender: 'male',
    pitch: 'low',
    persona: 'Reflective narrator',
    context: 'Somali long-form narration',
    description: 'A deep, smooth voice with calm gravity, measured pauses, and a gentle warmth suited to reflective Somali narration.',
    prompt: 'Create an original fictional mature masculine Somali narrator with a deep, rounded, ocean-like baritone and exceptionally smooth vocal texture. Speak in spacious, measured phrases with calm gravity and quiet warmth; pronounce Somali naturally and do not imitate anyone real.',
  }),
  Object.freeze({
    id: 'dabayl',
    label: 'Dabayl',
    displayName: 'Tayto Signature — Dabayl',
    tagline: 'Airy poet · light, flowing and intimate',
    gender: 'female',
    pitch: 'medium',
    persona: 'Airy poet',
    context: 'Somali poetry and intimate narration',
    description: 'A soft, airy feminine voice with flowing phrases, delicate pauses, and close, tender expression.',
    prompt: 'Create an original fictional feminine Somali poetry voice that feels light and close, with an airy, breath-kissed texture and fluid, connected phrases. Keep it tender but clearly articulated, with delicate pauses; do not whisper indistinctly or imitate anyone real.',
  }),
  Object.freeze({
    id: 'sagal',
    label: 'Sagal',
    displayName: 'Tayto Signature — Sagal',
    tagline: 'Sunrise smile · bright, lyrical and warm',
    gender: 'female',
    pitch: 'high',
    persona: 'Lyrical storyteller',
    context: 'Somali greetings, stories, and short narration',
    description: 'A bright, bell-clear feminine voice with a smiling tone, lilting rhythm, and warm midrange body.',
    prompt: 'Create an original fictional feminine Somali voice with a bright, bell-clear top, warm midrange body, and a naturally smiling tone. Give each phrase a gentle lilting rhythm and lively sparkle without sounding childish; pronounce Somali clearly and do not imitate anyone real.',
  }),
  Object.freeze({
    id: 'onkod',
    label: 'Onkod',
    displayName: 'Tayto Signature — Onkod',
    tagline: 'Thunder storyteller · smoky, grounded and cinematic',
    gender: 'male',
    pitch: 'low',
    persona: 'Cinematic storyteller',
    context: 'Somali epics and dramatic narration',
    description: 'A textured, smoky masculine low voice with deliberate emphasis and a grounded cinematic presence.',
    prompt: 'Create an original fictional masculine Somali storyteller with a low, smoky, lightly textured voice and a grounded, cinematic presence. Use deliberate emphasis and controlled intensity rather than shouting; speak natural, intelligible Somali and do not imitate anyone real.',
  }),
]);

/** Build a persisted Gemini Voice Design request for a known Tayto signature persona. */
export function buildVoiceDesignRequest(profileId: string) {
  const profile = SIGNATURE_VOICES.find((voice) => voice.id === profileId);
  if (!profile) throw new RangeError('Unsupported signature voice.');

  return {
    store: true,
    voice: {
      model: TTS_MODEL,
      type: 'prompted',
      display_name: profile.displayName,
      gender: profile.gender,
      pitch: profile.pitch,
      persona: profile.persona,
      context: profile.context,
      description: profile.description,
      prompted: { input: profile.prompt },
    },
  };
}

/** Add optional regional phrasing guidance without adding directions to the spoken transcript. */
export function composeSpeechStyle(deliveryStyle: string, dialect = 'standard') {
  if (typeof deliveryStyle !== 'string' || !deliveryStyle.trim()) throw new TypeError('A delivery style must be selected.');
  if (dialect !== 'standard' && dialect !== 'banaadiri') throw new TypeError('Unsupported Somali dialect selection.');
  if (dialect === 'banaadiri') {
    return `${deliveryStyle.trim()}; Banaadiri phrasing, clear and respectful`;
  }
  return deliveryStyle.trim();
}

/** Build a WAV filename from the selected prebuilt voice's display name. */
export function makeAudioFilename(voiceName: string, date = new Date()) {
  const nameSlug = String(voiceName || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 24);
  const stamp = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'UTC', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
  }).format(date).replace(/[: ]/g, '-');
  return `tayto${nameSlug ? `-${nameSlug}` : ''}-${stamp}.wav`;
}

/** Build a single-speaker Gemini Interactions API request without altering the transcript. */
export function buildSpeechRequest(text: string, voice: string, style: string) {
  if (typeof text !== 'string' || !text.trim()) throw new TypeError('Transcript is required.');
  if ([...text].length > MAX_TEXT_CHARS) throw new RangeError(`Transcript exceeds ${MAX_TEXT_CHARS} characters.`);
  if (typeof voice !== 'string' || !voice.trim()) throw new TypeError('A voice ID must be selected.');
  if (typeof style !== 'string' || !style.trim()) throw new TypeError('A delivery style must be selected.');

  return {
    model: TTS_MODEL,
    input: [{
      type: 'user_input',
      content: [{
        type: 'text',
        text,
        annotations: [{ type: 'speech_metadata', style }],
      }],
    }],
    response_format: { type: 'audio', mime_type: 'audio/wav' },
    generation_config: { speech_config: [{ voice }] },
  };
}

/** Read the audio block from a Gemini Interactions response, including REST step output. */
export function extractAudioBase64(response: unknown): string | null {
  const found: string[] = [];
  const visited = new Set<object>();
  function walk(value: unknown, audioContext = false, depth = 0): void {
    if (!value || depth > 10) return;
    if (Array.isArray(value)) { for (const item of value) walk(item, audioContext, depth + 1); return; }
    if (typeof value !== 'object' || visited.has(value)) return;
    visited.add(value);
    const record = value as Record<string, unknown>;
    const type = String(record['type'] || '').toLowerCase();
    const mime = String(record['mime_type'] || record['mimeType'] || record['content_type'] || '').toLowerCase();
    const isAudio = audioContext || type.includes('audio') || mime.startsWith('audio/');
    if (isAudio && typeof record['data'] === 'string' && record['data'].length) found.push(record['data']);
    for (const [key, child] of Object.entries(record)) walk(child, isAudio || key === 'output_audio' || key === 'outputAudio', depth + 1);
  }
  walk(response);
  return found[0] || null;
}
