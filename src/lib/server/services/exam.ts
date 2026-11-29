import "server-only";
import { ApiError } from "@/lib/api/errors";
import {
  toStudentAssessmentDTO,
  toStudentAttemptDTO,
  toStudentQuestionDTO,
} from "@/lib/dto/student";
import { percentOf, postTestPoints, scoreAttempt } from "@/lib/domain/scoring";
import { summarizeScores } from "@/lib/domain/stats";
import { assignTiers } from "@/lib/domain/tiers";
import { t } from "@/lib/i18n/tr";
import { createAdminClient } from "@/lib/supabase/admin";
import type {
  AnswerRow,
  AssessmentRow,
  AttemptRow,
  AttemptStatus,
  GroupingRunRow,
  GroupMemberRow,
  GroupRow,
  ViolationRow,
} from "@/types/db";
import type { ViolationType } from "@/lib/domain/lockdown";
import { check, maybeRow, nowIso, row, rows } from "../db";
import { assertClassMember, getOwnedAssessment } from "../ownership";
import { activateDueAssessments, getAssessmentQuestions } from "./assessments";
import { getClassMembers } from "./classes";

const db = () => createAdminClient();

const isExpired = (a: AssessmentRow, now = Date.now()) =>
  !!a.ends_at && now >= new Date(a.ends_at).getTime();

// ---------------------------------------------------------------- scoring
async function scoreAndFinalize(
  attempt: AttemptRow,
  status: Exclude<AttemptStatus, "in_progress">,
) {
  const questions = await getAssessmentQuestions(attempt.assessment_id);
  const answers = rows<AnswerRow>(
    await db().from("answers").select("*").eq("attempt_id", attempt.id),
  );
  const s = scoreAttempt(
    questions.map((q) => ({ id: q.id, difficulty: q.difficulty, correctIndex: q.correct_index })),
    answers.map((a) => ({ questionId: a.question_id, selectedIndex: a.selected_index })),
  );
  // Only finalize if still in progress (guards against double submit).
  const finalized = rows<{ id: string }>(
    await db()
      .from("attempts")
      .update({
        status,
        submitted_at: nowIso(),
        raw_score: s.rawScore,
        // Legacy column kept for compatibility; since ADR-019 it equals the plain score.
        weighted_score: s.rawScore,
        score_percent: s.scorePercent,
        breakdown: s.breakdown,
      })
      .eq("id", attempt.id)
      .eq("status", "in_progress")
      .select("id"),
  );
  if (!finalized.length) return;
  // ADR-023 — a post-meeting test adds its percentage to the class leaderboard right away.
  const a = row<AssessmentRow>(
    await db().from("assessments").select("*").eq("id", attempt.assessment_id).single(),
  );
  if (a.type === "post") {
    check(
      await db()
        .from("score_entries")
        .upsert(
          {
            class_id: a.class_id,
            student_id: attempt.student_id,
            source_type: "post_test",
            source_id: a.id,
            points: postTestPoints(s.scorePercent),
          },
          { onConflict: "source_type,source_id,student_id" },
        ),
    );
  }
}

/** Who takes a test: the whole class, or only the group a post-meeting copy belongs to. */
async function audienceOf(a: AssessmentRow) {
  const members = await getClassMembers(a.class_id);
  if (!a.group_id) return members;
  const ids = new Set(
    rows<GroupMemberRow>(
      await db().from("group_members").select("student_id").eq("group_id", a.group_id),
    ).map((m) => m.student_id),
  );
  return members.filter((m) => ids.has(m.id));
}

/** EXM-04 lazy finalize (SPEC §8.4). `force` finalizes all open attempts (teacher closes). */
export async function finalizeExpiredAttempts(assessment: AssessmentRow, force = false) {
  if (!force && !isExpired(assessment)) return 0;
  const open = rows<AttemptRow>(
    await db()
      .from("attempts")
      .select("*")
      .eq("assessment_id", assessment.id)
      .eq("status", "in_progress"),
  );
  for (const a of open) await scoreAndFinalize(a, "auto_submitted");
  return open.length;
}

