import "server-only";
import type { z } from "zod";
import { ApiError } from "@/lib/api/errors";
import { validateAssessmentComposition } from "@/lib/domain/composition";
import { isDueToStart, scheduledLiveWindow, statusWhenDue } from "@/lib/domain/meetings";
import { t } from "@/lib/i18n/tr";
import type { assessmentCreateSchema } from "@/lib/schemas/forms";
import { createAdminClient } from "@/lib/supabase/admin";
import type { AssessmentQuestionRow, AssessmentRow, QuestionRow } from "@/types/db";
import { check, maybeRow, row, rows } from "../db";
import { getOwnedAssessment, getOwnedTopic } from "../ownership";

const db = () => createAdminClient();

/**
 * ADR-021 — scheduled tests open lazily: whenever a list or a test is read, every published
 * test whose scheduled time has passed becomes live (no cron needed). The conditional update
 * makes concurrent readers safe.
 */
export async function activateDueAssessments(list: AssessmentRow[]): Promise<AssessmentRow[]> {
  const now = Date.now();
  return Promise.all(
    list.map(async (a) => {
      // A group's post-meeting copy has no teacher to close it: close it once its time is up.
      // (Open attempts are scored lazily by finalizeExpiredAttempts on the next read.)
      if (
        a.type === "post" &&
        a.group_id &&
        a.status === "live" &&
        a.ends_at &&
        new Date(a.ends_at).getTime() <= now
      ) {
        return row<AssessmentRow>(
          await db()
            .from("assessments")
            .update({ status: "closed" })
            .eq("id", a.id)
            .select("*")
            .single(),
        );
      }
      if (!isDueToStart(a, now) || !a.scheduled_start_at) return a;
      const window = scheduledLiveWindow(a.scheduled_start_at, a.duration_minutes);
      // Nobody can have started it before it opened, so a missed window closes it directly.
      const status = statusWhenDue(a.scheduled_start_at, a.duration_minutes, now);
      const updated = maybeRow<AssessmentRow>(
        await db()
          .from("assessments")
          .update({ status, ...window })
          .eq("id", a.id)
          .eq("status", "published")
          .select("*")
          .maybeSingle(),
      );
      return (
        updated ??
        row<AssessmentRow>(await db().from("assessments").select("*").eq("id", a.id).single())
      );
    }),
  );
}

export async function listTopicAssessments(
  teacherId: string,
  topicId: string,
): Promise<AssessmentRow[]> {
  await getOwnedTopic(db(), teacherId, topicId);
  return activateDueAssessments(
    rows<AssessmentRow>(
      await db()
        .from("assessments")
        .select("*")
        .eq("topic_id", topicId)
        .order("created_at", { ascending: false }),
    ),
  );
}

export async function getAssessmentQuestions(assessmentId: string) {
  const links = rows<AssessmentQuestionRow>(
    await db()
      .from("assessment_questions")
      .select("*")
      .eq("assessment_id", assessmentId)
      .order("position"),
  );
  if (!links.length) return [];
  const qs = rows<QuestionRow>(
    await db()
      .from("questions")
      .select("*")
      .in(
        "id",
        links.map((l) => l.question_id),
      ),
  );
  const by = new Map(qs.map((q) => [q.id, q]));
  return links
    .map((l) => ({ ...by.get(l.question_id)!, position: l.position }))
    .filter((q) => q.id);
}

/** QB-05 / QB-07 — create (and optionally publish) a test from topic questions. */
export async function createAssessment(
  teacherId: string,
  topicId: string,
  input: z.infer<typeof assessmentCreateSchema>,
) {
  const { topic } = await getOwnedTopic(db(), teacherId, topicId);
  const qs = rows<QuestionRow>(
    await db().from("questions").select("id, difficulty, topic_id").in("id", input.questionIds),
  );
  if (qs.length !== new Set(input.questionIds).size || qs.some((q) => q.topic_id !== topicId)) {
    throw new ApiError("invalid_input");
  }
  const byId = new Map(qs.map((q) => [q.id, q]));
  const ordered = input.questionIds.map((id) => byId.get(id)!);
  const composition = validateAssessmentComposition(ordered);
  if (input.publish && !composition.ok)
    throw new ApiError("invalid_input", composition.errors.join(" · "));

  const assessment = row<AssessmentRow>(
    await db()
      .from("assessments")
      .insert({
        class_id: topic.class_id,
        topic_id: topicId,
        type: input.type,
        title: input.title,
        duration_minutes: input.durationMinutes,
        status: input.publish ? "published" : "draft",
      })
      .select("*")
      .single(),
  );
  check(
    await db()
      .from("assessment_questions")
      .insert(
        ordered.map((q, i) => ({
          assessment_id: assessment.id,
          question_id: q.id,
          position: i + 1,
        })),
      ),
  );
  return { assessment, composition };
}

export async function publishAssessment(teacherId: string, assessmentId: string) {
  const { assessment } = await getOwnedAssessment(db(), teacherId, assessmentId);
  if (assessment.status !== "draft") throw new ApiError("conflict", t.common.genericError);
  const qs = await getAssessmentQuestions(assessmentId);
  const composition = validateAssessmentComposition(qs);
  if (!composition.ok) throw new ApiError("invalid_input", composition.errors.join(" · "));
  return row<AssessmentRow>(
    await db()
      .from("assessments")
      .update({ status: "published" })
      .eq("id", assessmentId)
      .select("*")
      .single(),
  );
}
