import { buildVoiceDesignRequest, SIGNATURE_VOICES } from './tts-core';
import { quotaMessage } from './google-quota';
type Voice = { id?: string; name?: string; display_name?: string; type?: string; prompted?: { input?: string }; sample_audio?: { data?: string; mime_type?: string } };
export async function callGoogle(key: string, path: string, method = 'GET', body?: unknown): Promise<unknown> {
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta${path}`, { method, headers: { 'x-goog-api-key': key, ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) }, ...(body === undefined ? {} : { body: JSON.stringify(body) }), signal: AbortSignal.timeout(120000), redirect: 'manual' });
  if (!response.ok) {
    if (response.status === 429) throw new Error(quotaMessage(await response.json().catch(() => null)).message);
    if (response.status === 401 || response.status === 403) throw new Error('Speech service is temporarily unavailable. The app owner needs to check Google access.');
    if (response.status === 400 || response.status === 404) throw new Error('Google could not process this speech request. Please try another voice.');
    throw new Error('Google speech service is temporarily unavailable. Please try again later.');
  }
  return response.json();
}
// Deduplicate concurrent creation in this instance. The Google list also reuses existing exact profiles.
const inFlight = new Map<string, Promise<Voice>>();
const prepared = new Map<string, { id: string; expiresAt: number }>();
export async function prepareVoice(key: string, id: string): Promise<Voice> {
  const profile = SIGNATURE_VOICES.find(v => v.id === id);
  if (!profile) throw new Error('Unsupported signature voice.');
  const fingerprint = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key)))).map(v => v.toString(16).padStart(2, '0')).join('');
  const cacheKey = `${fingerprint}:${id}`;
  const cached = prepared.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) return { id: cached.id };
  const pending = inFlight.get(cacheKey);
  if (pending) return pending;
  const work = (async () => {
    const query = new URLSearchParams({ type: 'prompted', search: profile.displayName, page_size: '200' });
    const listing = await callGoogle(key, `/voices?${query}`) as { voices?: Voice[] };
    const existing = listing.voices?.find(v => v.display_name === profile.displayName && v.type === 'prompted' && v.prompted?.input === profile.prompt);
    const existingId = existing?.id ?? existing?.name?.split('/').pop();
    // A matching listed voice is already ready; do not fetch its multi-megabyte sample on every synthesis.
    const voice = existingId ? { id: existingId } : await callGoogle(key, '/voices', 'POST', buildVoiceDesignRequest(id)) as Voice;
    const voiceId = voice.id ?? voice.name?.split('/').pop();
    if (!voiceId) throw new Error('Google did not return a signature voice. Please try again.');
    prepared.set(cacheKey, { id: voiceId, expiresAt: Date.now() + 3600000 });
    return { id: voiceId };
  })();
  inFlight.set(cacheKey, work);
  try { return await work; } finally { inFlight.delete(cacheKey); }
}
