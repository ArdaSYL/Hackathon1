import "server-only";
import { ApiError } from "@/lib/api/errors";
import { createAdminClient } from "@/lib/supabase/admin";
import type { ClassRow, LeaderboardRow } from "@/types/db";
import { maybeRow, rows } from "../db";
import { isClassMember } from "../ownership";

const db = () => createAdminClient();

export interface LeaderboardEntry {
  position: number;
  studentId: string;
  fullName: string;
  totalPoints: number;
  sourceCount: number;
  isMe: boolean;
}

/** PTS-01/03/05 — approved session points only; visible to the class teacher and members. */
export async function getLeaderboard(
  viewer: { id: string; role: "teacher" | "student" },
  classId: string,
) {
  const cls = maybeRow<ClassRow>(
    await db().from("classes").select("*").eq("id", classId).maybeSingle(),
  );
  if (!cls) throw new ApiError("not_found");
  const allowed =
    viewer.role === "teacher"
      ? cls.teacher_id === viewer.id
      : await isClassMember(db(), viewer.id, classId);
  if (!allowed) throw new ApiError("not_found");
  const lb = rows<LeaderboardRow>(
    await db().from("leaderboard_view").select("*").eq("class_id", classId).order("rank"),
  );
  const entries: LeaderboardEntry[] = lb.map((r) => ({
    position: r.rank,
    studentId: r.student_id,
    fullName: r.full_name,
    totalPoints: r.total_points,
    sourceCount: r.source_count,
    isMe: r.student_id === viewer.id,
  }));
  return { cls: { id: cls.id, name: cls.name, grade: cls.grade, section: cls.section }, entries };
}
