import Link from "next/link";
import { PageHeader } from "@/components/features/layout/AppShell";
import {
  DidNotTakeList,
  ResultsSummary,
  ResultsTable,
} from "@/components/features/results/Results";
import { buttonClasses } from "@/components/ui";
import { requireTeacherPage } from "@/lib/auth";
import { t } from "@/lib/i18n/tr";
import { getResults } from "@/lib/server/services/exam";

export default async function ResultsPage({
  params,
}: PageProps<"/teacher/assessments/[id]/results">) {
  const me = await requireTeacherPage();
  const { id } = await params;
  const data = await getResults(me.id, id);
  return (
    <>
      <PageHeader
        title={`${data.assessment.title} — ${t.results.title}`}
        actions={
          data.assessment.type === "placement" && (
            <Link
              href={`/teacher/topics/${data.assessment.topicId}/grouping`}
              className={buttonClasses("primary")}
            >
              {t.results.buildGroups}
            </Link>
          )
        }
      />
      <div className="flex flex-col gap-6">
        <ResultsSummary summary={data.summary} maxScore={data.maxScore} />
        <ResultsTable rows={data.results} />
        <DidNotTakeList students={data.didNotTake} />
      </div>
    </>
  );
}
