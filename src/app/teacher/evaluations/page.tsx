import { PendingEvaluationsList } from "@/components/features/dashboard/Dashboard";
import { PageHeader } from "@/components/features/layout/AppShell";
import { requireTeacherPage } from "@/lib/auth";
import { t } from "@/lib/i18n/tr";
import { listPendingEvaluations } from "@/lib/server/services/evaluation";

export default async function TeacherEvaluationsPage() {
  const me = await requireTeacherPage();
  const pending = await listPendingEvaluations(me.id);
  return (
    <>
      <PageHeader title={t.evaluation.pendingList} />
      <PendingEvaluationsList items={pending} />
    </>
  );
}
