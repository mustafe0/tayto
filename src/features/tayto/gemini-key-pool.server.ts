export class GoogleServiceError extends Error {
  constructor(message: string, readonly retryable: boolean) { super(message); }
}

export function configuredGoogleKeys(env: Record<string, string | undefined>): string[] {
  return [...new Set(Array.from({ length: 10 }, (_, i) => env[i === 0 ? 'GOOGLE_API_KEY' : `GOOGLE_API_KEY${i + 1}`]?.trim()).filter((key): key is string => !!key))];
}

// Best-effort affinity within this worker only; no credentials or cursor reach visitors.
export class GeminiKeyPool {
  private current = 0;
  async run<T>(keys: string[], work: (key: string, signal: AbortSignal) => Promise<T>): Promise<T> {
    if (!keys.length) throw new Error('Adeegga codka weli lama diyaarin. Fadlan isku day mar dambe.');
    const start = this.current % keys.length;
    const signal = AbortSignal.timeout(110000);
    for (let attempt = 0; attempt < keys.length; attempt++) {
      const index = (start + attempt) % keys.length;
      const key = keys[index];
      if (!key || signal.aborted) break;
      try {
        const result = await work(key, signal);
        this.current = index;
        return result;
      } catch (error) {
        if (!(error instanceof GoogleServiceError) || !error.retryable) throw error;
        this.current = (index + 1) % keys.length;
      }
    }
    throw new Error('Adeegga codka hadda lama heli karo. Fadlan isku day mar dambe. Muunadaha hore weli waa la dhageysan karaa.');
  }
}

export const googleKeyPool = new GeminiKeyPool();