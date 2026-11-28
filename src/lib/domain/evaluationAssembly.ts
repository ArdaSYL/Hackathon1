import type { EvaluationOutput } from "@/lib/schemas/evaluation";
import { t } from "@/lib/i18n/tr";
import { buildMaskMap, unmaskText, type MaskMap } from "./masking";
import { verifyQuotes } from "./quoteVerify";
import { computeTotalScore, isEvaluable, type RubricScores } from "./rubric";
import { formatTranscriptForLLM, parseTimestamp, type SpeakingStat } from "./transcript";
import type { TranscriptSegment } from "./types";

export interface AssemblyStudent {
  id: string;
  fullName: string;
}

export interface PreparedEvaluation {
  maskMap: MaskMap;
  transcript: string;
  evaluable: Array<{
    studentId: string;
    label: string;
    speakingSeconds: number;
    sharePercent: number;
    wordCount: number;
  }>;
  notEvaluable: string[];
}

/** SPEC §10.5 steps 2-3: thresholds, masking, masked transcript. */
export function prepareEvaluation(
  students: readonly AssemblyStudent[],
  segments: readonly TranscriptSegment[],
  stats: readonly SpeakingStat[],
): PreparedEvaluation {
  const maskMap = buildMaskMap(students);
  const statBy = new Map(stats.map((s) => [s.studentId, s]));
  const evaluable: PreparedEvaluation["evaluable"] = [];
  const notEvaluable: string[] = [];
  for (const e of maskMap.entries) {
    const s = statBy.get(e.studentId) ?? { speakingSeconds: 0, wordCount: 0, sharePercent: 0 };
    if (isEvaluable(s)) {
      evaluable.push({
        studentId: e.studentId,
        label: e.label,
        speakingSeconds: s.speakingSeconds,
        sharePercent: s.sharePercent,
        wordCount: s.wordCount,
      });
    } else notEvaluable.push(e.studentId);
  }
  return {
    maskMap,
    transcript: formatTranscriptForLLM(segments, maskMap),
    evaluable,
    notEvaluable,
  };
}

export interface EvaluationRecord {
  studentId: string;
  status: "suggested" | "not_evaluable";
  scores: RubricScores;
  scoreRationale: string | null;
  totalScore: number;
  misconceptions: Array<{
    quote: string;
    timestamp_sec: number | null;
    explanation: string;
    correct_concept: string;
    severity: "low" | "medium" | "high";
    quote_verified: boolean;
  }>;
  missingConcepts: Array<{ concept: string; note: string }>;
  strengths: string[];
  summary: string;
  raw: unknown;
}

const ZERO: RubricScores = { concept_accuracy: 0, coverage: 0, clarity: 0, participation: 0 };

/** SPEC §10.5 step 5: unmask → verify quotes → compute total (code, not LLM). */
export function assembleEvaluationRecords(
  prepared: PreparedEvaluation,
  output: EvaluationOutput | null,
  segments: readonly TranscriptSegment[],
): EvaluationRecord[] {
  const records: EvaluationRecord[] = [];
  for (const s of output?.students ?? []) {
    const studentId = prepared.maskMap.byLabel[s.student_label];
    if (!studentId) continue;
    const own = segments
      .filter((seg) => seg.studentId === studentId)
      .map((seg) => ({ start: seg.start, text: seg.text }));
    const verified = verifyQuotes(
      s.misconceptions.map((m) => ({ ...m, timestampSec: parseTimestamp(m.timestamp) })),
      own,
    );
    const um = (text: string) => unmaskText(text, prepared.maskMap);
    records.push({
      studentId,
      status: "suggested",
      scores: s.scores,
      scoreRationale: um(s.score_rationale),
      totalScore: computeTotalScore(s.scores),
      misconceptions: verified.map((m) => ({
        quote: m.quote,
        timestamp_sec: m.timestampSec,
        explanation: um(m.explanation),
        correct_concept: um(m.correct_concept),
        severity: m.severity,
        quote_verified: m.quoteVerified,
      })),
      missingConcepts: s.missing_concepts.map((c) => ({ concept: c.concept, note: um(c.note) })),
      strengths: s.strengths.map(um),
      summary: um(s.summary),
      raw: s,
    });
  }
  for (const studentId of prepared.notEvaluable) {
    records.push({
      studentId,
      status: "not_evaluable",
      scores: ZERO,
      scoreRationale: null,
      totalScore: 0,
      misconceptions: [],
      missingConcepts: [],
      strengths: [],
      summary: t.evaluation.notEvaluable,
      raw: null,
    });
  }
  return records;
}
