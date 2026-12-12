import { test } from 'vitest';
import assert from 'node:assert/strict';
import { buildSpeechRequest, buildVoiceDesignRequest, composeSpeechStyle, extractAudioBase64, makeAudioFilename, MAX_TEXT_CHARS, SIGNATURE_VOICES, TTS_MODEL } from './tts-core';

test('builds a stored prompted-voice request for each fictional signature persona', () => {
  assert.deepEqual(SIGNATURE_VOICES.map((voice) => voice.label), ['Ubax', 'Hilaac', 'Badda', 'Dabayl', 'Sagal', 'Onkod']);
  for (const profile of SIGNATURE_VOICES) {
    const request = buildVoiceDesignRequest(profile.id);
    assert.equal(request.store, true);
    assert.equal(request.voice.model, TTS_MODEL);
    assert.equal(request.voice.type, 'prompted');
    assert.equal(request.voice.display_name, profile.displayName);
    assert.deepEqual(request.voice.prompted, { input: profile.prompt });
    assert.match(request.voice.prompted.input, /imitate (any|a)/i);
    assert.equal('language_code' in request.voice, false);
  }
});

test('rejects a voice design profile that Tayto does not provide', () => {
  assert.throws(() => buildVoiceDesignRequest('not-a-profile'), /Unsupported signature voice/);
});

test('renames the feminine Dayax voice to Ubax without replacing its identity', () => {
  const voice = SIGNATURE_VOICES.find(profile => profile.id === 'dayax');
  assert.equal(voice?.label, 'Ubax');
  assert.equal(voice?.gender, 'female');
});

test('builds a single-speaker Somali TTS request and preserves transcript verbatim', () => {
  const transcript = 'Waa salaaman tahay, ku soo dhowow!';
  const request = buildSpeechRequest(transcript, 'Sulafat', 'warm and calm');
  assert.equal(request.model, TTS_MODEL);
  assert.equal(request.input[0]?.content[0]?.text, transcript);
  assert.deepEqual(request.input[0]?.content[0]?.annotations[0], { type: 'speech_metadata', style: 'warm and calm' });
  assert.deepEqual(request.generation_config.speech_config, [{ voice: 'Sulafat' }]);
  assert.deepEqual(request.response_format, { type: 'audio', mime_type: 'audio/wav' });
  assert.equal(JSON.stringify(request).includes('Speaker:'), false);
});

test('rejects blank and over-limit transcripts', () => {
  assert.throws(() => buildSpeechRequest('  ', 'Kore', 'calm'), /Transcript is required/);
  assert.throws(() => buildSpeechRequest('x'.repeat(MAX_TEXT_CHARS + 1), 'Kore', 'calm'), /exceeds/);
});

test('adds Banaadiri as qualified regional guidance, not transcript text', () => {
  const style = composeSpeechStyle('playful, warm and amused', 'banaadiri');
  assert.match(style, /Banaadiri phrasing/);
  const request = buildSpeechRequest('Kaftan yar ayaan kuu hayaa.', 'Puck', style);
  assert.equal(request.input[0]?.content[0]?.text, 'Kaftan yar ayaan kuu hayaa.');
  const speechStyle = request.input[0]?.content[0]?.annotations[0]?.style;
  assert.equal(typeof speechStyle, 'string');
  assert.match(speechStyle ?? '', /clear and respectful/);
});

test('uses standard Somali without an extra dialect instruction', () => {
  assert.equal(composeSpeechStyle('calm and warm', 'standard'), 'calm and warm');
  assert.throws(() => composeSpeechStyle('calm', 'unknown'), /Unsupported Somali dialect/);
});

test('creates a safe WAV filename from the selected voice display name', () => {
  assert.equal(makeAudioFilename('Sáhra Ali', new Date('2025-01-02T03:04:00Z')), 'tayto-sahra-ali-2025-01-02-03-04.wav');
  assert.equal(makeAudioFilename('!!!', new Date('2025-01-02T03:04:00Z')), 'tayto-2025-01-02-03-04.wav');
});

test('extracts audio from normalized output_audio responses', () => {
  assert.equal(extractAudioBase64({ output_audio: { data: 'UklGRg==' } }), 'UklGRg==');
  assert.equal(extractAudioBase64({ outputAudio: { data: 'UklGRg==' } }), 'UklGRg==');
});

test('extracts audio from raw REST steps and ignores text-only responses', () => {
  const response = { steps: [{ content: [
    { type: 'text', text: 'metadata' },
    { type: 'audio', mime_type: 'audio/wav', data: 'UklGRmF1ZGlv' },
  ] }] };
  assert.equal(extractAudioBase64(response), 'UklGRmF1ZGlv');
  assert.equal(extractAudioBase64({ steps: [{ content: [{ type: 'text', text: 'no audio' }] }] }), null);
});

test('accepts exactly 5000 Unicode characters without rewriting', () => {
  const text = '😀'.repeat(5000);
  assert.equal(buildSpeechRequest(text, 'Charon', 'calm').input[0]?.content[0]?.text, text);
});
