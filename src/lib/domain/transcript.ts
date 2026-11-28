import { normalizeText } from "./textNormalize";
import type { TranscriptSegment } from "./types";
import { maskText, type MaskMap } from "./masking";

export interface RawSegment {
  start: number;
  end: number;
  text: string;
}

export interface RecordingSegments {
  studentId: string;
  offsetSeconds: number;
  segments: readonly RawSegment[];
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

/** H-03 — absolute times, noise filtered, sorted by start then studentId. */
export function mergeSegments(perRecording: readonly RecordingSegments[]): TranscriptSegment[] {
  const out: TranscriptSegment[] = [];
  for (const rec of perRecording) {
    for (const s of rec.segments) {
      if (isNoiseSegment(s.text)) continue;
      out.push({
        studentId: rec.studentId,
        start: round2(s.start + rec.offsetSeconds),
        end: round2(Math.max(s.end, s.start) + rec.offsetSeconds),
        text: s.text.trim().replace(/\s+/g, " "),
      });
    }
  }
  return out.sort((a, b) => a.start - b.start || a.studentId.localeCompare(b.studentId));
}

export interface SpeakingStat {
  studentId: string;
  speakingSeconds: number;
  wordCount: number;
  sharePercent: number;
}

export function countWords(text: string): number {
  const n = normalizeText(text);
  return n ? n.split(" ").length : 0;
}

/** TRN-04 — per-student speaking time, word count and share (%). */
export function computeSpeakingStats(
  segments: readonly TranscriptSegment[],
  studentIds: readonly string[] = [],
): SpeakingStat[] {
  const acc = new Map<string, { seconds: number; words: number }>();
  for (const id of studentIds) acc.set(id, { seconds: 0, words: 0 });
  for (const s of segments) {
    const cur = acc.get(s.studentId) ?? { seconds: 0, words: 0 };
    cur.seconds += Math.max(0, s.end - s.start);
    cur.words += countWords(s.text);
    acc.set(s.studentId, cur);
  }
  const total = [...acc.values()].reduce((sum, v) => sum + v.seconds, 0);
  return [...acc.entries()].map(([studentId, v]) => ({
    studentId,
    speakingSeconds: round2(v.seconds),
    wordCount: v.words,
    sharePercent: total > 0 ? round2((v.seconds / total) * 100) : 0,
  }));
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

/** `[mm:ss] Öğrenci_N: metin` lines; names inside the text are masked too (H-06). */
export function formatTranscriptForLLM(
  segments: readonly TranscriptSegment[],
  maskMap: MaskMap,
): string {
  return segments
    .map((s) => {
      const label = maskMap.byStudentId[s.studentId] ?? "Öğrenci_?";
      return `[${formatTimestamp(s.start)}] ${label}: ${maskText(s.text, maskMap)}`;
    })
    .join("\n");
}

function round2(n: number) {
  return Math.round(n * 100) / 100;
}
