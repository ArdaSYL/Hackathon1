import "server-only";
import type { z } from "zod";
import { ApiError } from "@/lib/api/errors";
import { assembleEvaluationRecords, prepareEvaluation } from "@/lib/domain/evaluationAssembly";
import { unmaskText } from "@/lib/domain/masking";
import { verifyQuote } from "@/lib/domain/quoteVerify";
import { computeTotalScore } from "@/lib/domain/rubric";
import { t } from "@/lib/i18n/tr";
import { PROMPT_VERSION } from "@/lib/prompts/evaluation";
import { EvaluationError, getEvaluationProvider } from "@/lib/providers/llm";
import type { evaluationPatchSchema } from "@/lib/schemas/forms";
import { createAdminClient } from "@/lib/supabase/admin";
import type { EvaluationRow, SpeakingStatRow, TranscriptSegmentRow } from "@/types/db";
import { check, nowIso, row, rows } from "../db";
import { getOwnedEvaluation, getOwnedSession } from "../ownership";
import { getGroupMembers } from "./sessions";

const db = () => createAdminClient();

const toSegments = (segs: TranscriptSegmentRow[]) =>
  segs
    .filter((s) => s.student_id)
    .map((s) => ({
      studentId: s.student_id!,
      start: Number(s.start_sec),
      end: Number(s.end_sec),
      text: s.text,
    }))
    .sort((a, b) => a.start - b.start || a.studentId.localeCompare(b.studentId));

/** SPEC §10.5 — evaluation orchestration. Approved evaluations are never overwritten. */
export async function evaluateSession(teacherId: string, sessionId: string) {
  const { session, group, topic, cls } = await getOwnedSession(db(), teacherId, sessionId);
  if (!["transcribed", "evaluated", "failed"].includes(session.status))
    throw new ApiError("conflict", t.evaluation.notReady);

  const [members, segRows, statRows, existing] = await Promise.all([
    getGroupMembers(group.id),
    rows<TranscriptSegmentRow>(
      await db().from("transcript_segments").select("*").eq("session_id", sessionId),
    ),
    rows<SpeakingStatRow>(
      await db().from("speaking_stats").select("*").eq("session_id", sessionId),
    ),
    rows<EvaluationRow>(await db().from("evaluations").select("*").eq("session_id", sessionId)),
  ]);
  if (!segRows.length) throw new ApiError("conflict", t.evaluation.notReady);
  const approved = new Set(
    existing.filter((e) => e.status === "approved").map((e) => e.student_id),
  );
  const segments = toSegments(segRows);
  const stats = statRows.map((s) => ({
    studentId: s.student_id,
    speakingSeconds: Number(s.speaking_seconds),
    wordCount: s.word_count,
    sharePercent: Number(s.share_percent),
  }));
  const prepared = prepareEvaluation(members, segments, stats);
  const toEvaluate = prepared.evaluable.filter((e) => !approved.has(e.studentId));

  check(
    await db().from("sessions").update({ status: "evaluating", error: null }).eq("id", sessionId),
  );
  const provider = getEvaluationProvider();
  let output = null;
  let model = provider.name;
  try {
    if (toEvaluate.length) {
      const r = await provider.evaluate({
        topicTitle: topic.title,
        gradeLevel: cls.grade,
        keyConcepts: topic.key_concepts,
        materialSummary: topic.material_summary ?? undefined,
        students: toEvaluate.map(({ label, speakingSeconds, sharePercent, wordCount }) => ({
          label,
          speakingSeconds,
          sharePercent,
          wordCount,
        })),
        transcript: prepared.transcript,
      });
      output = r.output;
      model = r.model;
    }
  } catch (e) {
    const message =
      e instanceof EvaluationError ? `${t.evaluation.failed} (${e.code})` : t.evaluation.failed;
    await db().from("sessions").update({ status: "failed", error: message }).eq("id", sessionId);
    throw new ApiError("provider_error", message);
  }

  const records = assembleEvaluationRecords(prepared, output, segments).filter(
    (r) => !approved.has(r.studentId),
  );
  if (records.length) {
    check(
      await db()
        .from("evaluations")
        .upsert(
          records.map((r) => ({
            session_id: sessionId,
            student_id: r.studentId,
            status: r.status,
            scores: r.scores,
            score_rationale: r.scoreRationale,
            total_score: r.totalScore,
            misconceptions: r.misconceptions,
            missing_concepts: r.missingConcepts,
            strengths: r.strengths,
            summary: r.summary,
            model,
            prompt_version: PROMPT_VERSION,
            raw_output: r.raw,
            teacher_edited: false,
            approved_by: null,
            approved_at: null,
          })),
          { onConflict: "session_id,student_id" },
        ),
    );
  }
  const insights = output
    ? {
        common_misconceptions: output.group_level.common_misconceptions.map((x) =>
          unmaskText(x, prepared.maskMap),
        ),
        uncovered_key_concepts: output.group_level.uncovered_key_concepts,
        discussion_quality_note: unmaskText(
          output.group_level.discussion_quality_note,
          prepared.maskMap,
        ),
      }
    : session.group_insights;
  check(
    await db()
      .from("sessions")
      .update({ status: "evaluated", group_insights: insights })
      .eq("id", sessionId),
  );
  return { evaluated: records.length };
}

