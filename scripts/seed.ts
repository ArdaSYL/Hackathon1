/**
 * `npm run seed` — creates the demo teacher, 12 students, class FEN7A2, the
 * "Kuvvet ve Enerji" topic, 40 questions and the published placement test (SPEC §15).
 * Idempotent: re-running reuses existing rows. Requires NEXT_PUBLIC_SUPABASE_URL and
 * SUPABASE_SERVICE_ROLE_KEY (see docs/SETUP.md step 6).
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import {
  DEMO_CLASS,
  DEMO_PASSWORD,
  DEMO_STUDENTS,
  DEMO_TEACHER,
  DEMO_TOPIC,
  PLACEMENT_DURATION,
  PLACEMENT_QUESTIONS,
  PLACEMENT_TITLE,
  POST_TEST_QUESTIONS,
} from "./seed-data";

export function loadEnv() {
  try {
    process.loadEnvFile(".env.local");
  } catch {
    // no .env.local — rely on the process environment
  }
}

export function adminClientFromEnv(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_URL ve SUPABASE_SERVICE_ROLE_KEY gerekli (.env.local). docs/SETUP.md adım 1 ve 6.",
    );
  }
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

function must<T>(res: { data: T | null; error: { message: string } | null }, what: string): T {
  if (res.error) throw new Error(`${what}: ${res.error.message}`);
  if (res.data === null) throw new Error(`${what}: no data`);
  return res.data;
}

async function findUserIdByEmail(db: SupabaseClient, email: string): Promise<string | null> {
  for (let page = 1; page < 50; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw new Error(`listUsers: ${error.message}`);
    const hit = data.users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
    if (hit) return hit.id;
    if (data.users.length < 200) return null;
  }
  return null;
}

async function ensureUser(
  db: SupabaseClient,
  email: string,
  fullName: string,
  role: "teacher" | "student",
): Promise<string> {
  let id = await findUserIdByEmail(db, email);
  if (!id) {
    const { data, error } = await db.auth.admin.createUser({
      email,
      password: DEMO_PASSWORD,
      email_confirm: true,
      user_metadata: { full_name: fullName, role },
    });
    if (error) throw new Error(`createUser ${email}: ${error.message}`);
    id = data.user.id;
  }
  // The 0004 trigger normally creates the profile; upsert keeps the seed self-sufficient.
  must(
    await db.from("profiles").upsert({ id, role, full_name: fullName }).select("id").single(),
    `profile ${email}`,
  );
  return id;
}

export async function seed(db: SupabaseClient) {
  const teacherId = await ensureUser(db, DEMO_TEACHER.email, DEMO_TEACHER.fullName, "teacher");
  const studentIds: string[] = [];
  for (const s of DEMO_STUDENTS)
    studentIds.push(await ensureUser(db, s.email, s.fullName, "student"));
  console.log(`✓ users: 1 teacher, ${studentIds.length} students`);

  const cls = must(
    await db
      .from("classes")
      .upsert(
        {
          teacher_id: teacherId,
          name: DEMO_CLASS.name,
          grade: DEMO_CLASS.grade,
          section: DEMO_CLASS.section,
          term: DEMO_CLASS.term,
          join_code: DEMO_CLASS.joinCode,
        },
        { onConflict: "join_code" },
      )
      .select("id")
      .single(),
    "class",
  ) as { id: string };
  must(
    await db
      .from("class_members")
      .upsert(
        studentIds.map((student_id) => ({ class_id: cls.id, student_id })),
        {
          onConflict: "class_id,student_id",
        },
      )
      .select("student_id"),
    "class members",
  );
  console.log(`✓ class ${DEMO_CLASS.joinCode}`);

  const existingTopic = must(
    await db.from("topics").select("id").eq("class_id", cls.id).eq("title", DEMO_TOPIC.title),
    "topic lookup",
  ) as Array<{ id: string }>;
  const topicId =
    existingTopic[0]?.id ??
    (
      must(
        await db
          .from("topics")
          .insert({
            class_id: cls.id,
            title: DEMO_TOPIC.title,
            difficulty: DEMO_TOPIC.difficulty,
            key_concepts: DEMO_TOPIC.keyConcepts,
            material_summary: DEMO_TOPIC.materialSummary,
            material_links: DEMO_TOPIC.materialLinks,
          })
          .select("id")
          .single(),
        "topic",
      ) as { id: string }
    ).id;

  const existingQuestions = must(
    await db.from("questions").select("id, text").eq("topic_id", topicId),
    "questions lookup",
  ) as Array<{ id: string; text: string }>;
  const byText = new Map(existingQuestions.map((q) => [q.text, q.id]));
  const missing = [...PLACEMENT_QUESTIONS, ...POST_TEST_QUESTIONS].filter(
    (q) => !byText.has(q.text),
  );
  if (missing.length) {
    const inserted = must(
      await db
        .from("questions")
        .insert(
          missing.map((q) => ({
            topic_id: topicId,
            text: q.text,
            options: q.options,
            correct_index: q.correctIndex,
            difficulty: q.difficulty,
          })),
        )
        .select("id, text"),
      "questions",
    ) as Array<{ id: string; text: string }>;
    for (const q of inserted) byText.set(q.text, q.id);
  }
  console.log(`✓ topic "${DEMO_TOPIC.title}" with ${byText.size} questions`);

  const existingAssessment = must(
    await db.from("assessments").select("id").eq("topic_id", topicId).eq("type", "placement"),
    "assessment lookup",
  ) as Array<{ id: string }>;
  if (!existingAssessment.length) {
    const a = must(
      await db
        .from("assessments")
        .insert({
          class_id: cls.id,
          topic_id: topicId,
          type: "placement",
          title: PLACEMENT_TITLE,
          duration_minutes: PLACEMENT_DURATION,
          status: "published",
        })
        .select("id")
        .single(),
      "assessment",
    ) as { id: string };
    must(
      await db
        .from("assessment_questions")
        .insert(
          PLACEMENT_QUESTIONS.map((q, i) => ({
            assessment_id: a.id,
            question_id: byText.get(q.text),
            position: i + 1,
          })),
        )
        .select("question_id"),
      "assessment questions",
    );
  }
  console.log(`✓ placement test "${PLACEMENT_TITLE}" (published)`);
  return { teacherId, studentIds, classId: cls.id, topicId };
}

const isMain = process.argv[1]?.replace(/\\/g, "/").endsWith("scripts/seed.ts");
if (isMain) {
  loadEnv();
  Promise.resolve()
    .then(() => seed(adminClientFromEnv()))
    .then(() => console.log(`\nDemo hesapları hazır. Şifre: ${DEMO_PASSWORD}`))
    .catch((e: unknown) => {
      console.error(e instanceof Error ? e.message : e);
      process.exit(1);
    });
}
