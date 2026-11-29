import "server-only";
import { ApiError } from "@/lib/api/errors";
import { toStudentGroupDTO } from "@/lib/dto/student";
import { buildGroups, type GroupingStudent } from "@/lib/domain/grouping";
import { suggestGroupSize } from "@/lib/domain/groupSize";
import { randomSeed } from "@/lib/domain/random";
import { summarizeScores } from "@/lib/domain/stats";
import { DID_NOT_TAKE_TIER } from "@/lib/domain/tiers";
import { t } from "@/lib/i18n/tr";
import { createAdminClient } from "@/lib/supabase/admin";
import type {
  AssessmentRow,
  GroupingRunRow,
  GroupMemberRow,
  GroupRow,
  ProfileRow,
  TopicRow,
} from "@/types/db";
import { check, row, rows } from "../db";
import { getOwnedGroupingRun, getOwnedTopic } from "../ownership";
import { getClassMembers } from "./classes";
import { getAssessmentQuestions } from "./assessments";
import { computeAndStoreTiers } from "./exam";

const db = () => createAdminClient();

export interface GroupingCandidate extends GroupingStudent {
  fullName: string;
  didNotTake: boolean;
}

/** Tier inputs for a topic: latest closed placement test + did-not-take students as mid (ADR-008). */
async function getCandidates(topic: TopicRow) {
  const placements = rows<AssessmentRow>(
    await db()
      .from("assessments")
      .select("*")
      .eq("topic_id", topic.id)
      .eq("type", "placement")
      .in("status", ["closed", "live"])
      .order("created_at", { ascending: false }),
  );
  const source = placements.find((p) => p.status === "closed") ?? placements[0];
  if (!source) throw new ApiError("conflict", t.grouping.noResults);
  // Always re-rank from the stored correct-answer counts (ADR-019), so tiers saved under the old
  // weighted scoring are refreshed too. Idempotent: replaces this test's student_tiers rows.
  const [tiers, members, questions] = await Promise.all([
    computeAndStoreTiers(source),
    getClassMembers(topic.class_id),
    getAssessmentQuestions(source.id),
  ]);
  const tierBy = new Map(tiers.map((r) => [r.studentId, r]));
  const median = summarizeScores(tiers.map((r) => r.score)).median;
  const candidates: GroupingCandidate[] = members.map((m) => {
    const tr = tierBy.get(m.id);
    return tr
      ? {
          studentId: m.id,
          fullName: m.fullName,
          score: tr.score,
          tier: tr.tier,
          didNotTake: false,
        }
      : {
          studentId: m.id,
          fullName: m.fullName,
          score: median,
          tier: DID_NOT_TAKE_TIER,
          didNotTake: true,
        };
  });
  return { source, candidates, maxScore: questions.length };
}

export async function previewGrouping(
  teacherId: string,
  topicId: string,
  opts: { groupSize?: number; seed?: number },
) {
  const { topic } = await getOwnedTopic(db(), teacherId, topicId);
  const { source, candidates, maxScore } = await getCandidates(topic);
  const suggestion = suggestGroupSize(candidates.length, topic.difficulty);
  const groupSize = opts.groupSize ?? suggestion.size;
  const seed = opts.seed ?? randomSeed();
  const result = buildGroups(candidates, groupSize, seed);
  return {
    topic: { id: topic.id, title: topic.title, difficulty: topic.difficulty },
    sourceAssessmentId: source.id,
    maxScore,
    suggestion,
    groupSize,
    seed,
    ...result,
  };
}

/** Saves a draft; the server recomputes from (groupSize, seed) — client groups are never trusted. */
export async function saveGroupingDraft(
  teacherId: string,
  topicId: string,
  groupSize: number,
  seed: number,
) {
  const p = await previewGrouping(teacherId, topicId, { groupSize, seed });
  const run = row<GroupingRunRow>(
    await db()
      .from("grouping_runs")
      .insert({
        topic_id: topicId,
        source_assessment_id: p.sourceAssessmentId,
        group_size: p.groupSize,
        seed: p.seed,
        balance_delta: p.balanceDelta,
        warnings: p.warnings,
        status: "draft",
      })
      .select("*")
      .single(),
  );
  for (const g of p.groups) {
    const group = row<GroupRow>(
      await db()
        .from("groups")
        .insert({ grouping_run_id: run.id, name: g.name, avg_score: g.avgScore })
        .select("*")
        .single(),
    );
    check(
      await db()
        .from("group_members")
        .insert(g.members.map((m) => ({ group_id: group.id, student_id: m.studentId }))),
    );
  }
  return run;
}

export async function publishGrouping(teacherId: string, runId: string) {
  const { run } = await getOwnedGroupingRun(db(), teacherId, runId);
  await withdrawUnopenedPostTests(run.topic_id, runId);
  check(
    await db()
      .from("grouping_runs")
      .update({ status: "archived" })
      .eq("topic_id", run.topic_id)
      .eq("status", "published"),
  );
  return row<GroupingRunRow>(
    await db()
      .from("grouping_runs")
      .update({ status: "published" })
      .eq("id", runId)
      .select("*")
      .single(),
  );
}

/**
 * ADR-024 — when a new grouping replaces the published one, post-meeting test copies made for
 * the old groups that have not opened yet are deleted (nobody can have attempted them).
 * Opened or closed copies stay for their results.
 */
