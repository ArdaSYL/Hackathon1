"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import {
  MatchTable,
  ProcessList,
  SessionStepper,
  UploadDropzone,
  type ProcessItem,
  type SessionStep,
  type UploadItem,
} from "@/components/features/sessions/Sessions";
import { Button, buttonClasses, Card } from "@/components/ui";
import { useToast } from "@/components/ui/Toast";
import { apiFetch } from "@/lib/api/client";
import { validateAudioFile } from "@/lib/domain/audioFiles";
import { findMatchConflicts } from "@/lib/domain/filenameMatch";
import { t } from "@/lib/i18n/tr";
import { getBrowserSupabase } from "@/lib/supabase/client";
import type { RecordingRow, SessionRow } from "@/types/db";

interface Detail {
  session: SessionRow;
  members: Array<{ id: string; fullName: string }>;
  recordings: Array<RecordingRow & { conflict: boolean }>;
}

const CONCURRENCY = 2;

export function SessionContainer({
  initial,
  mockStt,
  maxAudioMb,
}: {
  initial: Detail;
  mockStt: boolean;
  maxAudioMb: number;
}) {
  const router = useRouter();
  const toast = useToast();
  const [detail, setDetail] = useState<Detail>(initial);
  const [uploads, setUploads] = useState<UploadItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [phase, setPhase] = useState<"transcribing" | "evaluating" | "ready" | "failed">(
    "transcribing",
  );
  const [statusById, setStatusById] = useState<
    Record<string, { status: ProcessItem["status"]; error?: string | null }>
  >({});
  const sessionId = detail.session.id;

  const reload = useCallback(async () => {
    const d = await apiFetch<Detail>(`/api/sessions/${sessionId}`);
    setDetail(d);
    return d;
  }, [sessionId]);

  const s = detail.session.status;
  const step: SessionStep =
    processing || ["transcribing", "transcribed", "evaluating", "evaluated", "approved"].includes(s)
      ? "process"
      : detail.recordings.length
        ? "match"
        : "upload";

  // ------------------------------------------------------------------ upload
  const onFiles = async (files: File[]) => {
    const valid: File[] = [];
    const items: UploadItem[] = [];
    for (const f of files) {
      const problem = validateAudioFile(f, maxAudioMb);
      if (problem)
        items.push({
          name: f.name,
          status: "error",
          error:
            problem === "too_large"
              ? t.sessions.fileTooLarge(maxAudioMb)
              : t.sessions.unsupportedType,
        });
      else {
        valid.push(f);
        items.push({ name: f.name, status: "uploading" });
      }
    }
    setUploads(items);
    if (!valid.length) return;
    const sb = getBrowserSupabase();
    if (!sb) {
      toast(t.auth.notConfigured, "error");
      return;
    }
    setBusy(true);
    try {
      const { uploads: urls } = await apiFetch<{
        uploads: Array<{ filename: string; path: string; token: string }>;
      }>(`/api/sessions/${sessionId}/upload-urls`, {
        body: { files: valid.map((f) => ({ filename: f.name, size: f.size })) },
      });
      const registered: Array<{ originalFilename: string; storagePath: string }> = [];
      for (const [i, f] of valid.entries()) {
        const u = urls[i];
        const { error } = await sb.storage
          .from("recordings")
          .uploadToSignedUrl(u.path, u.token, f, { contentType: f.type || "audio/mp4" });
        setUploads((cur) =>
          cur.map((x) =>
            x.name === f.name
              ? {
                  ...x,
                  status: error ? "error" : "done",
                  error: error ? t.sessions.uploadFailed : undefined,
                }
              : x,
          ),
        );
        if (!error) registered.push({ originalFilename: f.name, storagePath: u.path });
      }
      if (registered.length)
        await apiFetch(`/api/sessions/${sessionId}/recordings`, { body: { files: registered } });
      await reload();
    } catch (e) {
      toast(e instanceof Error ? e.message : t.sessions.uploadFailed, "error");
    } finally {
      setBusy(false);
    }
  };

  // ------------------------------------------------------------------ match
  const matchRows = useMemo(() => {
    const conflicts = findMatchConflicts(
      detail.recordings.map((r) => ({ key: r.id, studentId: r.student_id, ignored: r.ignored })),
    );
    return detail.recordings.map((r) => ({
      id: r.id,
      filename: r.original_filename,
      studentId: r.student_id,
      confidence: r.match_confidence === null ? null : Number(r.match_confidence),
      ignored: r.ignored,
      conflict: conflicts.has(r.id),
      offsetSeconds: Number(r.offset_seconds),
    }));
  }, [detail.recordings]);
  const canConfirm =
    matchRows.some((r) => !r.ignored) &&
    matchRows.every((r) => r.ignored || (r.studentId && !r.conflict));

  const patchRecording = async (
    id: string,
    patch: { studentId?: string | null; ignored?: boolean; offsetSeconds?: number },
  ) => {
    setDetail((d) => ({
      ...d,
      recordings: d.recordings.map((r) =>
        r.id === id
          ? {
              ...r,
              ...(patch.studentId !== undefined && { student_id: patch.studentId }),
              ...(patch.ignored !== undefined && { ignored: patch.ignored }),
              ...(patch.offsetSeconds !== undefined && { offset_seconds: patch.offsetSeconds }),
            }
          : r,
      ),
    }));
    try {
      await apiFetch(`/api/recordings/${id}`, { method: "PATCH", body: patch });
    } catch (e) {
      toast(e instanceof Error ? e.message : t.common.genericError, "error");
      await reload();
    }
  };

  // ------------------------------------------------------------------ process (client orchestration, SPEC §3.2)
  const transcribeOne = async (id: string) => {
    setStatusById((m) => ({ ...m, [id]: { status: "transcribing" } }));
    try {
      await apiFetch(`/api/recordings/${id}/transcribe`, { method: "POST" });
      setStatusById((m) => ({ ...m, [id]: { status: "done" } }));
      return true;
    } catch (e) {
      setStatusById((m) => ({
        ...m,
        [id]: { status: "error", error: e instanceof Error ? e.message : null },
      }));
      return false;
    }
  };

  const evaluate = async () => {
    setPhase("evaluating");
    try {
      await apiFetch(`/api/sessions/${sessionId}/evaluate`, { method: "POST" });
      setPhase("ready");
      router.push(`/teacher/sessions/${sessionId}/evaluation`);
    } catch (e) {
      setPhase("failed");
      toast(e instanceof Error ? e.message : t.evaluation.failed, "error");
    }
  };

  const processAll = async (only?: string[]) => {
    setProcessing(true);
    setPhase("transcribing");
    const d = await reload();
    const queue = d.recordings
      .filter((r) => !r.ignored && r.status !== "transcribed" && (!only || only.includes(r.id)))
      .map((r) => r.id);
    let ok = true;
    const workers = Array.from({ length: CONCURRENCY }, async () => {
      while (queue.length) {
        const id = queue.shift()!;
        if (!(await transcribeOne(id))) ok = false;
      }
    });
    await Promise.all(workers);
    const after = await reload();
    if (ok && after.session.status === "transcribed") await evaluate();
    else if (!ok) setPhase("failed");
  };

  const memberName = (id: string | null) =>
    detail.members.find((m) => m.id === id)?.fullName ?? "?";
  const processItems: ProcessItem[] = detail.recordings
    .filter((r) => !r.ignored)
    .map((r) => ({
      id: r.id,
      label: `${memberName(r.student_id)} — ${r.original_filename}`,
      status:
        statusById[r.id]?.status ??
        (r.status === "transcribed"
          ? "done"
          : r.status === "failed"
            ? "error"
            : r.status === "transcribing"
              ? "transcribing"
              : "pending"),
      error: statusById[r.id]?.error ?? r.error,
    }));

  return (
    <>
      <SessionStepper active={step} />
      {step === "upload" && (
        <UploadDropzone
          onFiles={onFiles}
          items={uploads}
          disabled={busy}
          extra={
            mockStt && (
              <Button
                variant="secondary"
                className="self-start"
                loading={busy}
                onClick={async () => {
                  setBusy(true);
                  try {
                    await apiFetch(`/api/sessions/${sessionId}/demo-recordings`, {
                      method: "POST",
                    });
                    await reload();
                  } catch (e) {
                    toast(e instanceof Error ? e.message : t.common.genericError, "error");
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                {t.sessions.useDemoRecordings}
              </Button>
            )
          }
        />
      )}
      {step === "match" && (
        <Card>
          <MatchTable
            rows={matchRows}
            members={detail.members}
            onChange={patchRecording}
            onConfirm={() => void processAll()}
            confirmDisabled={!canConfirm}
            pending={processing}
          />
        </Card>
      )}
      {step === "process" && (
        <Card className="flex flex-col gap-4">
          <ProcessList
            items={processItems}
            phase={["evaluated", "approved"].includes(s) && !processing ? "ready" : phase}
            onRetry={(id) => void processAll([id])}
          />
          {!processing && s === "transcribed" && (
            <Button onClick={() => void evaluate()} className="self-start">
              {t.evaluation.reevaluate}
            </Button>
          )}
          {["evaluated", "approved"].includes(s) && (
            <Link
              href={`/teacher/sessions/${sessionId}/evaluation`}
              className={buttonClasses("primary") + " self-start"}
            >
              {t.sessions.goToEvaluation} →
            </Link>
          )}
        </Card>
      )}
    </>
  );
}
