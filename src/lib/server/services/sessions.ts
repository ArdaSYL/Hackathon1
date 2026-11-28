import "server-only";
import { ApiError } from "@/lib/api/errors";
import { MOCK_STORAGE_PREFIX, storageKeyFor, validateAudioFile } from "@/lib/domain/audioFiles";
import { findMatchConflicts, matchRecordingToStudent } from "@/lib/domain/filenameMatch";
import { sortStudentsForMasking } from "@/lib/domain/masking";
import { computeSpeakingStats, mergeSegments } from "@/lib/domain/transcript";
import { getServerEnv } from "@/lib/config/env";
import { t } from "@/lib/i18n/tr";
import { getSttProvider, SttError } from "@/lib/providers/stt";
import { createAdminClient } from "@/lib/supabase/admin";
import type {
  EvaluationRow,
  GroupMemberRow,
  GroupRow,
  ProfileRow,
  RecordingRow,
  SessionRow,
  SpeakingStatRow,
  TranscriptSegmentRow,
} from "@/types/db";
import { check, row, rows } from "../db";
import { getOwnedGroup, getOwnedRecording, getOwnedSession, getOwnedTopic } from "../ownership";

const db = () => createAdminClient();
export const RECORDINGS_BUCKET = "recordings";

export async function getGroupMembers(groupId: string) {
  const members = rows<GroupMemberRow>(
    await db().from("group_members").select("*").eq("group_id", groupId),
  );
  if (!members.length) return [];
  const profiles = rows<ProfileRow>(
    await db()
      .from("profiles")
      .select("id, full_name")
      .in(
        "id",
        members.map((m) => m.student_id),
      ),
  );
  return sortStudentsForMasking(profiles.map((p) => ({ id: p.id, fullName: p.full_name })));
}

export async function listTopicSessions(teacherId: string, topicId: string) {
  await getOwnedTopic(db(), teacherId, topicId);
  const sessions = rows<SessionRow>(
    await db()
      .from("sessions")
      .select("*")
      .eq("topic_id", topicId)
      .order("created_at", { ascending: false }),
  );
  if (!sessions.length) return [];
  const groups = rows<GroupRow>(
    await db()
      .from("groups")
      .select("id, name")
      .in("id", [...new Set(sessions.map((s) => s.group_id))]),
  );
  return sessions.map((s) => ({
    ...s,
    groupName: groups.find((g) => g.id === s.group_id)?.name ?? "",
  }));
}

export async function createSession(teacherId: string, groupId: string) {
  const { group, topic } = await getOwnedGroup(db(), teacherId, groupId);
  return row<SessionRow>(
    await db()
      .from("sessions")
      .insert({
        group_id: groupId,
        topic_id: topic.id,
        title: t.sessions.sessionTitle(group.name),
        status: "draft",
      })
      .select("*")
      .single(),
  );
}

export async function getSessionDetail(teacherId: string, sessionId: string) {
  const { session, group, topic, cls } = await getOwnedSession(db(), teacherId, sessionId);
  const [members, recordings, segments, stats, evaluations] = await Promise.all([
    getGroupMembers(group.id),
    rows<RecordingRow>(
      await db().from("recordings").select("*").eq("session_id", sessionId).order("created_at"),
    ),
    rows<TranscriptSegmentRow>(
      await db()
        .from("transcript_segments")
        .select("*")
        .eq("session_id", sessionId)
        .order("start_sec"),
    ),
    rows<SpeakingStatRow>(
      await db().from("speaking_stats").select("*").eq("session_id", sessionId),
    ),
    rows<EvaluationRow>(await db().from("evaluations").select("*").eq("session_id", sessionId)),
  ]);
  const conflicts = findMatchConflicts(
    recordings.map((r) => ({ key: r.id, studentId: r.student_id, ignored: r.ignored })),
  );
  return {
    session,
    group: { id: group.id, name: group.name },
    topic: {
      id: topic.id,
      title: topic.title,
      keyConcepts: topic.key_concepts,
      materialSummary: topic.material_summary,
    },
    cls: { id: cls.id, grade: cls.grade, name: cls.name, section: cls.section },
    members,
    recordings: recordings.map((r) => ({
      ...r,
      offset_seconds: Number(r.offset_seconds),
      conflict: conflicts.has(r.id),
    })),
    segments: segments.map((s) => ({
      ...s,
      start_sec: Number(s.start_sec),
      end_sec: Number(s.end_sec),
    })),
    stats: stats.map((s) => ({
      ...s,
      speaking_seconds: Number(s.speaking_seconds),
      share_percent: Number(s.share_percent),
    })),
    evaluations,
  };
}