// ---------------------------------------------------------------- teacher
export async function startAssessment(teacherId: string, assessmentId: string) {
  const { assessment } = await getOwnedAssessment(db(), teacherId, assessmentId);
  if (assessment.status !== "published")
    throw new ApiError("conflict", t.assessments.onlyPublishedCanStart);
  const now = new Date();
  const ends = new Date(now.getTime() + assessment.duration_minutes * 60_000);
  return row<AssessmentRow>(
    await db()
      .from("assessments")
      .update({ status: "live", started_at: now.toISOString(), ends_at: ends.toISOString() })
      .eq("id", assessmentId)
      .eq("status", "published")
      .select("*")
      .single(),
  );
}

export async function closeAssessment(teacherId: string, assessmentId: string) {
  const { assessment } = await getOwnedAssessment(db(), teacherId, assessmentId);
  if (assessment.status !== "live") throw new ApiError("conflict", t.common.genericError);
  await finalizeExpiredAttempts(assessment, true);
  const closed = row<AssessmentRow>(
    await db()
      .from("assessments")
      .update({ status: "closed", ends_at: isExpired(assessment) ? assessment.ends_at : nowIso() })
      .eq("id", assessmentId)
      .select("*")
      .single(),
  );
  if (closed.type === "placement") await computeAndStoreTiers(closed);
  return closed;
}

export type MonitorStatus = "not_started" | "in_progress" | "submitted";

export interface MonitorStudent {
  studentId: string;
  fullName: string;
  status: MonitorStatus;
  answeredCount: number;
  violationCount: number;
  fullscreenSupported: boolean | null;
}

export async function getMonitor(teacherId: string, assessmentId: string) {
  const owned = await getOwnedAssessment(db(), teacherId, assessmentId);
  const [assessment] = await activateDueAssessments([owned.assessment]);
  await finalizeExpiredAttempts(assessment);
  const [members, attempts, questions] = await Promise.all([
    audienceOf(assessment),
    rows<AttemptRow>(await db().from("attempts").select("*").eq("assessment_id", assessmentId)),
    getAssessmentQuestions(assessmentId),
  ]);
  const byStudent = new Map(attempts.map((a) => [a.student_id, a]));
  const students: MonitorStudent[] = members.map((m) => {
    const a = byStudent.get(m.id);
    return {
      studentId: m.id,
      fullName: m.fullName,
      status: !a ? "not_started" : a.status === "in_progress" ? "in_progress" : "submitted",
      answeredCount: a?.answered_count ?? 0,
      violationCount: a?.violation_count ?? 0,
      fullscreenSupported: a?.fullscreen_supported ?? null,
    };
  });
  const fresh = row<AssessmentRow>(
    await db().from("assessments").select("*").eq("id", assessmentId).single(),
  );
  return {
    assessment: {
      id: fresh.id,
      title: fresh.title,
      status: fresh.status,
      endsAt: fresh.ends_at,
      startedAt: fresh.started_at,
    },
    questionCount: questions.length,
    attemptIds: attempts.map((a) => a.id),
    students,
    serverNow: nowIso(),
  };
}

/** EVL-05 — tiers for submitted attempts of a placement test (stored in student_tiers). */
export async function computeAndStoreTiers(assessment: AssessmentRow) {
  const submitted = rows<AttemptRow>(
    await db()
      .from("attempts")
      .select("*")
      .eq("assessment_id", assessment.id)
      .neq("status", "in_progress"),
  );
  const tiers = assignTiers(
    // Ranked by correct answers only (ADR-019) — also re-ranks attempts scored before the change.
    submitted.map((a) => ({
      studentId: a.student_id,
      score: a.raw_score ?? 0,
      submittedAt: a.submitted_at,
    })),
  );
  check(await db().from("student_tiers").delete().eq("assessment_id", assessment.id));
  if (tiers.length) {
    check(
      await db()
        .from("student_tiers")
        .insert(
          tiers.map((r) => ({
            topic_id: assessment.topic_id,
            assessment_id: assessment.id,
            student_id: r.studentId,
            tier: r.tier,
            // Legacy column name; holds the plain score (ADR-019).
            weighted_score: r.score,
            rank: r.rank,
          })),
        ),
    );
  }
  return tiers;
}

