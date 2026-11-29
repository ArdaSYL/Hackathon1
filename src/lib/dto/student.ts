/**
 * Response shapers for everything that is sent to a STUDENT (SPEC §7.1, §7.3).
 * Each function builds a NEW object from an explicit allow-list of fields, so secret columns
 * (correct_index, raw_score, weighted_score, score_percent, breakdown, tier, ...) can never
 * leak even if the source row contains them.
 */

export interface StudentQuestionDTO {
  id: string;
  position: number;
  text: string;
  options: string[];
}

export function toStudentQuestionDTO(row: {
  id: string;
  position: number;
  text: string;
  options: unknown;
}): StudentQuestionDTO {
  const options = Array.isArray(row.options) ? row.options.map((o) => String(o)) : [];
  return { id: row.id, position: row.position, text: row.text, options };
}

export type AttemptStatus = "in_progress" | "submitted" | "auto_submitted";

export interface StudentAttemptDTO {
  id: string;
  assessmentId: string;
  status: AttemptStatus;
  startedAt: string;
  submittedAt: string | null;
  answeredCount: number;
  answers: Array<{ questionId: string; selectedIndex: number | null }>;
}

export function toStudentAttemptDTO(
  row: {
    id: string;
    assessment_id: string;
    status: AttemptStatus;
    started_at: string;
    submitted_at: string | null;
    answered_count: number;
  },
  answers: ReadonlyArray<{ question_id: string; selected_index: number | null }> = [],
): StudentAttemptDTO {
  return {
    id: row.id,
    assessmentId: row.assessment_id,
    status: row.status,
    startedAt: row.started_at,
    submittedAt: row.submitted_at,
    answeredCount: row.answered_count,
    answers: answers.map((a) => ({ questionId: a.question_id, selectedIndex: a.selected_index })),
  };
}

export type AssessmentStatus = "draft" | "published" | "live" | "closed";

export interface StudentAssessmentDTO {
  id: string;
  title: string;
  status: AssessmentStatus;
  startedAt: string | null;
  endsAt: string | null;
  durationMinutes: number;
  questionCount: number;
  /** Scheduled opening time of a post-meeting test (ADR-021). */
  opensAt: string | null;
}

export function toStudentAssessmentDTO(
  row: {
    id: string;
    title: string;
    status: AssessmentStatus;
    started_at: string | null;
    ends_at: string | null;
    duration_minutes: number;
    scheduled_start_at?: string | null;
  },
  questionCount: number,
): StudentAssessmentDTO {
  return {
    id: row.id,
    title: row.title,
    status: row.status,
    startedAt: row.started_at,
    endsAt: row.ends_at,
    durationMinutes: row.duration_minutes,
    questionCount,
    opensAt: row.status === "published" ? (row.scheduled_start_at ?? null) : null,
  };
}

export interface StudentGroupDTO {
  groupName: string;
  topicTitle: string;
  /** Scheduled meeting time (ADR-020), ISO string or null. */
  meetingAt: string | null;
  teammates: Array<{ id: string; fullName: string }>;
  materialLinks: Array<{ title: string; url: string }>;
}

export function toStudentGroupDTO(input: {
  groupName: string;
  topicTitle: string;
  meetingAt: string | null;
  members: ReadonlyArray<{ id: string; fullName: string }>;
  selfId: string;
  materialLinks: unknown;
}): StudentGroupDTO {
  const links = Array.isArray(input.materialLinks) ? input.materialLinks : [];
  return {
    groupName: input.groupName,
    topicTitle: input.topicTitle,
    meetingAt: input.meetingAt,
    teammates: input.members
      .filter((m) => m.id !== input.selfId)
      .map((m) => ({ id: m.id, fullName: m.fullName })),
    materialLinks: links
      .filter(
        (l): l is { title: unknown; url: unknown } =>
          typeof l === "object" && l !== null && "url" in l,
      )
      .map((l) => ({ title: String(l.title ?? l.url), url: String(l.url) })),
  };
}

/** Keys that must never appear anywhere in a student-facing payload. */
export const FORBIDDEN_STUDENT_KEYS = [
  "correct_index",
  "correctIndex",
  "raw_score",
  "rawScore",
  "weighted_score",
  "weightedScore",
  "score",
  "maxScore",
  "score_percent",
  "scorePercent",
  "breakdown",
  "tier",
  "rank",
  "avg_score",
  "avgScore",
] as const;

/** Deep scan used by tests and as a runtime assertion in dev. */
export function findForbiddenKeys(value: unknown, path = "$"): string[] {
  if (Array.isArray(value)) return value.flatMap((v, i) => findForbiddenKeys(v, `${path}[${i}]`));
  if (value && typeof value === "object") {
    return Object.entries(value).flatMap(([k, v]) => [
      ...((FORBIDDEN_STUDENT_KEYS as readonly string[]).includes(k) ? [`${path}.${k}`] : []),
      ...findForbiddenKeys(v, `${path}.${k}`),
    ]);
  }
  return [];
}
