import { z } from "zod";
import { t } from "@/lib/i18n/tr";

const trimmed = (max = 200) => z.string().trim().min(1).max(max);

export const signUpSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(8, t.auth.passwordTooShort).max(72),
  fullName: trimmed(100),
  role: z.enum(["teacher", "student"]),
});

export const signInSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1).max(72),
});

export const joinClassSchema = z.object({ code: z.string().trim().min(4).max(12) });

export const classCreateSchema = z.object({
  name: trimmed(100),
  grade: z.coerce.number().int().min(5).max(12),
  section: trimmed(10),
  term: trimmed(50),
});

export const materialLinkSchema = z.object({
  title: z.string().trim().max(200).default(""),
  url: z
    .string()
    .trim()
    .url()
    .refine((u) => /^https?:\/\//i.test(u), "http(s) olmalı"),
});

export const topicSchema = z.object({
  title: trimmed(200),
  difficulty: z.enum(["easy", "medium", "hard"]),
  keyConcepts: z.array(z.string().trim().min(1).max(100)).max(50).default([]),
  materialSummary: z.string().trim().max(4000).optional().default(""),
  materialLinks: z.array(materialLinkSchema).max(20).default([]),
});
export const topicPatchSchema = topicSchema.partial();

export const questionSchema = z.object({
  text: trimmed(2000),
  options: z.array(z.string().trim().min(1).max(500)).length(5),
  correctIndex: z.number().int().min(0).max(4),
  difficulty: z.enum(["easy", "medium", "hard"]),
});
export const questionPatchSchema = questionSchema.partial();

export const assessmentCreateSchema = z.object({
  type: z.enum(["placement", "post"]),
  title: trimmed(200),
  durationMinutes: z.number().int().min(1).max(240).default(40),
  questionIds: z.array(z.string().uuid()).min(1).max(100),
  publish: z.boolean().default(false),
});

export const attemptCreateSchema = z.object({ fullscreenSupported: z.boolean().optional() });
export const answerSchema = z.object({
  questionId: z.string().uuid(),
  selectedIndex: z.number().int().min(0).max(4).nullable(),
});
export const violationSchema = z.object({
  type: z.enum([
    "visibility_hidden",
    "window_blur",
    "fullscreen_exit",
    "copy",
    "paste",
    "context_menu",
  ]),
  questionPosition: z.number().int().min(1).max(200).nullable().optional(),
});
export const violationPatchSchema = z.object({
  durationMs: z
    .number()
    .int()
    .min(0)
    .max(24 * 3600 * 1000),
});

export const groupingPreviewSchema = z.object({
  groupSize: z.number().int().min(2).max(5).optional(),
  seed: z
    .number()
    .int()
    .min(0)
    .max(2 ** 31)
    .optional(),
});
export const groupingSaveSchema = z.object({
  groupSize: z.number().int().min(2).max(5),
  seed: z
    .number()
    .int()
    .min(0)
    .max(2 ** 31),
  publish: z.boolean().default(false),
});

/** ADR-022 — one recording per meeting. */
export const uploadUrlSchema = z.object({
  file: z.object({ filename: z.string().min(1).max(255), size: z.number().int().min(1) }),
});
export const registerRecordingSchema = z.object({
  originalFilename: z.string().min(1).max(255),
  storagePath: z.string().min(1).max(500),
});

/** ADR-020 — a group's meeting time (ISO string with offset) or null to clear it. */
export const groupMeetingSchema = z.object({
  meetingAt: z.iso.datetime({ offset: true }).nullable(),
});

/**
 * ADR-021/025 — a post-meeting test, copied to the chosen groups of the published grouping
 * (all of them when groupIds is omitted).
 */
export const postTestCreateSchema = z.object({
  title: trimmed(200),
  durationMinutes: z.number().int().min(1).max(240).default(20),
  questionIds: z.array(z.string().uuid()).min(1).max(100),
  groupIds: z.array(z.string().uuid()).min(1).max(50).optional(),
});

const rubricScore = z.number().int().min(0).max(10);
export const evaluationPatchSchema = z.object({
  scores: z
    .object({
      concept_accuracy: rubricScore,
      coverage: rubricScore,
      clarity: rubricScore,
      collaboration: rubricScore,
    })
    .optional(),
  misconceptions: z
    .array(
      z.object({
        quote: z.string().trim().min(1).max(1000),
        timestamp_sec: z.number().min(0).nullable(),
        explanation: z.string().trim().max(2000),
        correct_concept: z.string().trim().max(2000),
        severity: z.enum(["low", "medium", "high"]),
      }),
    )
    .max(30)
    .optional(),
  missingConcepts: z
    .array(
      z.object({ concept: z.string().trim().min(1).max(200), note: z.string().trim().max(1000) }),
    )
    .max(30)
    .optional(),
  strengths: z.array(z.string().trim().min(1).max(500)).max(10).optional(),
  summary: z.string().trim().max(3000).optional(),
});
