import "server-only";
import { z } from "zod";

/**
 * Server-side environment, validated with zod (docs/SPEC.md §14).
 * Validation is lazy (first call of getServerEnv) so `next build` and unit
 * tests work without any external accounts configured.
 */

const flag = (defaultValue: boolean) =>
  z
    .enum(["true", "false", "1", "0", ""])
    .optional()
    .transform((v) => (v === undefined || v === "" ? defaultValue : v === "true" || v === "1"));

const optionalString = z
  .string()
  .optional()
  .transform((v) => (v && v.trim().length > 0 ? v.trim() : undefined));

export const DEFAULT_ANTHROPIC_MODEL = "claude-sonnet-5-5";
/** Free tier in Google AI Studio (ADR-027). */
export const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";

export const serverEnvSchema = z
  .object({
    NEXT_PUBLIC_SUPABASE_URL: optionalString,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: optionalString,
    SUPABASE_SERVICE_ROLE_KEY: optionalString,

    /** Which LLM evaluates meetings when MOCK_AI=false (ADR-027). */
    AI_PROVIDER: z
      .enum(["anthropic", "gemini"])
      .optional()
      .transform((v) => v ?? "anthropic"),
    ANTHROPIC_API_KEY: optionalString,
    ANTHROPIC_MODEL: optionalString.transform((v) => v ?? DEFAULT_ANTHROPIC_MODEL),
    GEMINI_API_KEY: optionalString,
    GEMINI_MODEL: optionalString.transform((v) => v ?? DEFAULT_GEMINI_MODEL),
    MOCK_AI: flag(true),

    STT_PROVIDER: z
      .enum(["openai", "faster-whisper", "mock"])
      .optional()
      .transform((v) => v ?? "openai"),
    OPENAI_API_KEY: optionalString,
    OPENAI_STT_MODEL: optionalString.transform((v) => v ?? "whisper-1"),
    FASTER_WHISPER_URL: optionalString,
    FASTER_WHISPER_API_KEY: optionalString,
    MOCK_STT: flag(true),

    NEXT_PUBLIC_APP_NAME: optionalString.transform((v) => v ?? "Birlikte"),
    MAX_AUDIO_MB: z.coerce
      .number()
      .positive()
      .optional()
      .transform((v) => v ?? 25),
  })
  .superRefine((env, ctx) => {
    if (!env.MOCK_AI && env.AI_PROVIDER === "gemini" && !env.GEMINI_API_KEY) {
      ctx.addIssue({
        code: "custom",
        path: ["GEMINI_API_KEY"],
        message: "MOCK_AI=false ve AI_PROVIDER=gemini iken GEMINI_API_KEY zorunludur.",
      });
    }
    if (!env.MOCK_AI && env.AI_PROVIDER === "anthropic" && !env.ANTHROPIC_API_KEY) {
      ctx.addIssue({
        code: "custom",
        path: ["ANTHROPIC_API_KEY"],
        message: "MOCK_AI=false iken ANTHROPIC_API_KEY zorunludur.",
      });
    }
    if (!env.MOCK_STT && env.STT_PROVIDER === "openai" && !env.OPENAI_API_KEY) {
      ctx.addIssue({
        code: "custom",
        path: ["OPENAI_API_KEY"],
        message: "MOCK_STT=false ve STT_PROVIDER=openai iken OPENAI_API_KEY zorunludur.",
      });
    }
    if (!env.MOCK_STT && env.STT_PROVIDER === "faster-whisper" && !env.FASTER_WHISPER_URL) {
      ctx.addIssue({
        code: "custom",
        path: ["FASTER_WHISPER_URL"],
        message: "STT_PROVIDER=faster-whisper iken FASTER_WHISPER_URL zorunludur.",
      });
    }
  });

export type ServerEnv = z.infer<typeof serverEnvSchema>;

export function parseServerEnv(source: Record<string, string | undefined>): ServerEnv {
  const result = serverEnvSchema.safeParse(source);
  if (!result.success) {
    const details = result.error.issues
      .map((i) => `  - ${i.path.join(".")}: ${i.message}`)
      .join("\n");
    throw new Error(`Geçersiz ortam değişkenleri (.env.local / Vercel env):\n${details}`);
  }
  return result.data;
}

let cached: ServerEnv | null = null;

export function getServerEnv(): ServerEnv {
  if (!cached) cached = parseServerEnv(process.env);
  return cached;
}

/** Supabase settings are required at request time (not at build time). */
export function requireSupabaseEnv() {
  const env = getServerEnv();
  if (!env.NEXT_PUBLIC_SUPABASE_URL || !env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    throw new Error(
      "Supabase yapılandırılmamış: NEXT_PUBLIC_SUPABASE_URL ve NEXT_PUBLIC_SUPABASE_ANON_KEY gerekli. docs/SETUP.md adım 1'e bakın.",
    );
  }
  return {
    url: env.NEXT_PUBLIC_SUPABASE_URL,
    anonKey: env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    serviceRoleKey: env.SUPABASE_SERVICE_ROLE_KEY,
  };
}

export function isSupabaseConfigured(): boolean {
  const env = getServerEnv();
  return !!(
    env.NEXT_PUBLIC_SUPABASE_URL &&
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
    env.SUPABASE_SERVICE_ROLE_KEY
  );
}