/** Signed upload URLs: the browser uploads straight to Storage (SPEC §3.2). */
export async function createUploadUrls(
  teacherId: string,
  sessionId: string,
  files: Array<{ filename: string; size: number }>,
) {
  const { cls } = await getOwnedSession(db(), teacherId, sessionId);
  const maxMb = getServerEnv().MAX_AUDIO_MB;
  const out = [];
  for (const f of files) {
    const problem = validateAudioFile({ name: f.filename, size: f.size }, maxMb);
    if (problem === "too_large")
      throw new ApiError("invalid_input", t.sessions.fileTooLarge(maxMb));
    if (problem)
      throw new ApiError("invalid_input", `${t.sessions.unsupportedType} (${f.filename})`);
    const path = storageKeyFor(cls.id, sessionId, f.filename, crypto.randomUUID().slice(0, 8));
    const { data, error } = await db().storage.from(RECORDINGS_BUCKET).createSignedUploadUrl(path);
    if (error || !data) throw new ApiError("provider_error", t.sessions.uploadFailed);
    out.push({ filename: f.filename, path: data.path, token: data.token });
  }
  return out;
}

/** H-01/H-02 — register uploaded files and auto-match them to group members. */
export async function registerRecordings(
  teacherId: string,
  sessionId: string,
  files: Array<{ originalFilename: string; storagePath: string }>,
) {
  const { cls, group } = await getOwnedSession(db(), teacherId, sessionId);
  const prefix = `${cls.id}/${sessionId}/`;
  if (
    files.some(
      (f) => !f.storagePath.startsWith(prefix) && !f.storagePath.startsWith(MOCK_STORAGE_PREFIX),
    )
  ) {
    throw new ApiError("invalid_input");
  }
  const members = await getGroupMembers(group.id);
  const inserted = rows<RecordingRow>(
    await db()
      .from("recordings")
      .insert(
        files.map((f) => {
          const m = matchRecordingToStudent(f.originalFilename, members);
          return {
            session_id: sessionId,
            original_filename: f.originalFilename,
            storage_path: f.storagePath,
            student_id: m.studentId,
            match_confidence: m.confidence,
          };
        }),
      )
      .select("*"),
  );
  check(
    await db().from("sessions").update({ status: "uploaded", error: null }).eq("id", sessionId),
  );
  return inserted;
}

/** Mock-mode shortcut: one fake Zoom file per group member, no upload needed (H-07). */
export async function registerDemoRecordings(teacherId: string, sessionId: string) {
  const { group } = await getOwnedSession(db(), teacherId, sessionId);
  if (!getServerEnv().MOCK_STT) throw new ApiError("conflict", t.common.forbidden);
  const members = await getGroupMembers(group.id);
  const files = members.map((m, i) => {
    const camel = m.fullName
      .split(/\s+/)
      .map((p) => p.charAt(0).toLocaleUpperCase("tr") + p.slice(1))
      .join("");
    return {
      originalFilename: `audio${camel}${1000 + i}${Date.now() % 100000}.m4a`,
      storagePath: `${MOCK_STORAGE_PREFIX}${sessionId}/${i}`,
    };
  });
  return registerRecordings(teacherId, sessionId, files);
}

export async function updateRecording(
  teacherId: string,
  recordingId: string,
  patch: { studentId?: string | null; offsetSeconds?: number; ignored?: boolean },
) {
  const { recording, group } = await getOwnedRecording(db(), teacherId, recordingId);
  if (patch.studentId) {
    const members = await getGroupMembers(group.id);
    if (!members.some((m) => m.id === patch.studentId)) throw new ApiError("invalid_input");
  }
  const update: Record<string, unknown> = {};
  if (patch.studentId !== undefined) update.student_id = patch.studentId;
  if (patch.offsetSeconds !== undefined) update.offset_seconds = patch.offsetSeconds;
  if (patch.ignored !== undefined) update.ignored = patch.ignored;
  return row<RecordingRow>(
    await db().from("recordings").update(update).eq("id", recording.id).select("*").single(),
  );
}

