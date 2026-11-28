"use server";

import { redirect } from "next/navigation";
import { t } from "@/lib/i18n/tr";
import { signInSchema, signUpSchema } from "@/lib/schemas/forms";
import { createAdminClient } from "@/lib/supabase/admin";
import { createServerSupabase } from "@/lib/supabase/server";
import { homeForRole } from "@/lib/auth";

export interface AuthFormState {
  error?: string;
}

function safeNext(next: FormDataEntryValue | null): string | null {
  const s = typeof next === "string" ? next : "";
  return s.startsWith("/") && !s.startsWith("//") ? s : null;
}

async function supabaseOrError() {
  try {
    return { supabase: await createServerSupabase() };
  } catch {
    return { error: t.auth.notConfigured };
  }
}

export async function signIn(_: AuthFormState, form: FormData): Promise<AuthFormState> {
  const parsed = signInSchema.safeParse({
    email: form.get("email"),
    password: form.get("password"),
  });
  if (!parsed.success) return { error: t.auth.invalidCredentials };
  const { supabase, error } = await supabaseOrError();
  if (!supabase) return { error };
  const { data, error: authError } = await supabase.auth.signInWithPassword(parsed.data);
  if (authError || !data.user) return { error: t.auth.invalidCredentials };
  const { data: profile } = await createAdminClient()
    .from("profiles")
    .select("role")
    .eq("id", data.user.id)
    .maybeSingle();
  const role = (profile as { role: "teacher" | "student" } | null)?.role ?? "student";
  redirect(safeNext(form.get("next")) ?? homeForRole(role));
}

export async function signUp(_: AuthFormState, form: FormData): Promise<AuthFormState> {
  const parsed = signUpSchema.safeParse({
    email: form.get("email"),
    password: form.get("password"),
    fullName: form.get("fullName"),
    role: form.get("role"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? t.auth.signupFailed };
  const { supabase, error } = await supabaseOrError();
  if (!supabase) return { error };
  const { email, password, fullName, role } = parsed.data;
  const { data, error: authError } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name: fullName, role } },
  });
  if (authError || !data.user) return { error: authError?.message ?? t.auth.signupFailed };
  // The 0004 trigger creates the profile; upsert guards against a missing trigger.
  await createAdminClient()
    .from("profiles")
    .upsert({ id: data.user.id, role, full_name: fullName });
  if (!data.session)
    return { error: "Kayıt oluşturuldu. E-posta onayı açıksa önce e-postanızı onaylayın." };
  redirect(safeNext(form.get("next")) ?? homeForRole(role));
}

export async function signOut() {
  try {
    const supabase = await createServerSupabase();
    await supabase.auth.signOut();
  } catch {
    // not configured — nothing to sign out of
  }
  redirect("/login");
}
