import { PageHeader } from "@/components/features/layout/AppShell";
import { EmptyState } from "@/components/ui";
import { ApiError } from "@/lib/api/errors";
import { requireTeacherPage } from "@/lib/auth";
import { t } from "@/lib/i18n/tr";
import { previewGrouping } from "@/lib/server/services/grouping";
import { GroupingContainer } from "./GroupingContainer";

export default async function GroupingPage({
  params,
}: PageProps<"/teacher/topics/[topicId]/grouping">) {
  const me = await requireTeacherPage();
  const { topicId } = await params;
  const initial = await previewGrouping(me.id, topicId, {}).catch((e: unknown) => {
    if (e instanceof ApiError && e.code === "conflict") return e.message;
    throw e;
  });
  if (typeof initial === "string") return <EmptyState title={initial} />;
  return (
    <>
      <PageHeader title={`${t.grouping.title} — ${initial.topic.title}`} />
      <GroupingContainer topicId={topicId} initial={initial} />
    </>
  );
}