async function downloadAudio(path: string): Promise<ArrayBuffer> {
  const { data, error } = await db().storage.from(RECORDINGS_BUCKET).download(path);
  if (error || !data) throw new SttError(t.sessions.uploadFailed, "provider_error");
  return data.arrayBuffer();
}

/** TRN-01 — one recording per request (Vercel time limit, SPEC §3.2). */
export async function transcribeRecording(teacherId: string, recordingId: string) {
  const { recording, session, group, topic } = await getOwnedRecording(
    db(),
    teacherId,
    recordingId,
  );
  if (recording.ignored) throw new ApiError("invalid_input");
  if (!recording.student_id) throw new ApiError("invalid_input", t.sessions.unmatchedRemain);
  check(
    await db()
      .from("recordings")
      .update({ status: "transcribing", error: null })
      .eq("id", recording.id),
  );
  check(
    await db()
      .from("sessions")
      .update({ status: "transcribing", error: null })
      .eq("id", session.id),
  );

  try {
    const members = await getGroupMembers(group.id);
    const provider = getSttProvider();
    const isMockPath = recording.storage_path.startsWith(MOCK_STORAGE_PREFIX);
    if (isMockPath && provider.name !== "mock")
      throw new SttError(t.sessions.storageDemo, "not_configured");
    const audio = isMockPath ? new ArrayBuffer(0) : await downloadAudio(recording.storage_path);
    const result = await provider.transcribe({
      audio,
      filename: recording.original_filename,
      language: "tr",
      prompt: topic.key_concepts.join(", ") || undefined,
      mockIndex: Math.max(
        0,
        members.findIndex((m) => m.id === recording.student_id),
      ),
    });
    const merged = mergeSegments([
      {
        studentId: recording.student_id,
        offsetSeconds: Number(recording.offset_seconds),
        segments: result.segments,
      },
    ]);
    check(await db().from("transcript_segments").delete().eq("recording_id", recording.id));
    if (merged.length) {
      check(
        await db()
          .from("transcript_segments")
          .insert(
            merged.map((s) => ({
              session_id: session.id,
              recording_id: recording.id,
              student_id: s.studentId,
              start_sec: s.start,
              end_sec: s.end,
              text: s.text,
            })),
          ),
      );
    }
    check(await db().from("recordings").update({ status: "transcribed" }).eq("id", recording.id));
  } catch (e) {
    const message =
      e instanceof SttError || e instanceof ApiError ? e.message : t.common.genericError;
    await db()
      .from("recordings")
      .update({ status: "failed", error: message })
      .eq("id", recording.id);
    throw new ApiError("provider_error", message);
  }
  return finalizeTranscriptIfComplete(session.id, group.id);
}

/** When every non-ignored recording is transcribed: speaking stats (TRN-04) + status. */
async function finalizeTranscriptIfComplete(sessionId: string, groupId: string) {
  const recs = rows<RecordingRow>(
    await db().from("recordings").select("*").eq("session_id", sessionId),
  );
  const active = recs.filter((r) => !r.ignored);
  const done = active.length > 0 && active.every((r) => r.status === "transcribed");
  if (!done) return { complete: false };
  const segments = rows<TranscriptSegmentRow>(
    await db().from("transcript_segments").select("*").eq("session_id", sessionId),
  );
  const members = await getGroupMembers(groupId);
  const stats = computeSpeakingStats(
    segments
      .filter((s) => s.student_id)
      .map((s) => ({
        studentId: s.student_id!,
        start: Number(s.start_sec),
        end: Number(s.end_sec),
        text: s.text,
      })),
    members.map((m) => m.id),
  );
  check(await db().from("speaking_stats").delete().eq("session_id", sessionId));
  check(
    await db()
      .from("speaking_stats")
      .insert(
        stats.map((s) => ({
          session_id: sessionId,
          student_id: s.studentId,
          speaking_seconds: s.speakingSeconds,
          share_percent: s.sharePercent,
          word_count: s.wordCount,
        })),
      ),
  );
  check(await db().from("sessions").update({ status: "transcribed" }).eq("id", sessionId));
  return { complete: true };
}
