import { EmptyState } from "@/components/ui";
import { t } from "@/lib/i18n/tr";

// Filled in by Faz 7 (groups) and Faz 8 (sessions).
export async function GroupsTab({
  teacherId: _t,
  topicId: _id,
}: {
  teacherId: string;
  topicId: string;
}) {
  return <EmptyState title={t.grouping.noPublished} />;
}

export async function SessionsTab({
  teacherId: _t,
  topicId: _id,
}: {
  teacherId: string;
  topicId: string;
}) {
  return <EmptyState title={t.sessions.empty} />;
}
