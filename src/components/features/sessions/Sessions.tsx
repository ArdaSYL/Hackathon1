"use client";

import { useRef, useState } from "react";
import {
  Badge,
  Button,
  Card,
  cn,
  ProgressBar,
  Table,
  TBody,
  TD,
  TH,
  THead,
  TR,
  type BadgeTone,
} from "@/components/ui";
import { ALLOWED_AUDIO_EXTENSIONS } from "@/lib/domain/audioFiles";
import { t } from "@/lib/i18n/tr";

export type SessionStep = "upload" | "match" | "process";

export function SessionStepper({ active }: { active: SessionStep }) {
  const steps: SessionStep[] = ["upload", "match", "process"];
  return (
    <ol className="mb-6 flex gap-2">
      {steps.map((s, i) => (
        <li
          key={s}
          aria-current={s === active ? "step" : undefined}
          className={cn(
            "rounded-full border px-3 py-1.5 text-sm",
            s === active ? "border-primary bg-primary text-white" : "border-border bg-surface",
          )}
        >
          {i + 1}. {t.sessions.steps[s]}
        </li>
      ))}
    </ol>
  );
}

export interface UploadItem {
  name: string;
  status: "uploading" | "done" | "error";
  error?: string;
}

export function UploadDropzone({
  onFiles,
  items,
  disabled,
  extra,
}: {
  onFiles: (files: File[]) => void;
  items: UploadItem[];
  disabled?: boolean;
  extra?: React.ReactNode;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const done = items.filter((i) => i.status === "done").length;
  return (
    <div className="flex flex-col gap-4">
      <div
        role="button"
        tabIndex={0}
        onClick={() => !disabled && input.current?.click()}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && input.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          if (!disabled) onFiles([...e.dataTransfer.files]);
        }}
        className={cn(
          "flex min-h-40 cursor-pointer flex-col items-center justify-center gap-2 rounded-card border-2 border-dashed p-6 text-center",
          over ? "border-primary bg-primary/5" : "border-border bg-surface",
        )}
      >
        <p className="font-medium">{t.sessions.dropzone}</p>
        <p className="text-xs text-muted">{t.sessions.allowedTypes}</p>
        <input
          ref={input}
          type="file"
          multiple
          hidden
          accept={ALLOWED_AUDIO_EXTENSIONS.map((e) => `.${e}`).join(",")}
          onChange={(e) => {
            onFiles([...(e.target.files ?? [])]);
            e.target.value = "";
          }}
        />
      </div>
      <Card className="bg-background text-sm">{t.sessions.zoomHelp}</Card>
      {extra}
      {items.length > 0 && (
        <div className="flex flex-col gap-2">
          <ProgressBar value={done} max={items.length} label={t.sessions.uploading} />
          {items.map((i) => (
            <div key={i.name} className="flex items-center justify-between text-sm">
              <span>{i.name}</span>
              <Badge
                tone={i.status === "done" ? "success" : i.status === "error" ? "danger" : "primary"}
              >
                {i.status === "error"
                  ? (i.error ?? t.sessions.uploadFailed)
                  : i.status === "done"
                    ? t.sessions.done
                    : t.sessions.uploading}
              </Badge>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export interface MatchRow {
  id: string;
  filename: string;
  studentId: string | null;
  confidence: number | null;
  ignored: boolean;
  conflict: boolean;
  offsetSeconds: number;
}

export function MatchTable({
  rows,
  members,
  onChange,
  onConfirm,
  confirmDisabled,
  pending,
}: {
  rows: MatchRow[];
  members: Array<{ id: string; fullName: string }>;
  onChange: (
    id: string,
    patch: { studentId?: string | null; ignored?: boolean; offsetSeconds?: number },
  ) => void;
  onConfirm: () => void;
  confirmDisabled: boolean;
  pending?: boolean;
}) {
  const [advanced, setAdvanced] = useState(false);
  return (
    <div className="flex flex-col gap-4">
      <Table>
        <THead>
          <tr>
            <TH>{t.sessions.file}</TH>
            <TH>{t.sessions.matchedStudent}</TH>
            <TH>{t.sessions.ignore}</TH>
            {advanced && <TH>{t.sessions.offset}</TH>}
          </tr>
        </THead>
        <TBody>
          {rows.map((r) => (
            <TR key={r.id} className={r.ignored ? "opacity-50" : undefined}>
              <TD className="max-w-64 break-all">
                {r.filename}
                {r.conflict && !r.ignored && (
                  <p className="mt-1 text-xs text-danger">{t.sessions.conflict}</p>
                )}
              </TD>
              <TD>
                <div className="flex items-center gap-2">
                  <select
                    aria-label={`${t.sessions.matchedStudent}: ${r.filename}`}
                    className="h-9 rounded-control border border-border bg-surface px-2 text-sm"
                    value={r.studentId ?? ""}
                    disabled={r.ignored}
                    onChange={(e) => onChange(r.id, { studentId: e.target.value || null })}
                  >
                    <option value="">{t.sessions.unmatched}</option>
                    {members.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.fullName}
                      </option>
                    ))}
                  </select>
                  {r.confidence !== null && r.studentId && (
                    <span className="tabular text-xs text-muted">
                      {t.sessions.confidence(Math.round(r.confidence * 100))}
                    </span>
                  )}
                </div>
              </TD>
              <TD>
                <input
                  type="checkbox"
                  className="accent-primary"
                  aria-label={`${t.sessions.ignore}: ${r.filename}`}
                  checked={r.ignored}
                  onChange={(e) => onChange(r.id, { ignored: e.target.checked })}
                />
              </TD>
              {advanced && (
                <TD>
                  <input
                    type="number"
                    step="0.1"
                    className="h-9 w-24 rounded-control border border-border px-2 text-sm"
                    defaultValue={r.offsetSeconds}
                    aria-label={`${t.sessions.offset}: ${r.filename}`}
                    onBlur={(e) => onChange(r.id, { offsetSeconds: Number(e.target.value) || 0 })}
                  />
                </TD>
              )}
            </TR>
          ))}
        </TBody>
      </Table>
      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={onConfirm} disabled={confirmDisabled} loading={pending}>
          {t.sessions.confirmAndProcess}
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setAdvanced((a) => !a)}
          aria-expanded={advanced}
        >
          {t.sessions.advanced}
        </Button>
        {confirmDisabled && (
          <span className="text-sm text-muted">{t.sessions.unmatchedRemain}</span>
        )}
      </div>
    </div>
  );
}

export type ProcessStatus = "pending" | "transcribing" | "done" | "error";

export interface ProcessItem {
  id: string;
  label: string;
  status: ProcessStatus;
  error?: string | null;
}

const PROCESS_TONE: Record<ProcessStatus, BadgeTone> = {
  pending: "neutral",
  transcribing: "warning",
  done: "success",
  error: "danger",
};
const PROCESS_LABEL: Record<ProcessStatus, string> = {
  pending: t.sessions.pending,
  transcribing: t.sessions.transcribing,
  done: t.sessions.done,
  error: t.sessions.error,
};

export function ProcessList({
  items,
  phase,
  onRetry,
}: {
  items: ProcessItem[];
  phase: "transcribing" | "evaluating" | "ready" | "failed";
  onRetry: (id: string) => void;
}) {
  const done = items.filter((i) => i.status === "done").length;
  return (
    <div className="flex flex-col gap-4">
      <ProgressBar
        value={phase === "ready" ? 1 : done}
        max={phase === "ready" ? 1 : items.length + 1}
        label={t.sessions.steps.process}
      />
      <ul className="flex flex-col gap-2">
        {items.map((i) => (
          <li
            key={i.id}
            className="flex flex-wrap items-center justify-between gap-2 rounded-control border border-border bg-surface px-3 py-2 text-sm"
          >
            <span>{i.label}</span>
            <span className="flex items-center gap-2">
              <Badge tone={PROCESS_TONE[i.status]}>{PROCESS_LABEL[i.status]}</Badge>
              {i.status === "error" && (
                <>
                  {i.error && <span className="text-xs text-danger">{i.error}</span>}
                  <Button size="sm" variant="secondary" onClick={() => onRetry(i.id)}>
                    {t.common.retry}
                  </Button>
                </>
              )}
            </span>
          </li>
        ))}
      </ul>
      <p role="status" className="font-medium">
        {phase === "evaluating" && t.sessions.evaluating}
        {phase === "ready" && t.sessions.ready}
        {phase === "failed" && t.evaluation.failed}
      </p>
    </div>
  );
}
