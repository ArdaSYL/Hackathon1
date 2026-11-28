/** SPEC §9.1 */
export interface SttSegment {
  start: number;
  end: number;
  text: string;
}

export interface SttResult {
  segments: SttSegment[];
  language: string;
  durationSec: number;
  provider: string;
}

export interface SttInput {
  audio: ArrayBuffer | Blob;
  filename: string;
  language: "tr";
  /** Topic key concepts, comma separated (TRN-02 / TRN-07). */
  prompt?: string;
  /** Mock only: which fixtures/stt/student_N.json to return (0-based, ADR-010). */
  mockIndex?: number;
}

export interface SttProvider {
  readonly name: string;
  transcribe(input: SttInput): Promise<SttResult>;
}

export type SttErrorCode =
  "file_too_large" | "provider_error" | "invalid_response" | "not_configured";

export class SttError extends Error {
  constructor(
    message: string,
    readonly code: SttErrorCode,
  ) {
    super(message);
    this.name = "SttError";
  }
}

export function byteLength(audio: ArrayBuffer | Blob): number {
  return audio instanceof Blob ? audio.size : audio.byteLength;
}

export function toBlob(audio: ArrayBuffer | Blob): Blob {
  return audio instanceof Blob ? audio : new Blob([audio]);
}
