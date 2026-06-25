export const DETECTION_THRESHOLD = 0.55;

export type Prediction = { class: string; score: number };

export function normalizeLabel(value: string | null | undefined): string {
  return String(value ?? '')
    .trim()
    .toLowerCase();
}

export function isTargetDetected(
  predictions: Prediction[],
  targetObject: string,
  threshold = DETECTION_THRESHOLD,
): boolean {
  const target = normalizeLabel(targetObject);
  return predictions.some((p) => normalizeLabel(p.class) === target && p.score >= threshold);
}

export function getBestPrediction(predictions: Prediction[]): Prediction | null {
  if (predictions.length === 0) return null;
  return predictions.reduce((best, p) => (p.score > best.score ? p : best));
}
