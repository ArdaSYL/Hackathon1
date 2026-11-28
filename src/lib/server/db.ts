import "server-only";
import { ApiError } from "@/lib/api/errors";

type Res<T> = { data: T | null; error: { message: string; code?: string } | null };

/** Narrows a Supabase result to a row type (ADR-012) and maps DB errors. */
export function rows<T>(res: Res<unknown>): T[] {
  if (res.error) throw dbError(res.error);
  return (res.data ?? []) as T[];
}

export function maybeRow<T>(res: Res<unknown>): T | null {
  if (res.error) throw dbError(res.error);
  return (res.data as T | null) ?? null;
}

export function row<T>(res: Res<unknown>): T {
  const r = maybeRow<T>(res);
  if (!r) throw new ApiError("not_found");
  return r;
}

export function check(res: { error: { message: string; code?: string } | null }) {
  if (res.error) throw dbError(res.error);
}

function dbError(e: { message: string; code?: string }) {
  if (e.code === "23505") return new ApiError("conflict", "Bu kayıt zaten var.");
  if (e.code === "23503")
    return new ApiError("conflict", "Bu kayıt başka kayıtlarda kullanıldığı için işlem yapılamaz.");
  console.error("DB error", e);
  return new ApiError("internal");
}

export const nowIso = () => new Date().toISOString();