export async function getResults(teacherId: string, assessmentId: string) {
  const owned = await getOwnedAssessment(db(), teacherId, assessmentId);
  const [assessment] = await activateDueAssessments([owned.assessment]);
  await finalizeExpiredAttempts(assessment);
  const tiers = assessment.type === "placement" ? await computeAndStoreTiers(assessment) : [];
  const [members, attempts, questions] = await Promise.all([
    audienceOf(assessment),
    rows<AttemptRow>(await db().from("attempts").select("*").eq("assessment_id", assessmentId)),
    getAssessmentQuestions(assessmentId),
  ]);
  const maxScore = questions.length;
  const nameBy = new Map(members.map((m) => [m.id, m.fullName]));
  const attemptBy = new Map(attempts.map((a) => [a.student_id, a]));
  const tierBy = new Map(tiers.map((r) => [r.studentId, r]));
  const submitted = attempts.filter((a) => a.status !== "in_progress");
  const results = submitted
    .map((a) => ({
      studentId: a.student_id,
      fullName: nameBy.get(a.student_id) ?? "?",
      rank: tierBy.get(a.student_id)?.rank ?? 0,
      tier: tierBy.get(a.student_id)?.tier ?? null,
      rawScore: a.raw_score ?? 0,
      // From the correct-answer count, so attempts stored with the old weighted % read correctly.
      scorePercent: percentOf(a.raw_score ?? 0, maxScore),
      breakdown: a.breakdown,
      violationCount: a.violation_count,
      autoSubmitted: a.status === "auto_submitted",
    }))
    .sort((x, y) => (x.rank || 999) - (y.rank || 999) || y.rawScore - x.rawScore);
  const didNotTake = members.filter(
    (m) => !attemptBy.get(m.id) || attemptBy.get(m.id)?.status === "in_progress",
  );
  return {
    assessment: {
      id: assessment.id,
      title: assessment.title,
      status: assessment.status,
      topicId: assessment.topic_id,
      type: assessment.type,
    },
    maxScore,
    results,
    didNotTake: didNotTake.map((m) => ({ studentId: m.id, fullName: m.fullName })),
    summary: summarizeScores(results.map((r) => r.rawScore)),
  };
}

export async function getAttemptViolations(teacherId: string, assessmentId: string) {
  await getOwnedAssessment(db(), teacherId, assessmentId);
  const attempts = rows<AttemptRow>(
    await db().from("attempts").select("id, student_id").eq("assessment_id", assessmentId),
  );
  if (!attempts.length) return [];
  return rows<ViolationRow>(
    await db()
      .from("violations")
      .select("*")
      .in(
        "attempt_id",
        attempts.map((a) => a.id),
      )
      .order("occurred_at", { ascending: false }),
  ).map((v) => ({
    ...v,
    studentId: attempts.find((a) => a.id === v.attempt_id)?.student_id ?? null,
  }));
}

// ---------------------------------------------------------------- student
async function getStudentAssessment(studentId: string, assessmentId: string) {
  const found = maybeRow<AssessmentRow>(
    await db().from("assessments").select("*").eq("id", assessmentId).maybeSingle(),
  );
  if (!found || found.status === "draft") throw new ApiError("not_found", t.exam.notAvailable);
  await assertClassMember(db(), studentId, found.class_id);
  if (found.group_id && !(await myGroupIds(studentId)).has(found.group_id))
    throw new ApiError("not_found", t.exam.notAvailable);
  const [a] = await activateDueAssessments([found]);
  return a;
}

/**
 * The student's groups in a CURRENTLY published grouping (ADR-026): copies made for a replaced
 * grouping are archived and never shown to or opened by students.
 */
async function myGroupIds(studentId: string) {
  const ids = rows<GroupMemberRow>(
    await db().from("group_members").select("group_id").eq("student_id", studentId),
  ).map((m) => m.group_id);
  if (!ids.length) return new Set<string>();
  const groups = rows<GroupRow>(
    await db().from("groups").select("id, grouping_run_id").in("id", ids),
  );
  if (!groups.length) return new Set<string>();
  const published = new Set(
    rows<GroupingRunRow>(
      await db()
        .from("grouping_runs")
        .select("id")
        .in("id", [...new Set(groups.map((g) => g.grouping_run_id))])
        .eq("status", "published"),
    ).map((r) => r.id),
  );
  return new Set(groups.filter((g) => published.has(g.grouping_run_id)).map((g) => g.id));
}

