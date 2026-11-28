import { foldTurkish } from "./textNormalize";

export interface MaskEntry {
  studentId: string;
  label: string;
  fullName: string;
}

export interface MaskMap {
  entries: MaskEntry[];
  byStudentId: Record<string, string>;
  byLabel: Record<string, string>;
}

export const MASK_PREFIX = "Öğrenci_";
const GENERIC_LABEL = "Öğrenci";

/** Deterministic order used for labels AND mock fixtures: Turkish-collated name, then id. */
export function sortStudentsForMasking<T extends { id: string; fullName: string }>(
  students: readonly T[],
): T[] {
  return [...students].sort(
    (a, b) => a.fullName.localeCompare(b.fullName, "tr") || a.id.localeCompare(b.id),
  );
}

/** H-06 — `Öğrenci_1..N` labels in a deterministic order. */
export function buildMaskMap(students: ReadonlyArray<{ id: string; fullName: string }>): MaskMap {
  const entries = sortStudentsForMasking(students).map((s, i) => ({
    studentId: s.id,
    label: `${MASK_PREFIX}${i + 1}`,
    fullName: s.fullName,
  }));
  return {
    entries,
    byStudentId: Object.fromEntries(entries.map((e) => [e.studentId, e.label])),
    byLabel: Object.fromEntries(entries.map((e) => [e.label, e.studentId])),
  };
}

const WORD = /[\p{L}\p{N}]+/gu;

/**
 * Replaces student names (full name or any single name part, ≥ 3 letters) at word boundaries.
 * A part shared by several students (e.g. two "Ahmet"s) becomes the generic "Öğrenci".
 */
export function maskText(text: string, map: MaskMap): string {
  const partOwners = new Map<string, Set<string>>();
  const fullNames: Array<{ parts: string[]; label: string }> = [];
  for (const e of map.entries) {
    const parts = (e.fullName.match(WORD) ?? []).map(foldTurkish);
    fullNames.push({ parts, label: e.label });
    for (const p of parts) {
      if (p.length < 3) continue;
      partOwners.set(p, (partOwners.get(p) ?? new Set()).add(e.label));
    }
  }
  fullNames.sort((a, b) => b.parts.length - a.parts.length);

  const words = [...text.matchAll(WORD)].map((m) => ({
    start: m.index ?? 0,
    end: (m.index ?? 0) + m[0].length,
    folded: foldTurkish(m[0]),
  }));

  let out = "";
  let cursor = 0;
  for (let i = 0; i < words.length; i++) {
    let span = 0;
    let label: string | null = null;
    for (const fn of fullNames) {
      if (fn.parts.length < 2 || i + fn.parts.length > words.length) continue;
      const ok = fn.parts.every(
        (p, j) =>
          words[i + j].folded === p &&
          (j === 0 || onlySpaceBetween(text, words[i + j - 1].end, words[i + j].start)),
      );
      if (ok) {
        span = fn.parts.length;
        label = fn.label;
        break;
      }
    }
    if (!label) {
      const owners = partOwners.get(words[i].folded);
      if (owners) {
        span = 1;
        label = owners.size === 1 ? [...owners][0] : GENERIC_LABEL;
      }
    }
    if (label) {
      out += text.slice(cursor, words[i].start) + label;
      cursor = words[i + span - 1].end;
      i += span - 1;
    }
  }
  return out + text.slice(cursor);
}

function onlySpaceBetween(text: string, from: number, to: number) {
  return /^\s+$/.test(text.slice(from, to));
}

export function unmaskLabel(label: string, map: MaskMap): string | null {
  return map.byLabel[label.trim()] ?? null;
}

/** Replaces `Öğrenci_N` labels in LLM-written text with real names (teacher view only). */
export function unmaskText(text: string, map: MaskMap): string {
  return text.replace(/Öğrenci_(\d+)/g, (whole) => {
    const id = map.byLabel[whole];
    return id ? (map.entries.find((e) => e.studentId === id)?.fullName ?? whole) : whole;
  });
}
