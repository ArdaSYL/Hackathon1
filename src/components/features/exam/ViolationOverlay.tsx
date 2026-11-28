import { Button } from "@/components/ui";
import { t } from "@/lib/i18n/tr";

/** SEC-03 — covers all exam content while the student is away. */
export function ViolationOverlay({
  onReturn,
  fullscreenSupported,
}: {
  onReturn: () => void;
  fullscreenSupported: boolean;
}) {
  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="violation-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-text/95 px-6 text-center text-white"
    >
      <div className="flex max-w-md flex-col items-center gap-4">
        <h2 id="violation-title" className="text-2xl font-semibold">
          {t.exam.violationTitle}
        </h2>
        <p>{t.exam.violationBody}</p>
        <Button size="lg" variant="danger" onClick={onReturn}>
          {fullscreenSupported ? t.exam.returnFullscreen : t.exam.continue}
        </Button>
      </div>
    </div>
  );
}
