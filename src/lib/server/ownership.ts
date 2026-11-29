import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { ApiError } from "@/lib/api/errors";
import type {
  AssessmentRow,
  ClassRow,
  GroupEvaluationRow,
  GroupingRunRow,
  GroupRow,
  RecordingRow,
  SessionRow,
  TopicRow,
} from "@/types/db";
import { maybeRow, row } from "./db";

/**
 * Object-level authorisation (NFR-SEC-04 / IDOR). Every lookup walks up to the class and
 * checks the teacher; a foreign id is reported as "not found" so existence is not leaked.
 */
export async function getOwnedClass(db: SupabaseClient, teacherId: string, classId: string) {
  const cls = maybeRow<ClassRow>(
    await db.from("classes").select("*").eq("id", classId).maybeSingle(),
  );
  if (!cls || cls.teacher_id !== teacherId) throw new ApiError("not_found");
  return cls;
}

export async function getOwnedTopic(db: SupabaseClient, teacherId: string, topicId: string) {
  const topic = row<TopicRow>(await db.from("topics").select("*").eq("id", topicId).maybeSingle());
  const cls = await getOwnedClass(db, teacherId, topic.class_id);
  return { topic, cls };
}

export async function getOwnedAssessment(
  db: SupabaseClient,
  teacherId: string,
  assessmentId: string,
) {
  const assessment = row<AssessmentRow>(
    await db.from("assessments").select("*").eq("id", assessmentId).maybeSingle(),
  );
  const cls = await getOwnedClass(db, teacherId, assessment.class_id);
  return { assessment, cls };
}

export async function getOwnedGroupingRun(db: SupabaseClient, teacherId: string, runId: string) {
  const run = row<GroupingRunRow>(
    await db.from("grouping_runs").select("*").eq("id", runId).maybeSingle(),
  );
  const { topic, cls } = await getOwnedTopic(db, teacherId, run.topic_id);
  return { run, topic, cls };
}

export async function getOwnedGroup(db: SupabaseClient, teacherId: string, groupId: string) {
  const group = row<GroupRow>(await db.from("groups").select("*").eq("id", groupId).maybeSingle());
  const rest = await getOwnedGroupingRun(db, teacherId, group.grouping_run_id);
  return { group, ...rest };
}

export async function getOwnedSession(db: SupabaseClient, teacherId: string, sessionId: string) {
  const session = row<SessionRow>(
    await db.from("sessions").select("*").eq("id", sessionId).maybeSingle(),
  );
  const rest = await getOwnedGroup(db, teacherId, session.group_id);
  return { session, ...rest };
}

export async function getOwnedRecording(
  db: SupabaseClient,
  teacherId: string,
  recordingId: string,
) {
  const recording = row<RecordingRow>(
    await db.from("recordings").select("*").eq("id", recordingId).maybeSingle(),
  );
  const rest = await getOwnedSession(db, teacherId, recording.session_id);
  return { recording, ...rest };
}

export async function getOwnedGroupEvaluation(
  db: SupabaseClient,
  teacherId: string,
  evaluationId: string,
) {
  const evaluation = row<GroupEvaluationRow>(
    await db.from("group_evaluations").select("*").eq("id", evaluationId).maybeSingle(),
  );
  const rest = await getOwnedSession(db, teacherId, evaluation.session_id);
  return { evaluation, ...rest };
}

export async function isClassMember(db: SupabaseClient, studentId: string, classId: string) {
  const m = maybeRow<{ class_id: string }>(
    await db
      .from("class_members")
      .select("class_id")
      .eq("class_id", classId)
      .eq("student_id", studentId)
      .maybeSingle(),
  );
  return !!m;
}

export async function assertClassMember(db: SupabaseClient, studentId: string, classId: string) {
  if (!(await isClassMember(db, studentId, classId))) throw new ApiError("not_found");
}
