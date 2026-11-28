"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  MonitorHeader,
  StudentTileGrid,
  type MonitorTile,
} from "@/components/features/monitor/Monitor";
import { buttonClasses } from "@/components/ui";
import { useApiAction } from "@/hooks/useApiAction";
import { usePolling } from "@/hooks/usePolling";
import { formatCountdown, useCountdown, useServerClock } from "@/hooks/useServerClock";
import { apiFetch } from "@/lib/api/client";
import { t } from "@/lib/i18n/tr";
import { getBrowserSupabase } from "@/lib/supabase/client";
import type { AssessmentStatus } from "@/types/db";

interface MonitorData {
  assessment: { id: string; title: string; status: AssessmentStatus; endsAt: string | null };
  questionCount: number;
  students: MonitorTile[];
  serverNow: string;
}

export function MonitorContainer({
  assessmentId,
  initial,
}: {
  assessmentId: string;
  initial: MonitorData;
}) {
  const [data, setData] = useState(initial);
  const [mode, setMode] = useState<"realtime" | "polling">("polling");
  const [flashing, setFlashing] = useState<Set<string>>(new Set());
  const prevViolations = useRef(
    new Map(initial.students.map((s) => [s.studentId, s.violationCount])),
  );
  const { run, pending } = useApiAction();

  const refresh = useCallback(async () => {
    try {
      const next = await apiFetch<MonitorData>(`/api/assessments/${assessmentId}/monitor`);
      const bumped = next.students
        .filter((s) => s.violationCount > (prevViolations.current.get(s.studentId) ?? 0))
        .map((s) => s.studentId);
      prevViolations.current = new Map(next.students.map((s) => [s.studentId, s.violationCount]));
      setData(next);
      if (bumped.length) {
        setFlashing((f) => new Set([...f, ...bumped]));
        setTimeout(
          () => setFlashing((f) => new Set([...f].filter((id) => !bumped.includes(id)))),
          2500,
        );
      }
    } catch {
      // keep last data; next tick retries
    }
  }, [assessmentId]);

  // Realtime: any attempts/violations change (RLS limits it to this teacher) → refetch.
  useEffect(() => {
    const sb = getBrowserSupabase();
    if (!sb) return;
    const channel = sb
      .channel(`monitor-${assessmentId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "attempts",
          filter: `assessment_id=eq.${assessmentId}`,
        },
        () => void refresh(),
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "violations" },
        () => void refresh(),
      )
      .subscribe((status) => setMode(status === "SUBSCRIBED" ? "realtime" : "polling"));
    return () => {
      void sb.removeChannel(channel);
    };
  }, [assessmentId, refresh]);

  // Always poll every 3 s; Realtime only makes updates faster. A "SUBSCRIBED" channel does not
  // guarantee delivery (e.g. RLS/JWT mismatch), so polling is never slowed down.
  usePolling(refresh, 3_000, data.assessment.status !== "closed");

  const offset = useServerClock(data.serverNow);
  const left = useCountdown(data.assessment.endsAt, offset);

  return (
    <>
      <MonitorHeader
        title={data.assessment.title}
        timeLeft={data.assessment.endsAt ? formatCountdown(left) : "--:--"}
        statusLabel={t.assessments.status[data.assessment.status]}
        live={data.assessment.status === "live"}
        mode={mode}
        closing={pending}
        onClose={() => {
          if (!window.confirm(t.assessments.closeConfirm)) return;
          void run(() =>
            apiFetch(`/api/assessments/${assessmentId}/close`, { method: "POST" }),
          ).then(() => refresh());
        }}
      />
      <StudentTileGrid tiles={data.students} total={data.questionCount} flashing={flashing} />
      <p className="mt-4 text-xs text-muted">{t.monitor.lockdownNote}</p>
      {(data.assessment.status === "closed" || data.assessment.status === "live") && (
        <div className="mt-6">
          <Link
            href={`/teacher/assessments/${assessmentId}/results`}
            className={buttonClasses("primary")}
          >
            {t.assessments.results} →
          </Link>
        </div>
      )}
    </>
  );
}
