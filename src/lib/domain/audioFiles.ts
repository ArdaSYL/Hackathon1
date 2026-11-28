/** Upload validation for Zoom per-participant audio (SPEC §12.2/8). */
export const ALLOWED_AUDIO_EXTENSIONS = ["m4a", "mp3", "wav", "webm", "ogg"] as const;

export function audioExtension(filename: string): string | null {
  const m = filename.toLowerCase().match(/\.([a-z0-9]+)$/);
  return m && (ALLOWED_AUDIO_EXTENSIONS as readonly string[]).includes(m[1]) ? m[1] : null;
}

export type AudioFileProblem = "unsupported_type" | "too_large" | null;

export function validateAudioFile(
  file: { name: string; size: number },
  maxMb: number,
): AudioFileProblem {
  if (!audioExtension(file.name)) return "unsupported_type";
  if (file.size > maxMb * 1024 * 1024) return "too_large";
  return null;
}

/** Storage object key under `{class_id}/{session_id}/` with an ASCII-safe filename. */
export function storageKeyFor(
  classId: string,
  sessionId: string,
  filename: string,
  unique: string,
): string {
  const ext = audioExtension(filename) ?? "bin";
  const base = filename
    .replace(/\.[^.]+$/, "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-zA-Z0-9_-]+/g, "_")
    .slice(0, 80);
  return `${classId}/${sessionId}/${unique}-${base || "audio"}.${ext}`;
}

export const MOCK_STORAGE_PREFIX = "mock://";
