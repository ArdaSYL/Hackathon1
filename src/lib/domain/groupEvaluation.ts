import type { GroupEvaluationOutput } from "@/lib/schemas/evaluation";
import { buildMaskMap, unmaskText, type MaskMap } from "./masking";
import { verifyQuotes } from "./quoteVerify";
import { computeTotalScore, isMeetingEvaluable, type RubricScores } from "./rubric";
import { countMeetingWords, formatMeetingTranscriptForLLM, parseTimestamp } from "./transcript";
import type { MeetingSegment } from "./types";

export interface PreparedMeeting {
  maskMap: MaskMap;
  transcript: string;
  wordCount: number;
  evaluable: boolean;
}

/** SPEC §10.5 steps 2-3 (ADR-022): threshold + masked, timestamped transcript of the meeting. */
export function prepareMeeting(
  members: ReadonlyArray<{ id: string; fullName: string }>,
  segments: readonly MeetingSegment[],
): PreparedMeeting {
  const maskMap = buildMaskMap(members);
  const wordCount = countMeetingWords(segments);
  return {
    maskMap,
    transcript: formatMeetingTranscriptForLLM(segments, maskMap),
    wordCount,
    evaluable: isMeetingEvaluable(wordCount),
  };
}

export interface GroupEvaluationRecord {
  scores: RubricScores;
  scoreRationale: string;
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
  discussionNote: string;
}

/** SPEC §10.5 step 5: unmask → verify quotes against the meeting → compute total in code. */
export function assembleGroupEvaluation(
  output: GroupEvaluationOutput,
  maskMap: MaskMap,
  segments: readonly MeetingSegment[],
): GroupEvaluationRecord {
  const um = (text: string) => unmaskText(text, maskMap);
  const verified = verifyQuotes(
    output.misconceptions.map((m) => ({ ...m, timestampSec: parseTimestamp(m.timestamp) })),
    segments.map((s) => ({ start: s.start, text: s.text })),
  );
  return {
    scores: output.scores,
    scoreRationale: um(output.score_rationale),
    totalScore: computeTotalScore(output.scores),
    misconceptions: verified.map((m) => ({
      // Masked labels in the quote are turned back into names (teacher view only).
      quote: um(m.quote),
      timestamp_sec: m.timestampSec,
      explanation: um(m.explanation),
      correct_concept: um(m.correct_concept),
      severity: m.severity,
      quote_verified: m.quoteVerified,
    })),
    missingConcepts: output.missing_concepts.map((c) => ({ concept: c.concept, note: um(c.note) })),
    strengths: output.strengths.map(um),
    summary: um(output.summary),
    discussionNote: um(output.discussion_quality_note),
  };
}