/** AI-09 (MVP) — teacher edits; total is recomputed in code. */
export async function editEvaluation(
  teacherId: string,
  evaluationId: string,
  patch: z.infer<typeof evaluationPatchSchema>,
) {
  const { evaluation, session } = await getOwnedEvaluation(db(), teacherId, evaluationId);
  if (evaluation.status === "approved")
    throw new ApiError("conflict", t.evaluation.cannotEditApproved);
  if (evaluation.status === "not_evaluable")
    throw new ApiError("conflict", t.evaluation.notEvaluable);
  const update: Record<string, unknown> = { teacher_edited: true };
  if (patch.scores) {
    update.scores = patch.scores;
    update.total_score = computeTotalScore(patch.scores);
  }
  if (patch.misconceptions) {
    const own = rows<TranscriptSegmentRow>(
      await db()
        .from("transcript_segments")
        .select("*")
        .eq("session_id", session.id)
        .eq("student_id", evaluation.student_id),
    ).map((s) => ({ start: Number(s.start_sec), text: s.text }));
    update.misconceptions = patch.misconceptions.map((m) => {
      const v = verifyQuote(m.quote, own, m.timestamp_sec);
      return { ...m, timestamp_sec: v.timestampSec, quote_verified: v.quoteVerified };
    });
  }
  if (patch.missingConcepts) update.missing_concepts = patch.missingConcepts;
  if (patch.strengths) update.strengths = patch.strengths;
  if (patch.summary !== undefined) update.summary = patch.summary;
  return row<EvaluationRow>(
    await db().from("evaluations").update(update).eq("id", evaluationId).select("*").single(),
  );
}

async function refreshSessionApproval(sessionId: string) {
  const evals = rows<EvaluationRow>(
    await db().from("evaluations").select("status").eq("session_id", sessionId),
  );
  const all = evals.length > 0 && evals.every((e) => e.status !== "suggested");
  const anyApproved = evals.some((e) => e.status === "approved");
  check(
    await db()
      .from("sessions")
      .update({ status: all && anyApproved ? "approved" : "evaluated" })
      .eq("id", sessionId),
  );
}

/** AI-08 / PTS-01 — only approval writes a score entry. */
export async function approveEvaluation(teacherId: string, evaluationId: string) {
  const { evaluation, session, cls } = await getOwnedEvaluation(db(), teacherId, evaluationId);
  if (evaluation.status === "not_evaluable")
    throw new ApiError("conflict", t.evaluation.notEvaluable);
  check(
    await db()
      .from("evaluations")
      .update({ status: "approved", approved_by: teacherId, approved_at: nowIso() })
      .eq("id", evaluationId),
  );
  check(
    await db()
      .from("score_entries")
      .upsert(
        {
          class_id: cls.id,
          student_id: evaluation.student_id,
          source_type: "session",
          source_id: session.id,
          points: evaluation.total_score,
        },
        { onConflict: "source_type,source_id,student_id" },
      ),
  );
  await refreshSessionApproval(session.id);
}

export async function unapproveEvaluation(teacherId: string, evaluationId: string) {
  const { evaluation, session } = await getOwnedEvaluation(db(), teacherId, evaluationId);
  if (evaluation.status !== "approved") return;
  check(
    await db()
      .from("evaluations")
      .update({ status: "suggested", approved_by: null, approved_at: null })
      .eq("id", evaluationId),
  );
  check(
    await db()
      .from("score_entries")
      .delete()
      .eq("source_type", "session")
      .eq("source_id", session.id)
      .eq("student_id", evaluation.student_id),
  );
  await refreshSessionApproval(session.id);
}

export async function approveAll(teacherId: string, sessionId: string) {
  await getOwnedSession(db(), teacherId, sessionId);
  const pending = rows<EvaluationRow>(
    await db()
      .from("evaluations")
      .select("id")
      .eq("session_id", sessionId)
      .eq("status", "suggested"),
  );
  for (const e of pending) await approveEvaluation(teacherId, e.id);
  return { approved: pending.length };
}

/** Teacher dashboard: sessions waiting for approval. */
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
