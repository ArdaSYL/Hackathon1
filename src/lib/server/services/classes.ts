import "server-only";
import { ApiError } from "@/lib/api/errors";
import { generateJoinCode, isValidJoinCodeFormat, normalizeJoinCode } from "@/lib/domain/joinCode";
import { t } from "@/lib/i18n/tr";
import type { classCreateSchema, topicPatchSchema, topicSchema } from "@/lib/schemas/forms";
import { createAdminClient } from "@/lib/supabase/admin";
import type { ClassMemberRow, ClassRow, ProfileRow, TopicRow } from "@/types/db";
import type { z } from "zod";
import { check, maybeRow, row, rows } from "../db";
import { getOwnedClass, getOwnedTopic } from "../ownership";

const db = () => createAdminClient();

export interface ClassSummary extends ClassRow {
  studentCount: number;
}

export async function listTeacherClasses(teacherId: string): Promise<ClassSummary[]> {
  const classes = rows<ClassRow>(
    await db()
      .from("classes")
      .select("*")
      .eq("teacher_id", teacherId)
      .order("created_at", { ascending: false }),
  );
  if (!classes.length) return [];
  const members = rows<ClassMemberRow>(
    await db()
      .from("class_members")
      .select("class_id, student_id")
      .in(
        "class_id",
        classes.map((c) => c.id),
      ),
  );
  return classes.map((c) => ({
    ...c,
    studentCount: members.filter((m) => m.class_id === c.id).length,
  }));
}

export async function createClass(teacherId: string, input: z.infer<typeof classCreateSchema>) {
  for (let attempt = 0; attempt < 5; attempt++) {
    const res = await db()
      .from("classes")
      .insert({ teacher_id: teacherId, ...input, join_code: generateJoinCode() })
      .select("*")
      .single();
    if (res.error?.code === "23505") continue; // join_code collision → retry
    return row<ClassRow>(res);
  }
  throw new ApiError("internal");
}

export interface MemberInfo {
  id: string;
  fullName: string;
  joinedAt: string;
}

export async function getClassMembers(classId: string): Promise<MemberInfo[]> {
  const members = rows<ClassMemberRow>(
    await db().from("class_members").select("*").eq("class_id", classId),
  );
  if (!members.length) return [];
  const profiles = rows<ProfileRow>(
    await db()
      .from("profiles")
      .select("id, full_name")
      .in(
        "id",
        members.map((m) => m.student_id),
      ),
  );
  const nameBy = new Map(profiles.map((p) => [p.id, p.full_name]));
  return members
    .map((m) => ({
      id: m.student_id,
      fullName: nameBy.get(m.student_id) ?? "?",
      joinedAt: m.joined_at,
    }))
    .sort((a, b) => a.fullName.localeCompare(b.fullName, "tr"));
}

export async function getClassDetail(teacherId: string, classId: string) {
  const cls = await getOwnedClass(db(), teacherId, classId);
  const [members, topics] = await Promise.all([
    getClassMembers(classId),
    rows<TopicRow>(
      await db().from("topics").select("*").eq("class_id", classId).order("created_at"),
    ),
  ]);
  return { cls, members, topics };
}

export async function removeMember(teacherId: string, classId: string, studentId: string) {
  await getOwnedClass(db(), teacherId, classId);
  check(
    await db().from("class_members").delete().eq("class_id", classId).eq("student_id", studentId),
  );
}

export async function createTopic(
  teacherId: string,
  classId: string,
  input: z.infer<typeof topicSchema>,
) {
  await getOwnedClass(db(), teacherId, classId);
  return row<TopicRow>(
    await db()
      .from("topics")
      .insert({
        class_id: classId,
        title: input.title,
        difficulty: input.difficulty,
        key_concepts: input.keyConcepts,
        material_summary: input.materialSummary || null,
        material_links: input.materialLinks,
      })
      .select("*")
      .single(),
  );
}

export async function updateTopic(
  teacherId: string,
  topicId: string,
  patch: z.infer<typeof topicPatchSchema>,
) {
  await getOwnedTopic(db(), teacherId, topicId);
  const update: Record<string, unknown> = {};
  if (patch.title !== undefined) update.title = patch.title;
  if (patch.difficulty !== undefined) update.difficulty = patch.difficulty;
  if (patch.keyConcepts !== undefined) update.key_concepts = patch.keyConcepts;
  if (patch.materialSummary !== undefined) update.material_summary = patch.materialSummary || null;
  if (patch.materialLinks !== undefined) update.material_links = patch.materialLinks;
  return row<TopicRow>(
    await db().from("topics").update(update).eq("id", topicId).select("*").single(),
  );
}

export async function joinClassByCode(studentId: string, rawCode: string) {
  const code = normalizeJoinCode(rawCode);
  if (!isValidJoinCodeFormat(code)) throw new ApiError("not_found", t.join.invalidCode);
  const cls = maybeRow<ClassRow>(
    await db().from("classes").select("*").eq("join_code", code).maybeSingle(),
  );
  if (!cls) throw new ApiError("not_found", t.join.invalidCode);
  const res = await db().from("class_members").insert({ class_id: cls.id, student_id: studentId });
  if (res.error?.code === "23505") throw new ApiError("conflict", t.join.alreadyMember);
  check(res);
  return cls;
}

export async function listStudentClasses(studentId: string): Promise<ClassRow[]> {
  const memberships = rows<ClassMemberRow>(
    await db().from("class_members").select("class_id").eq("student_id", studentId),
  );
  if (!memberships.length) return [];
  return rows<ClassRow>(
    await db()
      .from("classes")
      .select("*")
      .in(
        "id",
        memberships.map((m) => m.class_id),
      )
      .order("created_at"),
  );
}

/** Teacher class list without the join code is never needed; students get a reduced view. */
export function toStudentClassView(c: ClassRow) {
  return { id: c.id, name: c.name, grade: c.grade, section: c.section, term: c.term };
}
