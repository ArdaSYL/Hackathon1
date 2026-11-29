import "server-only";
import { ApiError } from "@/lib/api/errors";
import { MOCK_STORAGE_PREFIX, storageKeyFor, validateAudioFile } from "@/lib/domain/audioFiles";
import { sortStudentsForMasking } from "@/lib/domain/masking";
import { cleanMeetingSegments } from "@/lib/domain/transcript";
import { getServerEnv } from "@/lib/config/env";
import { t } from "@/lib/i18n/tr";
import { getSttProvider, SttError } from "@/lib/providers/stt";
import { createAdminClient } from "@/lib/supabase/admin";
import type {
  GroupEvaluationRow,
  GroupMemberRow,
  GroupRow,
  ProfileRow,
  RecordingRow,
  SessionRow,
  TranscriptSegmentRow,
} from "@/types/db";
import { check, maybeRow, row, rows } from "../db";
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
      .select("id, name, meeting_at")
      .in("id", [...new Set(sessions.map((s) => s.group_id))]),
  );
  return sessions.map((s) => {
    const g = groups.find((x) => x.id === s.group_id);
    return { ...s, groupName: g?.name ?? "", meetingAt: g?.meeting_at ?? null };
  });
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
  const [members, recordings, segments, evaluation] = await Promise.all([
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
    maybeRow<GroupEvaluationRow>(
      await db().from("group_evaluations").select("*").eq("session_id", sessionId).maybeSingle(),
    ),
  ]);
  return {
    session,
    group: { id: group.id, name: group.name, meetingAt: group.meeting_at },
    topic: {
      id: topic.id,
      title: topic.title,
      keyConcepts: topic.key_concepts,
      materialSummary: topic.material_summary,
    },
    cls: { id: cls.id, grade: cls.grade, name: cls.name, section: cls.section },
    members,
    /** ADR-022 — the meeting's single recording (latest upload). */
    recording: recordings.at(-1) ?? null,
    segments: segments.map((s) => ({
      id: s.id,
      start_sec: Number(s.start_sec),
      end_sec: Number(s.end_sec),
      text: s.text,
    })),
    evaluation,
  };
}

/** Signed upload URL: the browser uploads straight to Storage (SPEC §3.2). */
export async function createUploadUrl(
  teacherId: string,
  sessionId: string,
  file: { filename: string; size: number },
) {
  const { session, cls } = await getOwnedSession(db(), teacherId, sessionId);
  if (session.status === "approved") throw new ApiError("conflict", t.sessions.alreadyApproved);
  const maxMb = getServerEnv().MAX_AUDIO_MB;
  const problem = validateAudioFile({ name: file.filename, size: file.size }, maxMb);
  if (problem === "too_large") throw new ApiError("invalid_input", t.sessions.fileTooLarge(maxMb));
  if (problem)
    throw new ApiError("invalid_input", `${t.sessions.unsupportedType} (${file.filename})`);
  const path = storageKeyFor(cls.id, sessionId, file.filename, crypto.randomUUID().slice(0, 8));
  const { data, error } = await db().storage.from(RECORDINGS_BUCKET).createSignedUploadUrl(path);
  if (error || !data) throw new ApiError("provider_error", t.sessions.uploadFailed);
  return { filename: file.filename, path: data.path, token: data.token };
}

/**
 * ADR-022 — register the meeting's single recording. A new upload replaces the previous one
 * (and its transcript and unapproved evaluation).
 */
export async function registerRecording(
  teacherId: string,
  sessionId: string,
  file: { originalFilename: string; storagePath: string },
) {
  const { session, cls } = await getOwnedSession(db(), teacherId, sessionId);
  if (session.status === "approved") throw new ApiError("conflict", t.sessions.alreadyApproved);
  const prefix = `${cls.id}/${sessionId}/`;
  if (!file.storagePath.startsWith(prefix) && !file.storagePath.startsWith(MOCK_STORAGE_PREFIX)) {
    throw new ApiError("invalid_input");
  }
  const previous = rows<RecordingRow>(
    await db().from("recordings").select("*").eq("session_id", sessionId),
  );
  const stale = previous
    .map((r) => r.storage_path)
    .filter((p) => !p.startsWith(MOCK_STORAGE_PREFIX) && p !== file.storagePath);
  if (stale.length) await db().storage.from(RECORDINGS_BUCKET).remove(stale);
  // Deleting the recordings cascades to their transcript segments.
  check(await db().from("recordings").delete().eq("session_id", sessionId));
  check(await db().from("group_evaluations").delete().eq("session_id", sessionId));
  const recording = row<RecordingRow>(
    await db()
      .from("recordings")
      .insert({
        session_id: sessionId,
        original_filename: file.originalFilename,
        storage_path: file.storagePath,
      })
      .select("*")
      .single(),
  );
  check(
    await db()
      .from("sessions")
      .update({ status: "uploaded", error: null, group_insights: null })
      .eq("id", sessionId),
  );
  return recording;
}

/** Mock-mode shortcut: one fake meeting recording, no upload needed (H-07). */
export async function registerDemoRecording(teacherId: string, sessionId: string) {
  if (!getServerEnv().MOCK_STT) throw new ApiError("conflict", t.common.forbidden);
  return registerRecording(teacherId, sessionId, {
    originalFilename: `toplanti_${Date.now() % 100000}.m4a`,
    storagePath: `${MOCK_STORAGE_PREFIX}${sessionId}/meeting`,
  });
}

async function downloadAudio(path: string): Promise<ArrayBuffer> {
  const { data, error } = await db().storage.from(RECORDINGS_BUCKET).download(path);
  if (error || !data) throw new SttError(t.sessions.uploadFailed, "provider_error");
  return data.arrayBuffer();
}

/** TRN-01 — transcribe the meeting recording in one request (SPEC §3.2). */
export async function transcribeRecording(teacherId: string, recordingId: string) {
  const { recording, session, topic } = await getOwnedRecording(db(), teacherId, recordingId);
  if (session.status === "approved") throw new ApiError("conflict", t.sessions.alreadyApproved);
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
    });
    const segments = cleanMeetingSegments(result.segments);
    check(await db().from("transcript_segments").delete().eq("recording_id", recording.id));
    if (segments.length) {
      check(
        await db()
          .from("transcript_segments")
          .insert(
            segments.map((s) => ({
              session_id: session.id,
              recording_id: recording.id,
              student_id: null,
              start_sec: s.start,
              end_sec: s.end,
              text: s.text,
            })),
          ),
      );
    }
    check(await db().from("recordings").update({ status: "transcribed" }).eq("id", recording.id));
    check(await db().from("sessions").update({ status: "transcribed" }).eq("id", session.id));
    return { segments: segments.length };
  } catch (e) {
    const message =
      e instanceof SttError || e instanceof ApiError ? e.message : t.common.genericError;
    await db()
      .from("recordings")
      .update({ status: "failed", error: message })
      .eq("id", recording.id);
    await db().from("sessions").update({ status: "failed", error: message }).eq("id", session.id);
    throw new ApiError("provider_error", message);
  }
}
