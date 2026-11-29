/**
 * ADR-020/021 — group meeting times and the post-meeting test that opens by itself
 * 40 minutes after a group's meeting starts.
 */
export const POST_TEST_DELAY_MINUTES = 40;

const MINUTE = 60_000;

/** When a group's post-meeting test opens; null while the meeting has no time yet. */
export function postTestStartAt(meetingAt: string | null): string | null {
  if (!meetingAt) return null;
  const ms = new Date(meetingAt).getTime();
  if (Number.isNaN(ms)) return null;
  return new Date(ms + POST_TEST_DELAY_MINUTES * MINUTE).toISOString();
}

export interface SchedulableAssessment {
  status: "draft" | "published" | "live" | "closed";
  scheduled_start_at: string | null;
}

/** A published test whose scheduled opening time has passed should become live. */
export function isDueToStart(a: SchedulableAssessment, now = Date.now()): boolean {
  return (
    a.status === "published" &&
    !!a.scheduled_start_at &&
    new Date(a.scheduled_start_at).getTime() <= now
  );
}

/**
 * The live window of a scheduled test is anchored at its scheduled time (not at the moment
 * someone first looks), so every member of the group gets the same window.
 */
export function scheduledLiveWindow(scheduledStartAt: string, durationMinutes: number) {
  const start = new Date(scheduledStartAt).getTime();
  return {
    started_at: new Date(start).toISOString(),
    ends_at: new Date(start + durationMinutes * MINUTE).toISOString(),
  };
}

/** Status a due scheduled test should get: live, or closed if its whole window has passed. */
export function statusWhenDue(
  scheduledStartAt: string,
  durationMinutes: number,
  now = Date.now(),
): "live" | "closed" {
  const { ends_at } = scheduledLiveWindow(scheduledStartAt, durationMinutes);
  return new Date(ends_at).getTime() <= now ? "closed" : "live";
}

/** Only tests that have not opened yet may move when the meeting time changes. */
export function canReschedule(a: SchedulableAssessment): boolean {
  return a.status === "draft" || a.status === "published";
}

/**
 * Meeting times are entered and shown in Turkey time. Turkey has been on fixed UTC+3 with no
 * daylight saving since 2016, so the conversion is exact and identical on server and browser.
 */
const TURKEY_OFFSET_MS = 3 * 60 * MINUTE;

/** ISO instant → value for <input type="datetime-local"> ("YYYY-MM-DDTHH:mm", Turkey time). */
export function toTurkeyInputValue(iso: string | null): string {
  if (!iso) return "";
  const ms = new Date(iso).getTime();
  if (Number.isNaN(ms)) return "";
  return new Date(ms + TURKEY_OFFSET_MS).toISOString().slice(0, 16);
}

/** "YYYY-MM-DDTHH:mm" in Turkey time → ISO string with offset; null when empty or malformed. */
export function fromTurkeyInputValue(value: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  const iso = `${value}:00+03:00`;
  return Number.isNaN(new Date(iso).getTime()) ? null : iso;
}
