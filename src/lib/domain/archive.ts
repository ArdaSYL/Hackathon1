/**
 * ADR-026 — what moves to a topic's archive page automatically (teacher only):
 * closed tests and post-meeting copies made for a grouping that has since been replaced.
 * Everything else (drafts, waiting and live tests of the current grouping) stays on the tabs.
 */
export interface ArchivableAssessment {
  status: "draft" | "published" | "live" | "closed";
  group_id: string | null;
}

export function isArchivedAssessment(
  a: ArchivableAssessment,
  currentGroupIds: ReadonlySet<string>,
): boolean {
  if (a.status === "closed") return true;
  return !!a.group_id && !currentGroupIds.has(a.group_id);
}

export function splitArchived<T extends ArchivableAssessment>(
  list: readonly T[],
  currentGroupIds: ReadonlySet<string>,
): { active: T[]; archived: T[] } {
  const active: T[] = [];
  const archived: T[] = [];
  for (const a of list) (isArchivedAssessment(a, currentGroupIds) ? archived : active).push(a);
  return { active, archived };
}
