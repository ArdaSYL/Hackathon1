import "server-only";
import type { z } from "zod";
import { ApiError } from "@/lib/api/errors";
import { t } from "@/lib/i18n/tr";
import type { questionPatchSchema, questionSchema } from "@/lib/schemas/forms";
import { createAdminClient } from "@/lib/supabase/admin";
import type { AssessmentQuestionRow, AttemptRow, QuestionRow } from "@/types/db";
import { check, row, rows } from "../db";
import { getOwnedTopic } from "../ownership";

const db = () => createAdminClient();

export async function listQuestions(teacherId: string, topicId: string): Promise<QuestionRow[]> {
  await getOwnedTopic(db(), teacherId, topicId);
  return rows<QuestionRow>(
    await db().from("questions").select("*").eq("topic_id", topicId).order("created_at"),
  );
}

async function getOwnedQuestion(teacherId: string, questionId: string) {
  const q = row<QuestionRow>(
    await db().from("questions").select("*").eq("id", questionId).maybeSingle(),
  );
  await getOwnedTopic(db(), teacherId, q.topic_id);
  return q;
}

/** QB-09 — a question used by a test that already has attempts is frozen. */
async function assertEditable(questionId: string) {
  const links = rows<AssessmentQuestionRow>(
    await db().from("assessment_questions").select("assessment_id").eq("question_id", questionId),
  );
  if (!links.length) return { used: false };
  const attempts = rows<AttemptRow>(
    await db()
      .from("attempts")
      .select("id")
      .in(
        "assessment_id",
        links.map((l) => l.assessment_id),
      )
      .limit(1),
  );
  if (attempts.length) throw new ApiError("conflict", t.questions.inUse);
  return { used: true };
}

export async function createQuestion(
  teacherId: string,
  topicId: string,
  input: z.infer<typeof questionSchema>,
) {
  await getOwnedTopic(db(), teacherId, topicId);
  return row<QuestionRow>(
    await db()
      .from("questions")
      .insert({
        topic_id: topicId,
        text: input.text,
        options: input.options,
        correct_index: input.correctIndex,
        difficulty: input.difficulty,
      })
      .select("*")
      .single(),
  );
}

export async function updateQuestion(
  teacherId: string,
  questionId: string,
  patch: z.infer<typeof questionPatchSchema>,
) {
  await getOwnedQuestion(teacherId, questionId);
  await assertEditable(questionId);
  const update: Record<string, unknown> = {};
  if (patch.text !== undefined) update.text = patch.text;
  if (patch.options !== undefined) update.options = patch.options;
  if (patch.correctIndex !== undefined) update.correct_index = patch.correctIndex;
  if (patch.difficulty !== undefined) update.difficulty = patch.difficulty;
  return row<QuestionRow>(
    await db().from("questions").update(update).eq("id", questionId).select("*").single(),
  );
}

export async function deleteQuestion(teacherId: string, questionId: string) {
  await getOwnedQuestion(teacherId, questionId);
  const { used } = await assertEditable(questionId);
  if (used) throw new ApiError("conflict", t.questions.inUse);
  check(await db().from("questions").delete().eq("id", questionId));
}
