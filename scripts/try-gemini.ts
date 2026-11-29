/**
 * `npx tsx scripts/try-gemini.ts [model]` — sends one small evaluation request to Gemini with the
 * app's real prompt and schema and prints the HTTP status and the reply (never the key).
 */
import { readFileSync } from "node:fs";
import {
  buildContextBlock,
  buildUserMessage,
  EVALUATION_RULES,
} from "../src/lib/prompts/evaluation";
import { submitEvaluationInputSchema } from "../src/lib/schemas/evaluation";

const env = Object.fromEntries(
  readFileSync(".env.local", "utf8")
    .split(/\r?\n/)
    .filter((l) => /^[A-Z_]+=/.test(l))
    .map((l) => {
      const [k, ...v] = l.split("=");
      return [
        k,
        v
          .join("=")
          .replace(/\s+#.*$/, "")
          .trim(),
      ];
    }),
);
const model = process.argv[2] || env.GEMINI_MODEL || "gemini-4-hydrogen";
const input = {
  topicTitle: "Kuvvet ve Enerji",
  gradeLevel: 7,
  keyConcepts: ["kuvvet", "kütle", "ağırlık"],
  memberCount: 3,
  durationSec: 60,
  transcript:
    "[00:00] Kuvvet bir cismi iten ya da çeken etkidir, birimi newtondur.\n[00:10] Bence kütle ile ağırlık aynı şeydir.\n[00:20] Hayır, ağırlık yer çekimi kuvvetidir ve Ay'da azalır.",
};

async function main() {
  const res = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
    method: "POST",
    headers: {
      "x-goog-api-key": env.GEMINI_API_KEY ?? "",
      "Content-Type": "application/json",
      "Api-Revision": "2026-05-20",
    },
    body: JSON.stringify({
      model,
      system_instruction: `${EVALUATION_RULES}\n\n${buildContextBlock(input)}`,
      input: buildUserMessage(input),
      store: false,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: submitEvaluationInputSchema,
      },
    }),
  });
  console.log("model:", model, "| HTTP", res.status);
  console.log((await res.text()).slice(0, 2500));
}
main().catch((e: unknown) => console.error(e));
