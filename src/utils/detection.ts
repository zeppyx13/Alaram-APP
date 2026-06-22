export const DETECTION_THRESHOLD = 0.65;

export type Prediction = { class: string; score: number };

/** True when targetObject is detected with score >= threshold (exact class match). */
export function isTargetDetected(
  predictions: Prediction[],
  targetObject: string,
  threshold = DETECTION_THRESHOLD,
): boolean {
  return predictions.some((p) => p.class === targetObject && p.score >= threshold);
}

/** Highest-scoring prediction, or null if none. */
export function getBestPrediction(predictions: Prediction[]): Prediction | null {
  if (predictions.length === 0) return null;
  return predictions.reduce((best, p) => (p.score > best.score ? p : best));
}
