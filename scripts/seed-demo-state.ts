/**
 * `npm run seed:demo-state` — demo shortcut (SPEC §15): runs `seed`, then RESETS the demo
 * topic's attempts / groupings / sessions and fills in:
 *   placement test closed with realistic answers → tiers → published grouping (groups of 4)
 *   with meeting times → one post-meeting test copy per group (Grup 1's is open now)
 *   → "Grup 1" meeting with one mock recording, transcript and a mock group evaluation
 *   (status "evaluated", NOT approved — approve it live in the demo).
 * Uses the same pure domain code and mock providers as the app (H-07).
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { buildGroups } from "../src/lib/domain/grouping";
import { assembleGroupEvaluation, prepareMeeting } from "../src/lib/domain/groupEvaluation";
import { sortStudentsForMasking } from "../src/lib/domain/masking";
import { postTestStartAt } from "../src/lib/domain/meetings";
import { createRng } from "../src/lib/domain/random";
import { scoreAttempt } from "../src/lib/domain/scoring";
import { assignTiers } from "../src/lib/domain/tiers";
import { cleanMeetingSegments } from "../src/lib/domain/transcript";
import { PROMPT_VERSION } from "../src/lib/prompts/evaluation";
import { MockEvaluationProvider } from "../src/lib/providers/llm/mock";
import { MockSttProvider } from "../src/lib/providers/stt/mock";
import { adminClientFromEnv, loadEnv, seed } from "./seed";
import { DEMO_STUDENTS, POST_TEST_QUESTIONS } from "./seed-data";

type Q = { id: string; difficulty: "easy" | "medium" | "hard"; correct_index: number };

async function q<T>(
  p: PromiseLike<{ data: unknown; error: { message: string } | null }>,
  what: string,
): Promise<T> {
  const { data, error } = await p;
  if (error) throw new Error(`${what}: ${error.message}`);
  return data as T;
}

async function main(db: SupabaseClient) {
  const { topicId, classId, studentIds } = await seed(db);
  const assessment = (
    await q<Array<{ id: string; duration_minutes: number }>>(
      db
        .from("assessments")
        .select("id, duration_minutes")
        .eq("topic_id", topicId)
        .eq("type", "placement"),
      "assessment",
    )
  )[0];

  // reset ---------------------------------------------------------------------
  await q(db.from("sessions").delete().eq("topic_id", topicId).select("id"), "reset sessions");
  await q(
    db.from("grouping_runs").delete().eq("topic_id", topicId).select("id"),
    "reset groupings",
  );
  await q(
    db.from("attempts").delete().eq("assessment_id", assessment.id).select("id"),
    "reset attempts",
  );
  await q(db.from("score_entries").delete().eq("class_id", classId).select("id"), "reset scores");

  // placement test: closed, 12 realistic attempts ------------------------------
  const links = await q<Array<{ question_id: string; position: number }>>(
    db
      .from("assessment_questions")
      .select("question_id, position")
      .eq("assessment_id", assessment.id)
      .order("position"),
    "assessment questions",
  );
  const qs = await q<Q[]>(
    db
      .from("questions")
      .select("id, difficulty, correct_index")
      .in(
        "id",
        links.map((l) => l.question_id),
      ),
    "questions",
  );
  const started = new Date(Date.now() - 2 * 3600_000);
  const ends = new Date(started.getTime() + assessment.duration_minutes * 60_000);
  await q(
    db
      .from("assessments")
      .update({ status: "closed", started_at: started.toISOString(), ends_at: ends.toISOString() })
      .eq("id", assessment.id)
      .select("id"),
    "close test",
  );

  const rng = createRng(2026);
  const penalty = { easy: 0, medium: 0.18, hard: 0.35 };
  const results = [];
  for (const [i, studentId] of studentIds.entries()) {
    const ability = 0.3 + (0.65 * ((i * 7) % 12)) / 11; // spread abilities deterministically
    const answers = qs.map((qq) => {
      const r = rng();
      if (r < 0.04) return { questionId: qq.id, selectedIndex: null };
      const correct = rng() < Math.max(0.05, ability - penalty[qq.difficulty]);
      return {
        questionId: qq.id,
        selectedIndex: correct
          ? qq.correct_index
          : (qq.correct_index + 1 + Math.floor(rng() * 4)) % 5,
      };
    });
    const s = scoreAttempt(
      qs.map((qq) => ({ id: qq.id, difficulty: qq.difficulty, correctIndex: qq.correct_index })),
      answers,
    );
    const submittedAt = new Date(started.getTime() + (20 + i) * 60_000).toISOString();
    const attempt = await q<{ id: string }>(
      db
        .from("attempts")
        .insert({
          assessment_id: assessment.id,
          student_id: studentId,
          status: "submitted",
          started_at: started.toISOString(),
          submitted_at: submittedAt,
          answered_count: answers.filter((a) => a.selectedIndex !== null).length,
          violation_count: i === 2 ? 2 : 0,
          fullscreen_supported: true,
          raw_score: s.rawScore,
          weighted_score: s.rawScore, // legacy column = plain score (ADR-019)
          score_percent: s.scorePercent,
          breakdown: s.breakdown,
        })
        .select("id")
        .single(),
      "attempt",
    );
    await q(
      db
        .from("answers")
        .insert(
          answers.map((a) => ({
            attempt_id: attempt.id,
            question_id: a.questionId,
            selected_index: a.selectedIndex,
          })),
        )
        .select("attempt_id"),
      "answers",
    );
    if (i === 2)
      await q(
        db
          .from("violations")
          .insert([
            {
              attempt_id: attempt.id,
              type: "visibility_hidden",
              duration_ms: 4200,
              question_position: 7,
            },
            {
              attempt_id: attempt.id,
              type: "window_blur",
              duration_ms: 1800,
              question_position: 15,
            },
          ])
          .select("id"),
        "violations",
      );
    results.push({ studentId, score: s.rawScore, submittedAt });
  }
  const tiers = assignTiers(results);
  await q(
    db.from("student_tiers").delete().eq("assessment_id", assessment.id).select("id"),
    "reset tiers",
  );
  await q(
    db
      .from("student_tiers")
      .insert(
        tiers.map((r) => ({
          topic_id: topicId,
          assessment_id: assessment.id,
          student_id: r.studentId,
          tier: r.tier,
          weighted_score: r.score, // legacy column = plain score (ADR-019)
          rank: r.rank,
        })),
      )
      .select("id"),
    "tiers",
  );
  console.log("✓ placement test closed with 12 attempts and tiers");

  // grouping (groups of 4 to match the 4 mock fixtures) -----------------------
  const grouping = buildGroups(
    tiers.map((r) => ({ studentId: r.studentId, score: r.score, tier: r.tier })),
    4,
    7,
  );
  const run = await q<{ id: string }>(
    db
      .from("grouping_runs")
      .insert({
        topic_id: topicId,
        source_assessment_id: assessment.id,
        group_size: 4,
        seed: 7,
        balance_delta: grouping.balanceDelta,
        warnings: grouping.warnings,
        status: "published",
      })
      .select("id")
      .single(),
    "grouping run",
  );
  // Grup 1 met 50 minutes ago (its post-meeting test is open now); the others meet tomorrow.
  const tomorrow = new Date(Date.now() + 24 * 3600_000);
  tomorrow.setUTCHours(12, 0, 0, 0); // 15:00 Turkey time
  const meetingTimes = grouping.groups.map((_, i) =>
    i === 0
      ? new Date(Date.now() - 50 * 60_000).toISOString()
      : new Date(tomorrow.getTime() + (i - 1) * 3600_000).toISOString(),
  );
  const groupIds: string[] = [];
  for (const [gi, g] of grouping.groups.entries()) {
    const row = await q<{ id: string }>(
      db
        .from("groups")
        .insert({
          grouping_run_id: run.id,
          name: g.name,
          avg_score: g.avgScore,
          meeting_at: meetingTimes[gi],
        })
        .select("id")
        .single(),
      "group",
    );
    await q(
      db
        .from("group_members")
        .insert(g.members.map((m) => ({ group_id: row.id, student_id: m.studentId })))
        .select("group_id"),
      "members",
    );
    groupIds.push(row.id);
  }
  console.log(`✓ published grouping: ${grouping.groups.length} groups, Δ=${grouping.balanceDelta}`);

  // post-meeting test: one copy per group, opening 40 min after its meeting (ADR-021) --------
  const postQuestions = await q<Array<{ id: string; text: string }>>(
    db
      .from("questions")
      .select("id, text")
      .eq("topic_id", topicId)
      .in(
        "text",
        POST_TEST_QUESTIONS.map((x) => x.text),
      ),
    "post-test questions",
  );
  const postIds = POST_TEST_QUESTIONS.map(
    (x) => postQuestions.find((p) => p.text === x.text)?.id,
  ).filter((id): id is string => !!id);
  for (const [gi, g] of grouping.groups.entries()) {
    const a = await q<{ id: string }>(
      db
        .from("assessments")
        .insert({
          class_id: classId,
          topic_id: topicId,
          group_id: groupIds[gi],
          type: "post",
          title: `Kuvvet ve Enerji — Toplantı Sonrası Testi — ${g.name}`,
          duration_minutes: 20,
          status: "published",
          scheduled_start_at: postTestStartAt(meetingTimes[gi]),
        })
        .select("id")
        .single(),
      "post test",
    );
    await q(
      db
        .from("assessment_questions")
        .insert(postIds.map((id, i) => ({ assessment_id: a.id, question_id: id, position: i + 1 })))
        .select("assessment_id"),
      "post test questions",
    );
  }
  console.log(
    `✓ post-meeting test copies: ${grouping.groups.length} (${postIds.length} questions)`,
  );

  // session for Grup 1 with mock recordings + evaluation -----------------------
  const g1 = grouping.groups[0];
  const profiles = await q<Array<{ id: string; full_name: string }>>(
    db
      .from("profiles")
      .select("id, full_name")
      .in(
        "id",
        g1.members.map((m) => m.studentId),
      ),
    "profiles",
  );
  const members = sortStudentsForMasking(
    profiles.map((p) => ({ id: p.id, fullName: p.full_name })),
  );
  const session = await q<{ id: string }>(
    db
      .from("sessions")
      .insert({
        group_id: groupIds[0],
        topic_id: topicId,
        title: `${g1.name} oturumu`,
        status: "transcribed",
      })
      .select("id")
      .single(),
    "session",
  );
  // ADR-022 — one recording for the whole meeting.
  const rec = await q<{ id: string }>(
    db
      .from("recordings")
      .insert({
        session_id: session.id,
        original_filename: "audio_only.m4a",
        storage_path: `mock://${session.id}/meeting`,
        status: "transcribed",
      })
      .select("id")
      .single(),
    "recording",
  );
  const stt = await new MockSttProvider().transcribe();
  const segments = cleanMeetingSegments(stt.segments);
  await q(
    db
      .from("transcript_segments")
      .insert(
        segments.map((x) => ({
          session_id: session.id,
          recording_id: rec.id,
          student_id: null,
          start_sec: x.start,
          end_sec: x.end,
          text: x.text,
        })),
      )
      .select("id"),
    "segments",
  );
  const prepared = prepareMeeting(members, segments);
  const result = await new MockEvaluationProvider().evaluate({
    topicTitle: "Kuvvet ve Enerji",
    gradeLevel: 7,
    keyConcepts: [],
    memberCount: members.length,
    durationSec: stt.durationSec,
    transcript: prepared.transcript,
  });
  const r = assembleGroupEvaluation(result.output, prepared.maskMap, segments);
  await q(
    db
      .from("group_evaluations")
      .insert({
        session_id: session.id,
        status: "suggested",
        scores: r.scores,
        score_rationale: r.scoreRationale,
        total_score: r.totalScore,
        misconceptions: r.misconceptions,
        missing_concepts: r.missingConcepts,
        strengths: r.strengths,
        summary: r.summary,
        discussion_note: r.discussionNote,
        model: "mock",
        prompt_version: PROMPT_VERSION,
        raw_output: result.raw,
      })
      .select("id"),
    "group evaluation",
  );
  await q(
    db.from("sessions").update({ status: "evaluated" }).eq("id", session.id).select("id"),
    "session status",
  );
  console.log(
    `✓ ${g1.name}: mock meeting evaluated (group score ${r.totalScore}) — open /teacher/sessions/${session.id}/evaluation`,
  );
  console.log(`  Öğrenciler: ${DEMO_STUDENTS.length} hesap, şifre Demo1234!`);
}

loadEnv();
Promise.resolve()
  .then(() => main(adminClientFromEnv()))
  .catch((e: unknown) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  });