async function getOwnAttempt(studentId: string, attemptId: string) {
  const attempt = maybeRow<AttemptRow>(
    await db().from("attempts").select("*").eq("id", attemptId).maybeSingle(),
  );
  if (!attempt || attempt.student_id !== studentId) throw new ApiError("not_found");
  return attempt;
}

/** GET /api/student/assessments/[id] — no answer key, no scores (EVL-06, NFR-SEC-05). */
export async function getStudentExamView(studentId: string, assessmentId: string) {
  const a = await getStudentAssessment(studentId, assessmentId);
  if (a.status === "live" && isExpired(a)) await finalizeExpiredAttempts(a);
  const attempt = maybeRow<AttemptRow>(
    await db()
      .from("attempts")
      .select("*")
      .eq("assessment_id", a.id)
      .eq("student_id", studentId)
      .maybeSingle(),
  );
  const questions = await getAssessmentQuestions(a.id);
  const canSeeQuestions = a.status === "live" && !isExpired(a) && attempt?.status === "in_progress";
  const answers = attempt
    ? rows<AnswerRow>(
        await db()
          .from("answers")
          .select("question_id, selected_index")
          .eq("attempt_id", attempt.id),
      )
    : [];
  return {
    assessment: toStudentAssessmentDTO(a, questions.length),
    attempt: attempt ? toStudentAttemptDTO(attempt, answers) : null,
    questions: canSeeQuestions ? questions.map(toStudentQuestionDTO) : [],
    serverNow: nowIso(),
  };
}

export async function createOrGetAttempt(
  studentId: string,
  assessmentId: string,
  fullscreenSupported?: boolean,
) {
  const a = await getStudentAssessment(studentId, assessmentId);
  const existing = maybeRow<AttemptRow>(
    await db()
      .from("attempts")
      .select("*")
      .eq("assessment_id", a.id)
      .eq("student_id", studentId)
      .maybeSingle(),
  );
  if (existing) return toStudentAttemptDTO(existing);
  if (a.status !== "live" || isExpired(a)) throw new ApiError("conflict", t.exam.expired);
  const res = await db()
    .from("attempts")
    .insert({
      assessment_id: a.id,
      student_id: studentId,
      fullscreen_supported: fullscreenSupported ?? null,
    })
    .select("*")
    .single();
  if (res.error?.code === "23505") {
    // Concurrent create from a second tab — return the winner (idempotent).
    return toStudentAttemptDTO(
      row<AttemptRow>(
        await db()
          .from("attempts")
          .select("*")
          .eq("assessment_id", a.id)
          .eq("student_id", studentId)
          .single(),
      ),
    );
  }
  return toStudentAttemptDTO(row<AttemptRow>(res));
}

async function assertWritable(studentId: string, attemptId: string) {
  const attempt = await getOwnAttempt(studentId, attemptId);
  if (attempt.status !== "in_progress") throw new ApiError("conflict", t.exam.notInProgress);
  const a = row<AssessmentRow>(
    await db().from("assessments").select("*").eq("id", attempt.assessment_id).single(),
  );
  if (a.status !== "live" || isExpired(a)) throw new ApiError("conflict", t.exam.expired);
  return { attempt, assessment: a };
}

/** EXM-05 autosave. */
export async function saveAnswer(
  studentId: string,
  attemptId: string,
  questionId: string,
  selectedIndex: number | null,
) {
  const { attempt } = await assertWritable(studentId, attemptId);
  const link = maybeRow<{ question_id: string }>(
    await db()
      .from("assessment_questions")
      .select("question_id")
      .eq("assessment_id", attempt.assessment_id)
      .eq("question_id", questionId)
      .maybeSingle(),
  );
  if (!link) throw new ApiError("invalid_input");
  check(
    await db().from("answers").upsert(
      {
        attempt_id: attemptId,
        question_id: questionId,
        selected_index: selectedIndex,
        answered_at: nowIso(),
      },
      { onConflict: "attempt_id,question_id" },
    ),
  );
  const { count } = await db()
    .from("answers")
    .select("question_id", { count: "exact", head: true })
    .eq("attempt_id", attemptId)
    .not("selected_index", "is", null);
  check(
    await db()
      .from("attempts")
      .update({ answered_count: count ?? 0 })
      .eq("id", attemptId),
  );
  return { answeredCount: count ?? 0 };
}

