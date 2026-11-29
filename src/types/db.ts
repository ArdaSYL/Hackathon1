/**
 * Hand-written row types for supabase/migrations/0001_init.sql (ADR-012).
 * `npm run db:types` can generate the official types once a Supabase project exists.
 */
import type { Difficulty, ScoreBreakdown, Tier } from "@/lib/domain/types";
import type { RubricScores } from "@/lib/domain/rubric";
import type { ViolationType } from "@/lib/domain/lockdown";

export type Role = "teacher" | "student";
export type AssessmentType = "placement" | "post";
export type AssessmentStatus = "draft" | "published" | "live" | "closed";
export type AttemptStatus = "in_progress" | "submitted" | "auto_submitted";
export type GroupingRunStatus = "draft" | "published" | "archived";
export type SessionStatus =
  | "draft"
  | "uploaded"
  | "transcribing"
  | "transcribed"
  | "evaluating"
  | "evaluated"
  | "approved"
  | "failed";
export type RecordingStatus = "uploaded" | "transcribing" | "transcribed" | "failed";
export type EvaluationStatus = "suggested" | "approved" | "not_evaluable";

export interface MaterialLink {
  title: string;
  url: string;
}

export interface ProfileRow {
  id: string;
  role: Role;
  full_name: string;
  created_at: string;
}

export interface ClassRow {
  id: string;
  teacher_id: string;
  name: string;
  grade: number;
  section: string;
  term: string;
  join_code: string;
  created_at: string;
}

export interface ClassMemberRow {
  class_id: string;
  student_id: string;
  joined_at: string;
}

export interface TopicRow {
  id: string;
  class_id: string;
  title: string;
  difficulty: Difficulty;
  key_concepts: string[];
  material_summary: string | null;
  material_links: MaterialLink[];
  created_at: string;
}

export interface QuestionRow {
  id: string;
  topic_id: string;
  text: string;
  options: string[];
  correct_index: number;
  difficulty: Difficulty;
  created_at: string;
}

export interface AssessmentRow {
  id: string;
  class_id: string;
  topic_id: string;
  type: AssessmentType;
  title: string;
  duration_minutes: number;
  status: AssessmentStatus;
  started_at: string | null;
  ends_at: string | null;
  /** Post-meeting test copy for one group (ADR-021); null = whole class. */
  group_id: string | null;
  /** Opens by itself at this time (meeting time + 40 min). */
  scheduled_start_at: string | null;
  created_at: string;
}

export interface AssessmentQuestionRow {
  assessment_id: string;
  question_id: string;
  position: number;
}

export interface AttemptRow {
  id: string;
  assessment_id: string;
  student_id: string;
  status: AttemptStatus;
  started_at: string;
  submitted_at: string | null;
  answered_count: number;
  violation_count: number;
  fullscreen_supported: boolean | null;
  raw_score: number | null;
  weighted_score: number | null;
  score_percent: number | null;
  breakdown: ScoreBreakdown | null;
  created_at: string;
}

export interface AnswerRow {
  attempt_id: string;
  question_id: string;
  selected_index: number | null;
  answered_at: string;
}

export interface ViolationRow {
  id: string;
  attempt_id: string;
  type: ViolationType;
  occurred_at: string;
  duration_ms: number | null;
  question_position: number | null;
  created_at: string;
}

export interface StudentTierRow {
  id: string;
  topic_id: string;
  assessment_id: string;
  student_id: string;
  tier: Tier;
  weighted_score: number;
  rank: number;
  created_at: string;
}

export interface GroupingRunRow {
  id: string;
  topic_id: string;
  source_assessment_id: string | null;
  group_size: number;
  seed: number;
  balance_delta: number;
  warnings: string[];
  status: GroupingRunStatus;
  created_at: string;
}

export interface GroupRow {
  id: string;
  grouping_run_id: string;
  name: string;
  avg_score: number;
  /** Scheduled meeting time (ADR-020). */
  meeting_at: string | null;
  created_at: string;
}

export interface GroupMemberRow {
  group_id: string;
  student_id: string;
}

export interface GroupInsights {
  common_misconceptions: string[];
  uncovered_key_concepts: string[];
  discussion_quality_note: string;
}

export interface SessionRow {
  id: string;
  group_id: string;
  topic_id: string;
  title: string;
  status: SessionStatus;
  error: string | null;
  group_insights: GroupInsights | null;
  created_at: string;
}

export interface RecordingRow {
  id: string;
  session_id: string;
  student_id: string | null;
  original_filename: string;
  storage_path: string;
  offset_seconds: number;
  ignored: boolean;
  match_confidence: number | null;
  status: RecordingStatus;
  error: string | null;
  created_at: string;
}

export interface TranscriptSegmentRow {
  id: string;
  session_id: string;
  recording_id: string;
  student_id: string | null;
  start_sec: number;
  end_sec: number;
  text: string;
  created_at: string;
}

export interface SpeakingStatRow {
  session_id: string;
  student_id: string;
  speaking_seconds: number;
  share_percent: number;
  word_count: number;
}

export interface StoredMisconception {
  quote: string;
  timestamp_sec: number | null;
  explanation: string;
  correct_concept: string;
  severity: "low" | "medium" | "high";
  quote_verified: boolean;
}

export interface StoredMissingConcept {
  concept: string;
  note: string;
}

export interface EvaluationRow {
  id: string;
  session_id: string;
  student_id: string;
  status: EvaluationStatus;
  scores: RubricScores;
  score_rationale: string | null;
  total_score: number;
  misconceptions: StoredMisconception[];
  missing_concepts: StoredMissingConcept[];
  strengths: string[];
  summary: string;
  model: string;
  prompt_version: string;
  raw_output: unknown;
  teacher_edited: boolean;
  approved_by: string | null;
  approved_at: string | null;
  created_at: string;
}

export type GroupEvaluationStatus = "suggested" | "approved";

/** ADR-022 — one evaluation per meeting (session), shared by every group member. */
export interface GroupEvaluationRow {
  id: string;
  session_id: string;
  status: GroupEvaluationStatus;
  scores: RubricScores;
  score_rationale: string | null;
  total_score: number;
  misconceptions: StoredMisconception[];
  missing_concepts: StoredMissingConcept[];
  strengths: string[];
  summary: string;
  discussion_note: string | null;
  model: string;
  prompt_version: string;
  raw_output: unknown;
  teacher_edited: boolean;
  approved_by: string | null;
  approved_at: string | null;
  created_at: string;
}

export interface ScoreEntryRow {
  id: string;
  class_id: string;
  student_id: string;
  source_type: "session" | "post_test";
  source_id: string;
  points: number;
  created_at: string;
}

export interface LeaderboardRow {
  class_id: string;
  student_id: string;
  full_name: string;
  total_points: number;
  source_count: number;
  rank: number;
}