async function withdrawUnopenedPostTests(topicId: string, keepRunId: string) {
  const oldRuns = rows<GroupingRunRow>(
    await db()
      .from("grouping_runs")
      .select("id")
      .eq("topic_id", topicId)
      .eq("status", "published")
      .neq("id", keepRunId),
  );
  if (!oldRuns.length) return;
  const oldGroups = rows<GroupRow>(
    await db()
      .from("groups")
      .select("id")
      .in(
        "grouping_run_id",
        oldRuns.map((r) => r.id),
      ),
  );
  if (!oldGroups.length) return;
  check(
    await db()
      .from("assessments")
      .delete()
      .eq("type", "post")
      .in("status", ["draft", "published"])
      .in(
        "group_id",
        oldGroups.map((g) => g.id),
      ),
  );
}

export interface GroupWithMembers {
  id: string;
  name: string;
  avgScore: number;
  meetingAt: string | null;
  members: Array<{ id: string; fullName: string }>;
}

async function loadGroups(runId: string): Promise<GroupWithMembers[]> {
  const groups = rows<GroupRow>(
    await db().from("groups").select("*").eq("grouping_run_id", runId).order("name"),
  );
  if (!groups.length) return [];
  const members = rows<GroupMemberRow>(
    await db()
      .from("group_members")
      .select("*")
      .in(
        "group_id",
        groups.map((g) => g.id),
      ),
  );
  const profiles = members.length
    ? rows<ProfileRow>(
        await db()
          .from("profiles")
          .select("id, full_name")
          .in(
            "id",
            members.map((m) => m.student_id),
          ),
      )
    : [];
  const nameBy = new Map(profiles.map((p) => [p.id, p.full_name]));
  return groups
    .map((g) => ({
      id: g.id,
      name: g.name,
      avgScore: Number(g.avg_score),
      meetingAt: g.meeting_at,
      members: members
        .filter((m) => m.group_id === g.id)
        .map((m) => ({ id: m.student_id, fullName: nameBy.get(m.student_id) ?? "?" }))
        .sort((a, b) => a.fullName.localeCompare(b.fullName, "tr")),
    }))
    .sort((a, b) => a.name.localeCompare(b.name, "tr", { numeric: true }));
}

export async function getPublishedGroups(teacherId: string, topicId: string) {
  await getOwnedTopic(db(), teacherId, topicId);
  const run = rows<GroupingRunRow>(
    await db()
      .from("grouping_runs")
      .select("*")
      .eq("topic_id", topicId)
      .eq("status", "published")
      .limit(1),
  )[0];
  if (!run) return null;
  return { run, groups: await loadGroups(run.id) };
}

/** ADR-026 — replaced groupings of a topic, newest first, for the teacher's archive page. */
export async function listArchivedGroupings(teacherId: string, topicId: string) {
  await getOwnedTopic(db(), teacherId, topicId);
  const runs = rows<GroupingRunRow>(
    await db()
      .from("grouping_runs")
      .select("*")
      .eq("topic_id", topicId)
      .eq("status", "archived")
      .order("created_at", { ascending: false }),
  );
  return Promise.all(runs.map(async (run) => ({ run, groups: await loadGroups(run.id) })));
}

/** Student "Grubum" (MTC-10): names only — no scores, tiers or averages. */
export async function listMyGroups(studentId: string, classIds: string[]) {
  if (!classIds.length) return [];
  const memberships = rows<GroupMemberRow>(
    await db().from("group_members").select("*").eq("student_id", studentId),
  );
  if (!memberships.length) return [];
  const groups = rows<GroupRow>(
    await db()
      .from("groups")
      .select("*")
      .in(
        "id",
        memberships.map((m) => m.group_id),
      ),
  );
  const runs = rows<GroupingRunRow>(
    await db()
      .from("grouping_runs")
      .select("*")
      .in("id", [...new Set(groups.map((g) => g.grouping_run_id))])
      .eq("status", "published"),
  );
  if (!runs.length) return [];
  const topics = rows<TopicRow>(
    await db()
      .from("topics")
      .select("*")
      .in(
        "id",
        runs.map((r) => r.topic_id),
      )
      .in("class_id", classIds),
  );
  const out = [];
  for (const run of runs) {
    const topic = topics.find((tp) => tp.id === run.topic_id);
    const group = groups.find((g) => g.grouping_run_id === run.id);
    if (!topic || !group) continue;
    const full = (await loadGroups(run.id)).find((g) => g.id === group.id);
    out.push({
      groupId: group.id,
      classId: topic.class_id,
      topicId: topic.id,
      ...toStudentGroupDTO({
        groupName: group.name,
        topicTitle: topic.title,
        meetingAt: group.meeting_at,
        members: full?.members ?? [],
        selfId: studentId,
        materialLinks: topic.material_links,
      }),
    });
  }
  return out;
}

export async function getMyGroupForTopic(studentId: string, topicId: string) {
  const topic = row<TopicRow>(
    await db().from("topics").select("*").eq("id", topicId).maybeSingle(),
  );
  const mine = await listMyGroups(studentId, [topic.class_id]);
  const g = mine.find((x) => x.topicId === topicId);
  if (!g) throw new ApiError("not_found", t.myGroup.none);
  const { groupName, topicTitle, meetingAt, teammates, materialLinks } = g;
  return { groupName, topicTitle, meetingAt, teammates, materialLinks };
}
