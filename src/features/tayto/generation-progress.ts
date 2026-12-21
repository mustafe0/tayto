// Google returns finished audio, not live percentages. Estimate only the
// pending turn; reserve 100% for a validated, assembled audio result.
export function estimateGenerationProgress(completed: number, total: number, elapsedMs: number): number {
  const count = Math.max(1, total);
  const done = Math.max(0, Math.min(completed, count));
  const pending = done < count ? 0.9 * (1 - Math.exp(-Math.max(0, elapsedMs) / 20000)) : 0;
  return Math.min(95, Math.floor(95 * (done + pending) / count));
}