import type { ReactNode } from "react";
import { Button, Card } from "@/components/ui";
import { t } from "@/lib/i18n/tr";

function Centered({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      {children}
    </div>
  );
}

export function ExamWaiting({ title, opensAt }: { title: string; opensAt?: string | null }) {
  return (
    <Centered>
      <Card className="max-w-md text-center">
        <h1 className="text-xl font-semibold">{title}</h1>
        <p className="mt-4 animate-pulse text-muted" role="status">
          {opensAt ? t.myGroup.opensAt(t.common.dateTime(opensAt)) : t.exam.waiting}
        </p>
      </Card>
    </Centered>
  );
}

export function ExamStart({
  title,
  durationMinutes,
  questionCount,
  onStart,
  pending,
  error,
}: {
  title: string;
  durationMinutes: number;
  questionCount: number;
  onStart: () => void;
  pending?: boolean;
  error?: string | null;
}) {
  return (
    <Centered>
      <Card className="flex max-w-md flex-col items-center gap-4 text-center">
        <h1 className="text-xl font-semibold">{title}</h1>
        <p className="text-sm text-muted">
          {questionCount} soru · {t.common.minutes(durationMinutes)}
        </p>
        <p className="text-sm">{t.exam.startHint}</p>
        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}
        <Button size="lg" onClick={onStart} loading={pending}>
          {t.exam.startButton}
        </Button>
      </Card>
    </Centered>
  );
}

export function ExamMessage({ message }: { message: string }) {
  return (
    <Centered>
      <Card className="max-w-md text-center">
        <p className="text-lg font-medium">{message}</p>
      </Card>
    </Centered>
  );
}
