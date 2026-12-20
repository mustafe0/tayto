export const SPEECH_STYLES = [
  { id: 'standard', label: 'Standard', description: 'Natural, clear & conversational', icon: 'normal', guidance: 'Natural, clear, neutral everyday conversation; balanced pace, smooth diction, no dramatic emotion.' },
  { id: 'energetic', label: 'Excited & energetic', description: 'Enthusiastic, lively & expressive', icon: 'energy', guidance: 'Enthusiastic, energetic delivery with dynamic intonation and emphasis on exciting moments; clear diction, no unnecessary shouting.' },
  { id: 'storytelling', label: 'Calm storytelling', description: 'Gentle, warm & unhurried', icon: 'story', guidance: 'Warm, expressive storytelling with measured pacing; calm, gentle, soothing tone, slow smooth phrases and natural sentence pauses.' },
  { id: 'sad', label: 'Sad & emotional', description: 'Sensitive, soft & heartfelt', icon: 'sad', guidance: 'Sensitive, sorrowful, heartfelt delivery; softer, slightly slower speech, emotional pauses and subtle pitch variation, no artificial crying.' },
  { id: 'funny', label: 'Funny & humorous', description: 'Playful, cheerful & entertaining', icon: 'funny', guidance: 'Friendly, cheerful, playful humor; expressive intonation, punchline emphasis and natural comedic pauses, no continuous laughter or exaggeration.' },
  { id: 'angry', label: 'Angry & intense', description: 'Firm, assertive & powerful', icon: 'angry', guidance: 'Firm, intense, assertive anger and frustration; sharper emphasis and controlled emotional intensity, clear pronunciation, no uncontrolled shouting.' },
  { id: 'conversation', label: 'Two-person conversation', description: 'Two voices, one natural dialogue', icon: 'call', guidance: 'Natural telephone conversation between friends; responsive, conversational phrasing and relaxed pauses; speak only the assigned dialogue.' },
] as const;

export type SpeechStyleId = typeof SPEECH_STYLES[number]['id'];
export type SpeechLanguage = 'Somali' | 'English';
export function deliveryGuidance(id: SpeechStyleId, language: SpeechLanguage, speed = 'natural', pitch = 'natural', intensity = 'balanced') {
  const preset = SPEECH_STYLES.find(p => p.id === id);
  if (!preset) throw new Error('Choose a speaking style.');
  return `${preset.guidance} Speak ${language} clearly. Pace: ${speed}; pitch: ${pitch}; emotion: ${intensity}.`;
}