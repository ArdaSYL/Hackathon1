import "server-only";
import type { z } from "zod";
import { ApiError } from "@/lib/api/errors";
import { assembleGroupEvaluation, prepareMeeting } from "@/lib/domain/groupEvaluation";
import { verifyQuote } from "@/lib/domain/quoteVerify";
import { computeTotalScore } from "@/lib/domain/rubric";
import { t } from "@/lib/i18n/tr";
import { PROMPT_VERSION } from "@/lib/prompts/evaluation";
import { EvaluationError, getEvaluationProvider } from "@/lib/providers/llm";
import type { evaluationPatchSchema } from "@/lib/schemas/forms";
import { createAdminClient } from "@/lib/supabase/admin";
import type { GroupEvaluationRow, RecordingRow, TranscriptSegmentRow } from "@/types/db";
import { check, maybeRow, nowIso, row, rows } from "../db";
import { getOwnedGroupEvaluation, getOwnedSession } from "../ownership";
import { getGroupMembers } from "./sessions";

const db = () => createAdminClient();

const toSegments = (segs: TranscriptSegmentRow[]) =>
  segs
    .map((s) => ({ start: Number(s.start_sec), end: Number(s.end_sec), text: s.text }))
    .sort((a, b) => a.start - b.start);

/**
 * SPEC §10.5 / ADR-022 — evaluate the whole meeting once. An approved evaluation is never
 * overwritten.
 */
export async function evaluateSession(teacherId: string, sessionId: string) {
  const { session, group, topic, cls } = await getOwnedSession(db(), teacherId, sessionId);
  if (!["transcribed", "evaluated", "failed"].includes(session.status))
    throw new ApiError("conflict", t.evaluation.notReady);

  const [members, segRows, recordings, existing] = await Promise.all([
    getGroupMembers(group.id),
    rows<TranscriptSegmentRow>(
      await db().from("transcript_segments").select("*").eq("session_id", sessionId),
    ),
    rows<RecordingRow>(await db().from("recordings").select("status").eq("session_id", sessionId)),
    maybeRow<GroupEvaluationRow>(
      await db().from("group_evaluations").select("*").eq("session_id", sessionId).maybeSingle(),
    ),
  ]);
  if (existing?.status === "approved")
    throw new ApiError("conflict", t.evaluation.cannotEditApproved);
  if (!recordings.some((r) => r.status === "transcribed"))
    throw new ApiError("conflict", t.evaluation.notReady);
  const segments = toSegments(segRows);
  const prepared = prepareMeeting(members, segments);
  if (!prepared.evaluable) throw new ApiError("conflict", t.evaluation.tooLittleSpeech);

  check(
    await db().from("sessions").update({ status: "evaluating", error: null }).eq("id", sessionId),
  );
  let result;
  try {
    result = await getEvaluationProvider().evaluate({
      topicTitle: topic.title,
      gradeLevel: cls.grade,
      keyConcepts: topic.key_concepts,
      materialSummary: topic.material_summary ?? undefined,
      memberCount: members.length,
      durationSec: segments.at(-1)?.end ?? 0,
      transcript: prepared.transcript,
    });
  } catch (e) {
    const message =
      e instanceof EvaluationError ? `${t.evaluation.failed} (${e.code})` : t.evaluation.failed;
    await db().from("sessions").update({ status: "failed", error: message }).eq("id", sessionId);
    throw new ApiError("provider_error", message);
  }

  const r = assembleGroupEvaluation(result.output, prepared.maskMap, segments);
  check(
    await db().from("group_evaluations").upsert(
      {
        session_id: sessionId,
        status: "suggested",
        scores: r.scores,
        score_rationale: r.scoreRationale,
        total_score: r.totalScore,
        misconceptions: r.misconceptions,
        missing_concepts: r.missingConcepts,
        strengths: r.strengths,
        summary: r.summary,
        discussion_note: r.discussionNote,
        model: result.model,
        prompt_version: PROMPT_VERSION,
        raw_output: result.raw,
        teacher_edited: false,
        approved_by: null,
        approved_at: null,
      },
      { onConflict: "session_id" },
    ),
  );
  check(await db().from("sessions").update({ status: "evaluated" }).eq("id", sessionId));
  return { totalScore: r.totalScore };
}

