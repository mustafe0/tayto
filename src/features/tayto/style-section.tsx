import { AudioLines, BookOpen, Check, Flame, Heart, MessageCircle, Smile, Volume2, Zap } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { SPEECH_STYLES } from './speech-styles';
import type { SpeechStyleId } from './speech-styles';
import type { DialogueSpeaker } from './conversation';

const icons = { normal: Volume2, energy: Zap, story: BookOpen, sad: Heart, funny: Smile, angry: Flame, call: MessageCircle };
type Props = {
  selected: SpeechStyleId; onSelect: (id: SpeechStyleId) => void; disabled: boolean;
  speakers: readonly DialogueSpeaker[]; onSpeaker: (index: number, speaker: DialogueSpeaker) => void;
  voices: readonly { id: string; label: string; description: string }[];
  preview: (id: string, label: string) => ReactNode;
  speed: string; pitch: string; intensity: string;
  onSpeed: (value: string) => void; onPitch: (value: string) => void; onIntensity: (value: string) => void;
};
export function StyleSection(props: Props) {
  return <section className="panel delivery-panel" aria-labelledby="delivery-heading">
    <div className="panel-heading delivery-heading"><div className="delivery-title"><span className="delivery-symbol"><AudioLines /></span><div><h2 id="delivery-heading">Speaking style</h2><p className="editor-subtitle">Choose how your words should sound.</p></div></div><span className="section-kicker">7 STYLES</span></div>
    <div className="delivery-grid" role="group" aria-label="Speaking styles">
      {SPEECH_STYLES.map(preset => { const Icon = icons[preset.icon]; return <Button key={preset.id} variant="ghost" className={`delivery-card${preset.id === 'conversation' ? ' delivery-conversation' : ''}`} aria-pressed={props.selected === preset.id} disabled={props.disabled} onClick={() => props.onSelect(preset.id)}><span className="delivery-card-icon"><Icon /></span><span className="delivery-card-copy"><strong>{preset.label}</strong><small>{preset.description}</small></span><span className="delivery-check">{props.selected === preset.id && <Check />}</span></Button>; })}
    </div>
    {props.selected === 'conversation' && <div className="conversation-setup">
      <div className="conversation-heading"><h3>Your two speakers</h3><span>Separate voices · one conversation</span></div>
      <div className="speaker-grid">{props.speakers.map((speaker, index) => {
        const voice = props.voices.find(v => v.id === speaker.voice);
        return <div key={index} className="speaker-card" role="group" aria-label={`Speaker ${index + 1}`}>
          <div className="speaker-card-top"><span className="voice-avatar">{speaker.name.trim()[0] ?? (index + 1)}</span><div className="voice-description"><strong>{voice?.label}</strong><small>{voice?.description}</small></div>{props.preview(speaker.voice, voice?.label ?? speaker.name)}</div>
          <label htmlFor={`speaker-name-${index}`}>Character name</label><input id={`speaker-name-${index}`} aria-label={`Speaker ${index + 1} name`} value={speaker.name} maxLength={40} disabled={props.disabled} onChange={e => props.onSpeaker(index, { ...speaker, name: e.target.value })} />
          <label htmlFor={`speaker-voice-${index}`}>Voice</label><select id={`speaker-voice-${index}`} aria-label={`Speaker ${index + 1} voice`} value={speaker.voice} disabled={props.disabled} onChange={e => props.onSpeaker(index, { ...speaker, voice: e.target.value })}>{props.voices.map(v => <option key={v.id} value={v.id} disabled={props.speakers.some((other, i) => i !== index && other.voice === v.id)}>{v.label} · {v.description.split(' · ')[0]}</option>)}</select>
        </div>;
      })}</div>
      <p className="field-note">Write the dialogue above as “{props.speakers[0]?.name || 'Speaker 1'}: …” and “{props.speakers[1]?.name || 'Speaker 2'}: …”, in speaking order. Names are not read aloud. Up to 24 turns and 5,000 characters.</p>
    </div>}
    <div className="delivery-controls">
      <label>Speaking speed<select aria-label="Speaking speed" value={props.speed} disabled={props.disabled} onChange={e => props.onSpeed(e.target.value)}><option value="natural">Natural</option><option value="slower">Slower</option><option value="faster">Faster</option></select></label>
      <label>Pitch<select aria-label="Pitch" value={props.pitch} disabled={props.disabled} onChange={e => props.onPitch(e.target.value)}><option value="natural">Natural</option><option value="lower">Lower</option><option value="higher">Higher</option></select></label>
      <label>Emotion<select aria-label="Emotional intensity" value={props.intensity} disabled={props.disabled} onChange={e => props.onIntensity(e.target.value)}><option value="balanced">Balanced</option><option value="subtle">Subtle</option><option value="expressive">Expressive</option></select></label>
    </div>
    <p className="field-note">Delivery and emotion guide Gemini’s performance; exact speed, pitch and emotional results may vary. Saved voice previews demonstrate the voice, not the selected style.</p>
  </section>;
}