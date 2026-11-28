import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { requireSupabaseEnv } from "@/lib/config/env";

let cached: SupabaseClient | null = null;

/**
 * Service-role client — bypasses RLS. ONLY use after requireTeacher()/requireStudent()
 * and an ownership check (docs/SPEC.md §7.1).
 */
export function createAdminClient(): SupabaseClient {
  if (cached) return cached;
  const { url, serviceRoleKey } = requireSupabaseEnv();
  if (!serviceRoleKey) {
    throw new Error(
      "SUPABASE_SERVICE_ROLE_KEY tanımlı değil (sadece sunucu). docs/SETUP.md adım 1.",
    );
  }
  cached = createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return cached;
}
