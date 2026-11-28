import { Badge, Button, Card, cn, ProgressBar, type BadgeTone } from "@/components/ui";
import { t } from "@/lib/i18n/tr";

export type MonitorTileStatus = "not_started" | "in_progress" | "submitted";

export interface MonitorTile {
  studentId: string;
  fullName: string;
  status: MonitorTileStatus;
  answeredCount: number;
  violationCount: number;
  fullscreenSupported: boolean | null;
}

const STATUS_TONE: Record<MonitorTileStatus, BadgeTone> = {
  not_started: "neutral",
  in_progress: "primary",
  submitted: "success",
};
const STATUS_LABEL: Record<MonitorTileStatus, string> = {
  not_started: t.monitor.notStarted,
  in_progress: t.monitor.inProgress,
  submitted: t.monitor.submitted,
};

export function MonitorHeader({
  title,
  timeLeft,
  statusLabel,
  live,
  mode,
  onClose,
  closing,
}: {
  title: string;
  timeLeft: string;
  statusLabel: string;
  live: boolean;
  mode: "realtime" | "polling";
  onClose: () => void;
  closing?: boolean;
}) {
  return (
    <Card className="mb-6 flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 className="text-xl font-semibold">{title}</h1>
        <p className="text-sm text-muted">
          {statusLabel} · {mode === "realtime" ? t.monitor.realtime : t.monitor.polling}
        </p>
      </div>
      <div className="text-center">
        <p className="text-xs uppercase text-muted">{t.monitor.timeLeft}</p>
        <p className="tabular text-4xl font-semibold">{timeLeft}</p>
      </div>
      {live && (
        <Button variant="danger" onClick={onClose} loading={closing}>
          {t.assessments.closeTest}
        </Button>
      )}
    </Card>
  );
}

export function StudentTile({
  tile,
  total,
  flash,
}: {
  tile: MonitorTile;
  total: number;
  flash: boolean;
}) {
  return (
    <Card
      className={cn(
        "flex flex-col gap-3 p-4 transition-colors",
        flash && "border-danger bg-danger/10",
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="font-medium">{tile.fullName}</p>
        {tile.violationCount > 0 && (
          <Badge tone="danger">{t.monitor.violations(tile.violationCount)}</Badge>
        )}
      </div>
      <Badge tone={STATUS_TONE[tile.status]} className="self-start">
        {STATUS_LABEL[tile.status]}
      </Badge>
      <div className="flex items-center gap-2">
        <ProgressBar
          value={tile.answeredCount}
          max={total}
          tone={tile.status === "submitted" ? "success" : "primary"}
          label={tile.fullName}
        />
        <span className="tabular text-xs text-muted">
          {tile.answeredCount}/{total}
        </span>
      </div>
      {tile.fullscreenSupported === false && (
        <p className="text-xs text-muted">{t.exam.fullscreenUnsupported}</p>
      )}
    </Card>
  );
}

export function StudentTileGrid({
  tiles,
  total,
  flashing,
}: {
  tiles: MonitorTile[];
  total: number;
  flashing: Set<string>;
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {tiles.map((tile) => (
        <StudentTile
          key={tile.studentId}
          tile={tile}
          total={total}
          flash={flashing.has(tile.studentId)}
        />
      ))}
    </div>
  );
}