export async function submitAttempt(studentId: string, attemptId: string) {
  const attempt = await getOwnAttempt(studentId, attemptId);
  if (attempt.status === "in_progress") {
    const a = row<AssessmentRow>(
      await db().from("assessments").select("*").eq("id", attempt.assessment_id).single(),
    );
    await scoreAndFinalize(
      attempt,
      isExpired(a) || a.status === "closed" ? "auto_submitted" : "submitted",
    );
  }
  const fresh = row<AttemptRow>(
    await db().from("attempts").select("*").eq("id", attemptId).single(),
  );
  return toStudentAttemptDTO(fresh);
}

/** SEC-02/03 — log a violation and bump the counter shown to the teacher. */
export async function recordViolation(
  studentId: string,
  attemptId: string,
  type: ViolationType,
  questionPosition: number | null,
) {
  const attempt = await getOwnAttempt(studentId, attemptId);
  if (attempt.status !== "in_progress")
    return { id: null, violationCount: attempt.violation_count };
  const v = row<ViolationRow>(
    await db()
      .from("violations")
      .insert({ attempt_id: attemptId, type, question_position: questionPosition })
      .select("*")
      .single(),
  );
  const { count } = await db()
    .from("violations")
    .select("id", { count: "exact", head: true })
    .eq("attempt_id", attemptId);
  check(
    await db()
      .from("attempts")
      .update({ violation_count: count ?? 0 })
      .eq("id", attemptId),
  );
  return { id: v.id, violationCount: count ?? 0 };
}

export async function updateViolationDuration(
  studentId: string,
  violationId: string,
  durationMs: number,
) {
  const v = row<ViolationRow>(
    await db().from("violations").select("*").eq("id", violationId).maybeSingle(),
  );
  await getOwnAttempt(studentId, v.attempt_id);
  check(await db().from("violations").update({ duration_ms: durationMs }).eq("id", violationId));
}

/**
 * Student home and class page: tests that are waiting or live (no scores). Post-meeting copies
 * only show to their own group; scheduled ones carry their opening time.
 */
export async function listStudentOpenAssessments(studentId: string, classIds: string[]) {
  if (!classIds.length) return [];
  const groupIds = await myGroupIds(studentId);
  const list = await activateDueAssessments(
    rows<AssessmentRow>(
      await db()
        .from("assessments")
        .select("*")
        .in("class_id", classIds)
        .in("status", ["published", "live"]),
    ).filter((a) => !a.group_id || groupIds.has(a.group_id)),
  );
  if (!list.length) return [];
  const attempts = rows<AttemptRow>(
    await db()
      .from("attempts")
      .select("assessment_id, status")
      .eq("student_id", studentId)
      .in(
        "assessment_id",
        list.map((a) => a.id),
      ),
  );
  const done = new Set(
    attempts.filter((a) => a.status !== "in_progress").map((a) => a.assessment_id),
  );
  return list
    .filter((a) => !done.has(a.id) && !isExpired(a))
    .map((a) => ({
      id: a.id,
      classId: a.class_id,
      title: a.title,
      status: a.status as "published" | "live",
      opensAt: a.status === "published" ? a.scheduled_start_at : null,
      endsAt: a.status === "live" ? a.ends_at : null,
    }));
}

export async function listTeacherOpenAssessments(teacherId: string) {
  const classes = rows<{ id: string }>(
    await db().from("classes").select("id").eq("teacher_id", teacherId),
  );
  if (!classes.length) return [];
  const list = await activateDueAssessments(
    rows<AssessmentRow>(
      await db()
        .from("assessments")
        .select("*")
        .in(
          "class_id",
          classes.map((c) => c.id),
        )
        .in("status", ["published", "live"]),
    ),
  );
  return list
    .filter((a) => a.status === "published" || a.status === "live")
    .map((a) => ({ id: a.id, title: a.title, status: a.status as "published" | "live" }));
}
