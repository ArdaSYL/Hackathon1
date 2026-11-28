import { t } from "@/lib/i18n/tr";
import type { SaveState } from "@/hooks/useAutosave";

export function ExamTopBar({
  position,
  total,
  timeLeft,
  lowTime,
  saveState,
  fullscreenSupported,
}: {
  position: number;
  total: number;
  timeLeft: string;
  lowTime: boolean;
  saveState: SaveState;
  fullscreenSupported: boolean;
}) {
  return (
    <header className="sticky top-0 z-10 border-b border-border bg-surface">
      <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-4 py-3">
        <span className="tabular text-lg font-semibold">{t.exam.progress(position, total)}</span>
        <span className="text-xs text-muted" aria-live="polite">
          {saveState === "retrying" && <span className="text-warning">{t.exam.saveFailed}</span>}
          {saveState === "failed" && <span className="text-danger">{t.exam.saveFailedFinal}</span>}
          {!fullscreenSupported && <span>{t.exam.fullscreenUnsupported}</span>}
        </span>
        <span
          className={`tabular text-lg font-semibold ${lowTime ? "text-danger" : ""}`}
          aria-label={t.exam.timeLeft}
        >
          {timeLeft}
        </span>
      </div>
    </header>
  );
}
