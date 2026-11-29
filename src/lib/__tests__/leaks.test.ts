import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/** SPEC §7.3 leak checklist — static guards over the source tree. */
const ROOT = path.resolve(__dirname, "../../..");
const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((f) => {
    const p = path.join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : /\.(ts|tsx)$/.test(f) ? [p] : [];
  });
const src = walk(path.join(ROOT, "src")).filter((f) => !f.includes("__tests__"));
const read = (f: string) => readFileSync(f, "utf8");

const STUDENT_FACING = src.filter((f) =>
  [
    "src/app/student/",
    "src/app/api/student/",
    "src/app/api/attempts/",
    "src/app/api/join/",
    "src/app/api/assessments/[id]/attempts/",
    "src/components/features/exam/",
    "src/components/features/student/",
    "src/components/features/leaderboard/",
  ].some((p) => f.replace(/\\/g, "/").includes(p)),
);

describe("student-facing code never touches secret fields", () => {
  it("has files to check", () => expect(STUDENT_FACING.length).toBeGreaterThan(8));
  it.each(STUDENT_FACING.map((f) => [path.relative(ROOT, f), f]))("%s", (_rel, f) => {
    expect(read(f)).not.toMatch(
      /correct_index|correctIndex|weighted_score|weightedScore|raw_score|score_percent|maxScore|breakdown|\btier\b|student_tiers|evaluations|transcript_segments/,
    );
  });
});

describe("client bundles never import server-only modules (H-04)", () => {
  const clientFiles = src.filter((f) => /^\s*["']use client["']/.test(read(f)));
  it.each(clientFiles.map((f) => [path.relative(ROOT, f), f]))("%s", (_rel, f) => {
    expect(read(f)).not.toMatch(
      /@\/lib\/(supabase\/admin|supabase\/server|config\/env|server\/|providers\/|auth)["']/,
    );
  });
});

describe("no secret behind NEXT_PUBLIC_", () => {
  it("only URL, anon key and app name are public", () => {
    const used = new Set<string>();
    for (const f of src)
      for (const m of read(f).matchAll(/process\.env\.(NEXT_PUBLIC_[A-Z_]+)/g)) used.add(m[1]);
    for (const line of read(path.join(ROOT, ".env.example")).split("\n")) {
      const m = line.match(/^(NEXT_PUBLIC_[A-Z_]+)=/);
      if (m) used.add(m[1]);
    }
    expect([...used].sort()).toEqual([
      "NEXT_PUBLIC_APP_NAME",
      "NEXT_PUBLIC_SUPABASE_ANON_KEY",
      "NEXT_PUBLIC_SUPABASE_URL",
    ]);
  });
  it("secret modules are guarded with server-only", () => {
    for (const rel of [
      "src/lib/supabase/admin.ts",
      "src/lib/config/env.ts",
      "src/lib/providers/llm/anthropic.ts",
      "src/lib/providers/llm/index.ts",
      "src/lib/providers/stt/index.ts",
    ]) {
      expect(read(path.join(ROOT, rel)), rel).toMatch(/import "server-only"/);
    }
  });
});

describe("every API route authorises", () => {
  const routes = src.filter((f) => {
    // Normalise Windows separators before every path check.
    const p = f.replace(/\\/g, "/");
    return p.includes("src/app/api/") && p.endsWith("route.ts") && !p.includes("/api/time/");
  });
  it.each(routes.map((f) => [path.relative(ROOT, f), f]))("%s", (_rel, f) => {
    expect(read(f)).toMatch(/requireTeacher\(|requireStudent\(|getCurrentProfile\(/);
  });
});
