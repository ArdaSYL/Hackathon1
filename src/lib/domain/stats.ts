import { round2 } from "./scoring";

export interface ScoreSummary {
  count: number;
  average: number;
  median: number;
  max: number;
  min: number;
}

export function summarizeScores(values: readonly number[]): ScoreSummary {
  if (!values.length) return { count: 0, average: 0, median: 0, max: 0, min: 0 };
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const median = sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  return {
    count: values.length,
    average: round2(values.reduce((a, b) => a + b, 0) / values.length),
    median: round2(median),
    max: sorted[sorted.length - 1],
    min: sorted[0],
  };
}

/** POST-03 — learning gain on percentages (raw and normalised/Hake). */
export function learningGain(prePercent: number, postPercent: number) {
  const gain = round2(postPercent - prePercent);
  const normalized =
    prePercent >= 100 ? 0 : round2((postPercent - prePercent) / (100 - prePercent));
  return { gain, normalized };
}