/** AI-09 — teacher edits; the total is recomputed in code. */
export async function editEvaluation(
  teacherId: string,
  evaluationId: string,
  patch: z.infer<typeof evaluationPatchSchema>,
) {
  const { evaluation, session } = await getOwnedGroupEvaluation(db(), teacherId, evaluationId);
  if (evaluation.status === "approved")
    throw new ApiError("conflict", t.evaluation.cannotEditApproved);
  const update: Record<string, unknown> = { teacher_edited: true };
  if (patch.scores) {
    update.scores = patch.scores;
    update.total_score = computeTotalScore(patch.scores);
  }
  if (patch.misconceptions) {
    const segs = rows<TranscriptSegmentRow>(
      await db().from("transcript_segments").select("*").eq("session_id", session.id),
    ).map((s) => ({ start: Number(s.start_sec), text: s.text }));
    update.misconceptions = patch.misconceptions.map((m) => {
      const v = verifyQuote(m.quote, segs, m.timestamp_sec);
      return { ...m, timestamp_sec: v.timestampSec, quote_verified: v.quoteVerified };
    });
  }
  if (patch.missingConcepts) update.missing_concepts = patch.missingConcepts;
  if (patch.strengths) update.strengths = patch.strengths;
  if (patch.summary !== undefined) update.summary = patch.summary;
  return row<GroupEvaluationRow>(
    await db().from("group_evaluations").update(update).eq("id", evaluationId).select("*").single(),
  );
}

/**
 * AI-08 / PTS-01 / ADR-022 — only approval writes score entries: every member of the group
 * receives the meeting's total score.
 */
export async function approveEvaluation(teacherId: string, evaluationId: string) {
  const { evaluation, session, group, cls } = await getOwnedGroupEvaluation(
    db(),
    teacherId,
    evaluationId,
  );
  const members = await getGroupMembers(group.id);
  check(
    await db()
      .from("group_evaluations")
      .update({ status: "approved", approved_by: teacherId, approved_at: nowIso() })
      .eq("id", evaluationId),
  );
  if (members.length) {
    check(
      await db()
        .from("score_entries")
        .upsert(
          members.map((m) => ({
            class_id: cls.id,
            student_id: m.id,
            source_type: "session",
            source_id: session.id,
            points: evaluation.total_score,
          })),
          { onConflict: "source_type,source_id,student_id" },
        ),
    );
  }
  check(await db().from("sessions").update({ status: "approved" }).eq("id", session.id));
}

export async function unapproveEvaluation(teacherId: string, evaluationId: string) {
  const { evaluation, session } = await getOwnedGroupEvaluation(db(), teacherId, evaluationId);
  if (evaluation.status !== "approved") return;
  check(
    await db()
      .from("group_evaluations")
      .update({ status: "suggested", approved_by: null, approved_at: null })
      .eq("id", evaluationId),
  );
  check(
    await db()
      .from("score_entries")
      .delete()
      .eq("source_type", "session")
      .eq("source_id", session.id),
  );
  check(await db().from("sessions").update({ status: "evaluated" }).eq("id", session.id));
}

/** Teacher dashboard: meetings waiting for approval. */
export async function listPendingEvaluations(teacherId: string) {
  const classes = rows<{ id: string }>(
    await db().from("classes").select("id").eq("teacher_id", teacherId),
  );
  if (!classes.length) return [];
  const topics = rows<{ id: string; title: string }>(
    await db()
      .from("topics")
      .select("id, title")
      .in(
        "class_id",
        classes.map((c) => c.id),
      ),
  );
  if (!topics.length) return [];
  const sessions = rows<{ id: string; title: string; topic_id: string; created_at: string }>(
    await db()
      .from("sessions")
      .select("id, title, topic_id, created_at")
      .in(
        "topic_id",
        topics.map((tp) => tp.id),
      )
      .eq("status", "evaluated")
      .order("created_at", { ascending: false }),
  );
  return sessions.map((s) => ({
    ...s,
    topicTitle: topics.find((tp) => tp.id === s.topic_id)?.title ?? "",
  }));
}
