"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ExamMessage, ExamStart, ExamWaiting } from "@/components/features/exam/ExamScreens";
import { ExamQuestionView, type ExamQuestion } from "@/components/features/exam/ExamQuestionView";
import { ExamTopBar } from "@/components/features/exam/ExamTopBar";
import { QuestionNavigator } from "@/components/features/exam/QuestionNavigator";
import { ViolationOverlay } from "@/components/features/exam/ViolationOverlay";
import { Button, Modal, PageSkeleton } from "@/components/ui";
import { useAutosave } from "@/hooks/useAutosave";
import { useExamLockdown } from "@/hooks/useExamLockdown";
import { usePolling } from "@/hooks/usePolling";
import { formatCountdown, useCountdown, useServerClock } from "@/hooks/useServerClock";
import { apiFetch, ClientApiError } from "@/lib/api/client";
import type { StudentAssessmentDTO, StudentAttemptDTO } from "@/lib/dto/student";
import { t } from "@/lib/i18n/tr";

interface ExamView {
  assessment: StudentAssessmentDTO;
  attempt: StudentAttemptDTO | null;
  questions: ExamQuestion[];
  serverNow: string;
}

export function ExamContainer({ assessmentId }: { assessmentId: string }) {
  const router = useRouter();
  const [view, setView] = useState<ExamView | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Map<string, number | null>>(new Map());
  const [position, setPosition] = useState(1);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [timedOut, setTimedOut] = useState(false);
  const submittedRef = useRef(false);

  const load = useCallback(async () => {
    try {
      const v = await apiFetch<ExamView>(`/api/student/assessments/${assessmentId}`);
      setView(v);
      setLoadError(null);
      if (v.attempt) {
        setAnswers((prev) =>
          prev.size
            ? prev
            : new Map(v.attempt!.answers.map((a) => [a.questionId, a.selectedIndex])),
        );
      }
    } catch (e) {
      setLoadError(e instanceof ClientApiError ? e.message : t.common.genericError);
    }
  }, [assessmentId]);

  const status = view?.assessment.status;
  const attempt = view?.attempt ?? null;
  const inExam = status === "live" && attempt?.status === "in_progress" && !!view?.questions.length;
  // Poll while waiting for the teacher (EXM-02) or while the exam runs (to detect "closed").
  usePolling(
    load,
    3000,
    !view ||
      status === "published" ||
      (status === "live" &&
        attempt?.status !== "submitted" &&
        attempt?.status !== "auto_submitted"),
  );

  const offset = useServerClock(view?.serverNow);
  const left = useCountdown(view?.assessment.endsAt ?? null, offset);
  const { save, state: saveState } = useAutosave(attempt?.id ?? null);
  const { away, fullscreenSupported, enterFullscreen, resume } = useExamLockdown({
    attemptId: attempt?.id ?? null,
    enabled: inExam,
    currentPosition: position,
  });

  const submit = useCallback(
    async (byTimeout = false) => {
      if (!attempt || submittedRef.current) return;
      submittedRef.current = true;
      if (byTimeout) setTimedOut(true);
      setSubmitting(true);
      try {
        await apiFetch(`/api/attempts/${attempt.id}/submit`, { method: "POST" });
      } catch {
        // the server will still lazily finalize the attempt
      } finally {
        setSubmitting(false);
        setConfirmOpen(false);
        if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
        // Back to the student home, which confirms the submission.
        router.replace(byTimeout ? "/student?submitted=timeup" : "/student?submitted=1");
      }
    },
    [attempt, router],
  );

  // EXM-04 — auto submit at 0 (server also refuses late answers).
  useEffect(() => {
    if (inExam && view?.assessment.endsAt && left === 0) {
      const id = setTimeout(() => void submit(true), 0);
      return () => clearTimeout(id);
    }
  }, [inExam, left, view?.assessment.endsAt, submit]);

  const answeredPositions = useMemo(() => {
    const s = new Set<number>();
    for (const q of view?.questions ?? [])
      if (answers.get(q.id) !== undefined && answers.get(q.id) !== null) s.add(q.position);
    return s;
  }, [answers, view?.questions]);

  if (loadError && !view) return <ExamMessage message={loadError} />;
  if (!view)
    return (
      <div className="mx-auto max-w-3xl p-8">
        <PageSkeleton />
      </div>
    );

  const a = view.assessment;
  if (attempt && attempt.status !== "in_progress")
    return <ExamMessage message={timedOut ? t.exam.timeUp : t.exam.submitted} />;
  if (a.status === "closed") return <ExamMessage message={t.exam.closed} />;
  if (a.status === "published") return <ExamWaiting title={a.title} opensAt={a.opensAt} />;
  if (a.status === "live" && !attempt) {
    return (
      <ExamStart
        title={a.title}
        durationMinutes={a.durationMinutes}
        questionCount={a.questionCount}
        pending={starting}
        error={startError}
        onStart={async () => {
          setStarting(true);
          setStartError(null);
          await enterFullscreen(); // SEC-01: needs this click as the user gesture
          try {
            await apiFetch(`/api/assessments/${assessmentId}/attempts`, {
              body: { fullscreenSupported },
            });
            await load();
          } catch (e) {
            setStartError(e instanceof Error ? e.message : t.common.genericError);
          } finally {
            setStarting(false);
          }
        }}
      />
    );
  }
  if (!inExam) return <ExamMessage message={t.exam.notAvailable} />;

  const questions = view.questions;
  const current = questions.find((q) => q.position === position) ?? questions[0];
  const blanks = questions.length - answeredPositions.size;

  return (
    <div className="no-select min-h-screen bg-background">
      <ExamTopBar
        position={current.position}
        total={questions.length}
        timeLeft={formatCountdown(left)}
        lowTime={left < 5 * 60_000}
        saveState={saveState}
        fullscreenSupported={fullscreenSupported}
      />
      <main className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-6">
        <ExamQuestionView
          question={current}
          selectedIndex={answers.get(current.id) ?? null}
          onSelect={(i) => {
            setAnswers((prev) => new Map(prev).set(current.id, i));
            void save(current.id, i);
          }}
        />
        <div className="flex items-center justify-between">
          <Button
            variant="secondary"
            disabled={current.position <= 1}
            onClick={() => setPosition(current.position - 1)}
          >
            ← {t.common.previous}
          </Button>
          {current.position < questions.length ? (
            <Button onClick={() => setPosition(current.position + 1)}>{t.common.next} →</Button>
          ) : (
            <Button
              variant="danger"
              onClick={() => (blanks > 0 ? setConfirmOpen(true) : void submit())}
              loading={submitting}
            >
              {t.exam.submit}
            </Button>
          )}
        </div>
        <QuestionNavigator
          total={questions.length}
          current={current.position}
          answered={answeredPositions}
          onJump={setPosition}
        />
        <div className="flex justify-center">
          <Button
            variant="danger"
            onClick={() => (blanks > 0 ? setConfirmOpen(true) : void submit())}
            loading={submitting}
          >
            {t.exam.submit}
          </Button>
        </div>
      </main>
      <Modal
        open={confirmOpen}
        title={t.exam.submit}
        onClose={() => setConfirmOpen(false)}
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmOpen(false)}>
              {t.common.cancel}
            </Button>
            <Button variant="danger" onClick={() => void submit()} loading={submitting}>
              {t.exam.submit}
            </Button>
          </>
        }
      >
        {t.exam.blankConfirm(blanks)}
      </Modal>
      {away && (
        <ViolationOverlay
          fullscreenSupported={fullscreenSupported}
          onReturn={() => void resume()}
        />
      )}
    </div>
  );
}
