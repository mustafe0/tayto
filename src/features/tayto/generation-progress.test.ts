import { expect, test } from 'vitest';
import { estimateGenerationProgress } from './generation-progress';

test('starts a new speech at zero and advances while awaiting audio', () => {
  expect(estimateGenerationProgress(0, 1, 0)).toBe(0);
  expect(estimateGenerationProgress(0, 1, 20000)).toBe(54);
});
test('waiting never claims completion, even for a very long request', () => {
  expect(estimateGenerationProgress(0, 1, 10000000)).toBe(85);
  expect(estimateGenerationProgress(1, 1, 0)).toBe(95);
});
test('dialogue progress reflects completed turns without moving backwards', () => {
  expect(estimateGenerationProgress(1, 4, 0)).toBe(23);
  expect(estimateGenerationProgress(1, 4, 20000)).toBe(37);
  expect(estimateGenerationProgress(2, 4, 0)).toBe(47);
  expect(estimateGenerationProgress(4, 4, 0)).toBe(95);
});