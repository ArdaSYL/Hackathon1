import { foldTurkish, jaccard, levenshteinSimilarity, tokenize } from "./textNormalize";

export interface MatchableStudent {
  id: string;
  fullName: string;
}

export interface MatchCandidate {
  studentId: string;
  confidence: number;
}

export interface MatchResult {
  studentId: string | null;
  confidence: number;
  candidates: MatchCandidate[];
}

export const MATCH_THRESHOLD = 0.5;

/**
 * H-02 — normalise a Zoom per-participant filename such as
 * `audioAhmetYilmaz11234567890.m4a` → `ahmet yilmaz`.
 */
export function normalizeRecordingFilename(filename: string): string {
  let s = filename.replace(/\.[a-z0-9]{2,5}$/i, ""); // extension
  s = s.replace(/^audio/i, ""); // leading "audio" prefix
  s = s.replace(/\d+/g, " "); // digit runs
  s = s.replace(/([a-zçğıöşü])([A-ZÇĞİÖŞÜ])/gu, "$1 $2"); // camelCase split
  s = s.replace(/[_\-.\s]+/g, " ");
  return tokenize(foldTurkish(s)).join(" ");
}

export function scoreNameAgainstFilename(normalizedFile: string, fullName: string): number {
  const fileTokens = normalizedFile.split(" ").filter(Boolean);
  const nameTokens = tokenize(fullName);
  if (!fileTokens.length || !nameTokens.length) return 0;
  const fileJoined = fileTokens.join("");
  const nameJoined = nameTokens.join("");

  if (fileJoined === nameJoined) return 1;
  const allParts = nameTokens.every((p) => fileTokens.includes(p) || fileJoined.includes(p));
  if (allParts) return 0.9;
  const j = jaccard(fileTokens, nameTokens);
  const lev = levenshteinSimilarity(fileJoined, nameJoined) * 0.75;
  const jac = j > 0 ? 0.4 + 0.35 * j : 0;
  return Math.max(jac, lev);
}

export function matchRecordingToStudent(
  filename: string,
  students: readonly MatchableStudent[],
): MatchResult {
  const normalized = normalizeRecordingFilename(filename);
  const scored = students
    .map((s) => ({
      studentId: s.id,
      confidence: round3(scoreNameAgainstFilename(normalized, s.fullName)),
    }))
    .sort((a, b) => b.confidence - a.confidence);
  const candidates = scored.slice(0, 3);
  const best = scored[0];
  if (!best || best.confidence < MATCH_THRESHOLD)
    return { studentId: null, confidence: best?.confidence ?? 0, candidates };
  // Ambiguous tie at the top (e.g. only a shared first name) → let the teacher choose.
  if (scored[1] && scored[1].confidence === best.confidence && best.confidence < 1) {
    return { studentId: null, confidence: best.confidence, candidates };
  }
  return { studentId: best.studentId, confidence: best.confidence, candidates };
}

/** Returns the keys of items whose studentId is shared with another (non-ignored) item. */
export function findMatchConflicts<K>(
  items: ReadonlyArray<{ key: K; studentId: string | null; ignored?: boolean }>,
): Set<K> {
  const byStudent = new Map<string, K[]>();
  for (const it of items) {
    if (!it.studentId || it.ignored) continue;
    byStudent.set(it.studentId, [...(byStudent.get(it.studentId) ?? []), it.key]);
  }
  const out = new Set<K>();
  for (const keys of byStudent.values()) if (keys.length > 1) keys.forEach((k) => out.add(k));
  return out;
}

function round3(n: number) {
  return Math.round(n * 1000) / 1000;
}
