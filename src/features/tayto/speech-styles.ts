export const SPEECH_STYLES = [
  { id: 'standard', label: 'Standard', description: 'Natural, clear & conversational', icon: 'normal', guidance: 'Natural, clear, neutral conversational tone' },
  { id: 'energetic', label: 'Excited & energetic', description: 'Enthusiastic, lively & expressive', icon: 'energy', guidance: 'Excited, energetic, lively tone with dynamic intonation' },
  { id: 'storytelling', label: 'Calm storytelling', description: 'Gentle, warm & unhurried', icon: 'story', guidance: 'Calm, warm storytelling with slow, measured pacing' },
  { id: 'sad', label: 'Sad & emotional', description: 'Sensitive, soft & heartfelt', icon: 'sad', guidance: 'Sad, sorrowful, heartfelt tone with soft, slow speech' },
  { id: 'funny', label: 'Funny & humorous', description: 'Playful, cheerful & entertaining', icon: 'funny', guidance: 'Playful, cheerful, humorous tone with comic timing' },
  { id: 'angry', label: 'Angry & intense', description: 'Firm, assertive & powerful', icon: 'angry', guidance: 'Angry, frustrated, forceful tone with sharp emphasis and tense delivery' },
  { id: 'conversation', label: 'Two-person conversation', description: 'Two voices, one natural dialogue', icon: 'call', guidance: 'Natural, friendly telephone conversation with relaxed, responsive phrasing' },
] as const;

export type SpeechStyleId = typeof SPEECH_STYLES[number]['id'];
export type SpeechLanguage = 'Somali' | 'English';
export type DeliverySettings = { speed: string; pitch: string; intensity: string };

/** Give every mode an immediately audible starting point; visitors can still adjust the controls. */
export const STYLE_DEFAULTS: Record<SpeechStyleId, DeliverySettings> = {
  standard: { speed: 'natural', pitch: 'natural', intensity: 'balanced' },
  energetic: { speed: 'faster', pitch: 'higher', intensity: 'expressive' },
  storytelling: { speed: 'slower', pitch: 'lower', intensity: 'balanced' },
  sad: { speed: 'slower', pitch: 'lower', intensity: 'expressive' },
  funny: { speed: 'natural', pitch: 'higher', intensity: 'expressive' },
  angry: { speed: 'natural', pitch: 'lower', intensity: 'expressive' },
  conversation: { speed: 'natural', pitch: 'natural', intensity: 'balanced' },
};

/** Concise, sustained performance attributes match Gemini's speech_metadata style guidance. */
export function deliveryGuidance(id: SpeechStyleId, language: SpeechLanguage, speed = 'natural', pitch = 'natural', intensity = 'balanced') {
  const preset = SPEECH_STYLES.find(p => p.id === id);
  if (!preset) throw new Error('Choose a speaking style.');
  return `${preset.guidance}. Speak ${language} clearly; ${speed} pace; ${pitch} pitch; ${intensity} emotional intensity.`;
}
