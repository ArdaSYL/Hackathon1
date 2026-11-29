import Link from "next/link";
import { PageHeader } from "@/components/features/layout/AppShell";
import { buttonClasses, EmptyState } from "@/components/ui";
import { requireTeacherPage } from "@/lib/auth";
import { t } from "@/lib/i18n/tr";
import { getSessionDetail } from "@/lib/server/services/sessions";
import { EvaluationContainer } from "./EvaluationContainer";

export default async function EvaluationPage({
  params,
}: PageProps<"/teacher/sessions/[sessionId]/evaluation">) {
  const me = await requireTeacherPage();
  const { sessionId } = await params;
  const detail = await getSessionDetail(me.id, sessionId);
  const back = (
    <Link href={`/teacher/sessions/${sessionId}`} className={buttonClasses("secondary")}>
      {t.common.back}
    </Link>
  );
  const evaluation = detail.evaluation;
  if (!evaluation) return <EmptyState title={t.evaluation.notReady} action={back} />;
  return (
    <>
      <PageHeader
        title={`${t.evaluation.title} — ${detail.session.title}`}
        description={detail.topic.title}
        actions={back}
      />
      <EvaluationContainer detail={{ ...detail, evaluation }} />
    </>
  );
}
