import "server-only";
import type { z } from "zod";
import { ApiError } from "@/lib/api/errors";
import { canReschedule, postTestStartAt } from "@/lib/domain/meetings";
import { t } from "@/lib/i18n/tr";
import type { postTestCreateSchema } from "@/lib/schemas/forms";
import { createAdminClient } from "@/lib/supabase/admin";
import type { AssessmentRow, GroupRow, QuestionRow } from "@/types/db";
import { check, row, rows } from "../db";
import { getOwnedGroup, getOwnedTopic } from "../ownership";
import { getPublishedGroups } from "./grouping";

const db = () => createAdminClient();

/**
 * ADR-020 — set (or clear) a group's meeting time. The group's post-meeting test copies that
 * have not opened yet move with it (meeting time + 40 min, ADR-021).
 */
export async function setMeetingTime(teacherId: string, groupId: string, meetingAt: string | null) {
  const { group } = await getOwnedGroup(db(), teacherId, groupId);
  const iso = meetingAt ? new Date(meetingAt).toISOString() : null;
  const updated = row<GroupRow>(
    await db().from("groups").update({ meeting_at: iso }).eq("id", group.id).select("*").single(),
  );
  const tests = rows<AssessmentRow>(
    await db().from("assessments").select("*").eq("group_id", group.id).eq("type", "post"),
  ).filter(canReschedule);
  if (tests.length) {
    check(
      await db()
        .from("assessments")
        .update({ scheduled_start_at: postTestStartAt(iso) })
        .in(
          "id",
          tests.map((a) => a.id),
        ),
    );
  }
  return { id: updated.id, meetingAt: updated.meeting_at, rescheduledTests: tests.length };
}

/**
 * ADR-021 — the teacher builds the post-meeting test once; one copy is published per group of
 * the published grouping, opening by itself 40 minutes after that group's meeting.
 */
export async function createPostTests(
  teacherId: string,
  topicId: string,
  input: z.infer<typeof postTestCreateSchema>,
) {
  const { topic } = await getOwnedTopic(db(), teacherId, topicId);
  const published = await getPublishedGroups(teacherId, topicId);
  if (!published?.groups.length) throw new ApiError("conflict", t.postTests.needsGroups);
  // ADR-025 — only the chosen groups; every id must belong to the published grouping.
  const wanted = input.groupIds ? new Set(input.groupIds) : null;
  if (wanted && [...wanted].some((id) => !published.groups.some((g) => g.id === id)))
    throw new ApiError("invalid_input");
  const targets = wanted ? published.groups.filter((g) => wanted.has(g.id)) : published.groups;
  const qs = rows<QuestionRow>(
    await db().from("questions").select("id, topic_id").in("id", input.questionIds),
  );
  if (qs.length !== new Set(input.questionIds).size || qs.some((q) => q.topic_id !== topicId))
    throw new ApiError("invalid_input");

  const created: AssessmentRow[] = [];
  for (const g of targets) {
    const a = row<AssessmentRow>(
      await db()
        .from("assessments")
        .insert({
          class_id: topic.class_id,
          topic_id: topicId,
          group_id: g.id,
          type: "post",
          title: t.postTests.copyTitle(input.title, g.name),
          duration_minutes: input.durationMinutes,
          status: "published",
          scheduled_start_at: postTestStartAt(g.meetingAt),
        })
        .select("*")
        .single(),
    );
    check(
      await db()
        .from("assessment_questions")
        .insert(
          input.questionIds.map((id, i) => ({
            assessment_id: a.id,
            question_id: id,
            position: i + 1,
          })),
        ),
    );
    created.push(a);
  }
  return { created: created.length };
}
