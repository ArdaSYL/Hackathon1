"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import {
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
import { t } from "@/lib/i18n/tr";
import { getBrowserSupabase } from "@/lib/supabase/client";
import type { RecordingRow, SessionRow } from "@/types/db";

interface Detail {
  session: SessionRow;
  recording: RecordingRow | null;
}

/** ADR-022 — one recording per meeting: upload → transcribe → evaluate the whole group. */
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
  const [replacing, setReplacing] = useState(false);
  const [phase, setPhase] = useState<"transcribing" | "evaluating" | "ready" | "failed">(
    "transcribing",
  );
  const [recError, setRecError] = useState<string | null>(null);
  const sessionId = detail.session.id;

  const reload = useCallback(async () => {
    const d = await apiFetch<Detail>(`/api/sessions/${sessionId}`);
    setDetail(d);
    return d;
  }, [sessionId]);

  const s = detail.session.status;
  const step: SessionStep = detail.recording && !replacing ? "process" : "upload";

  // ------------------------------------------------------------------ upload
  const onFiles = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    const problem = validateAudioFile(f, maxAudioMb);
    if (problem) {
      setUploads([
        {
          name: f.name,
          status: "error",
          error:
            problem === "too_large"
              ? t.sessions.fileTooLarge(maxAudioMb)
              : t.sessions.unsupportedType,
        },
      ]);
      return;
    }
    setUploads([{ name: f.name, status: "uploading" }]);
    const sb = getBrowserSupabase();
    if (!sb) {
      toast(t.auth.notConfigured, "error");
      return;
    }
    setBusy(true);
    try {
      const { upload } = await apiFetch<{
        upload: { filename: string; path: string; token: string };
      }>(`/api/sessions/${sessionId}/upload-urls`, {
        body: { file: { filename: f.name, size: f.size } },
      });
      const { error } = await sb.storage
        .from("recordings")
        .uploadToSignedUrl(upload.path, upload.token, f, { contentType: f.type || "audio/mp4" });
      setUploads([
        {
          name: f.name,
          status: error ? "error" : "done",
          error: error ? t.sessions.uploadFailed : undefined,
        },
      ]);
      if (!error) {
        await apiFetch(`/api/sessions/${sessionId}/recordings`, {
          body: { originalFilename: f.name, storagePath: upload.path },
        });
        await reload();
        setReplacing(false);
      }
    } catch (e) {
      toast(e instanceof Error ? e.message : t.sessions.uploadFailed, "error");
    } finally {
      setBusy(false);
    }
  };

  const loadDemo = async () => {
    setBusy(true);
    try {
      await apiFetch(`/api/sessions/${sessionId}/demo-recordings`, { method: "POST" });
      await reload();
      setReplacing(false);
    } catch (e) {
      toast(e instanceof Error ? e.message : t.common.genericError, "error");
    } finally {
      setBusy(false);
    }
  };

  // ------------------------------------------------------------------ process
  const evaluate = async () => {
    setPhase("evaluating");
    try {
      await apiFetch(`/api/sessions/${sessionId}/evaluate`, { method: "POST" });
      setPhase("ready");
      setDetail((d) => ({ ...d, session: { ...d.session, status: "evaluated" } }));
      router.push(`/teacher/sessions/${sessionId}/evaluation`);
    } catch (e) {
      setPhase("failed");
      toast(e instanceof Error ? e.message : t.evaluation.failed, "error");
      await reload();
    }
  };

  const process = async () => {
    if (!detail.recording) return;
    setProcessing(true);
    setRecError(null);
    try {
      if (detail.recording.status !== "transcribed") {
        setPhase("transcribing");
        try {
          await apiFetch(`/api/recordings/${detail.recording.id}/transcribe`, {
            method: "POST",
          });
        } catch (e) {
          setPhase("failed");
          setRecError(e instanceof Error ? e.message : null);
          await reload();
          return;
        }
      }
      await reload();
      await evaluate();
    } finally {
      setProcessing(false);
    }
  };

  const rec = detail.recording;
  const recStatus: ProcessItem["status"] =
    processing && phase === "transcribing"
      ? "transcribing"
      : rec?.status === "transcribed"
        ? "done"
        : rec?.status === "failed" || recError
          ? "error"
          : rec?.status === "transcribing"
            ? "transcribing"
            : "pending";
  const evaluated = ["evaluated", "approved"].includes(s);

  return (
    <>
      <SessionStepper active={step} />
      {step === "upload" && (
        <UploadDropzone
          onFiles={onFiles}
          items={uploads}
          disabled={busy}
          extra={
            <div className="flex flex-wrap gap-2">
              {mockStt && (
                <Button variant="secondary" loading={busy} onClick={() => void loadDemo()}>
                  {t.sessions.useDemoRecording}
                </Button>
              )}
              {replacing && (
                <Button variant="ghost" onClick={() => setReplacing(false)}>
                  {t.common.cancel}
                </Button>
              )}
            </div>
          }
        />
      )}
      {step === "process" && rec && (
        <Card className="flex flex-col gap-4">
          <ProcessList
            items={[
              {
                id: rec.id,
                label: `${t.sessions.recording} — ${rec.original_filename}`,
                status: recStatus,
                error: recError ?? rec.error,
              },
            ]}
            phase={evaluated && !processing ? "ready" : phase}
            onRetry={() => void process()}
          />
          <div className="flex flex-wrap gap-2">
            {!evaluated && !processing && (
              <Button onClick={() => void process()}>
                {rec.status === "transcribed" ? t.evaluation.reevaluate : t.sessions.process}
              </Button>
            )}
            {evaluated && (
              <Link
                href={`/teacher/sessions/${sessionId}/evaluation`}
                className={buttonClasses("primary")}
              >
                {t.sessions.goToEvaluation} →
              </Link>
            )}
            {s !== "approved" && !processing && (
              <Button variant="secondary" onClick={() => setReplacing(true)}>
                {t.sessions.replaceRecording}
              </Button>
            )}
          </div>
        </Card>
      )}
    </>
  );
}
