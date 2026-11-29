import { normalizeText } from "./textNormalize";
import type { MeetingSegment } from "./types";
import { maskText, type MaskMap } from "./masking";

export interface RawSegment {
  start: number;
  end: number;
  text: string;
}

/** Known Whisper hallucinations on silence (Turkish). Extend as needed. */
export const HALLUCINATION_PATTERNS: readonly string[] = [
  "Altyazı M.K.",
  "Altyazı M.K",
  "İzlediğiniz için teşekkürler",
  "İzlediğiniz için teşekkür ederim",
  "Abone olmayı unutmayın",
  "Beğenmeyi ve abone olmayı unutmayın",
  "Bir sonraki videoda görüşmek üzere",
  "Altyazılar",
  "Altyazı",
];

const NORMALIZED_PATTERNS = HALLUCINATION_PATTERNS.map(normalizeText).sort(
  (a, b) => b.length - a.length,
);

/** True if the segment is empty, punctuation-only or consists only of a known hallucination. */
export function isNoiseSegment(text: string): boolean {
  let n = normalizeText(text);
  if (!n) return true;
  for (const p of NORMALIZED_PATTERNS) n = n.split(p).join(" ");
  return n.replace(/\s+/g, "").length < 2;
}

/**
 * H-03 (ADR-022) — one recording per meeting: noise filtered, whitespace normalised, sorted.
 * There is no speaker attribution; the meeting is evaluated as a whole.
 */
export function cleanMeetingSegments(segments: readonly RawSegment[]): MeetingSegment[] {
  return segments
    .filter((s) => !isNoiseSegment(s.text))
    .map((s) => ({
      start: round2(s.start),
      end: round2(Math.max(s.end, s.start)),
      text: s.text.trim().replace(/\s+/g, " "),
    }))
    .sort((a, b) => a.start - b.start);
}

export function countWords(text: string): number {
  const n = normalizeText(text);
  return n ? n.split(" ").length : 0;
}

export function countMeetingWords(segments: readonly MeetingSegment[]): number {
  return segments.reduce((sum, s) => sum + countWords(s.text), 0);
}

export function formatTimestamp(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

/** Parses "mm:ss" or "hh:mm:ss"; returns null when malformed. */
export function parseTimestamp(value: string): number | null {
  const m = value.trim().match(/^(?:(\d+):)?(\d{1,3}):(\d{2})$/);
  if (!m) return null;
  const [, h, mm, ss] = m;
  if (Number(ss) >= 60) return null;
  return (h ? Number(h) * 3600 : 0) + Number(mm) * 60 + Number(ss);
}

/** `[mm:ss] metin` lines; student names spoken in the meeting are masked (H-06). */
export function formatMeetingTranscriptForLLM(
  segments: readonly MeetingSegment[],
  maskMap: MaskMap,
): string {
  return segments
    .map((s) => `[${formatTimestamp(s.start)}] ${maskText(s.text, maskMap)}`)
    .join("\n");
}

function round2(n: number) {
  return Math.round(n * 100) / 100;
}
