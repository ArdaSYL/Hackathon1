import "server-only";
import { ApiError } from "@/lib/api/errors";
import { buildLeaderboard, type LeaderboardLine } from "@/lib/domain/leaderboard";
import { createAdminClient } from "@/lib/supabase/admin";
import type { AssessmentRow, ClassRow, ProfileRow, ScoreEntryRow } from "@/types/db";
import { maybeRow, rows } from "../db";
import { isClassMember } from "../ownership";
import { finalizeExpiredAttempts } from "./exam";

const db = () => createAdminClient();

export interface LeaderboardEntry extends LeaderboardLine {
  isMe: boolean;
}

/**
 * PTS-01/03/05 + ADR-023 — approved meeting points + post-meeting test points; visible to the
 * class teacher and members.
 */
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

  // Post-test attempts whose time ran out are scored lazily; do it before reading the scores.
  const expired = rows<AssessmentRow>(
    await db()
      .from("assessments")
      .select("*")
      .eq("class_id", classId)
      .eq("type", "post")
      .in("status", ["live", "closed"])
      .lte("ends_at", new Date().toISOString()),
  );
  for (const a of expired) await finalizeExpiredAttempts(a);

  const entries = rows<ScoreEntryRow>(
    await db()
      .from("score_entries")
      .select("student_id, source_type, points")
      .eq("class_id", classId),
  );
  const ids = [...new Set(entries.map((e) => e.student_id))];
  const profiles = ids.length
    ? rows<ProfileRow>(await db().from("profiles").select("id, full_name").in("id", ids))
    : [];
  const lines = buildLeaderboard(
    entries.map((e) => ({ studentId: e.student_id, sourceType: e.source_type, points: e.points })),
    new Map(profiles.map((p) => [p.id, p.full_name])),
  );
  return {
    cls: { id: cls.id, name: cls.name, grade: cls.grade, section: cls.section },
    entries: lines.map((l): LeaderboardEntry => ({ ...l, isMe: l.studentId === viewer.id })),
  };
}
