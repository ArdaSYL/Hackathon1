import "server-only";
import { redirect } from "next/navigation";
import { ApiError } from "@/lib/api/errors";
import { isSupabaseConfigured } from "@/lib/config/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { createServerSupabase } from "@/lib/supabase/server";
import type { ProfileRow, Role } from "@/types/db";

/**
 * The authoritative role comes from `profiles` (not user metadata, which users can edit).
 */
export async function getCurrentProfile(): Promise<ProfileRow | null> {
  const supabase = await createServerSupabase();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;
  const { data: profile } = await createAdminClient()
    .from("profiles")
    .select("id, role, full_name, created_at")
    .eq("id", data.user.id)
    .maybeSingle();
  return (profile as ProfileRow | null) ?? null;
}

async function requireRole(role: Role): Promise<ProfileRow> {
  const profile = await getCurrentProfile();
  if (!profile) throw new ApiError("unauthorized");
  if (profile.role !== role) throw new ApiError("forbidden");
  return profile;
}

/** For route handlers / server actions (AUTH-09). */
export const requireTeacher = () => requireRole("teacher");
export const requireStudent = () => requireRole("student");

/** For pages: redirect instead of throwing. */
export async function requireTeacherPage(): Promise<ProfileRow> {
  if (!isSupabaseConfigured()) redirect("/setup");
  const p = await getCurrentProfile();
  if (!p) redirect("/login");
  if (p.role !== "teacher") redirect("/student");
  return p;
}

export async function requireStudentPage(): Promise<ProfileRow> {
  if (!isSupabaseConfigured()) redirect("/setup");
  const p = await getCurrentProfile();
  if (!p) redirect("/login");
  if (p.role !== "student") redirect("/teacher");
  return p;
}

export function homeForRole(role: Role) {
  return role === "teacher" ? "/teacher" : "/student";
}
