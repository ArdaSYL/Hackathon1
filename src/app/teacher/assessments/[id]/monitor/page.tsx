import { requireTeacherPage } from "@/lib/auth";
import { getMonitor } from "@/lib/server/services/exam";
import { MonitorContainer } from "./MonitorContainer";

export default async function MonitorPage({
  params,
}: PageProps<"/teacher/assessments/[id]/monitor">) {
  const me = await requireTeacherPage();
  const { id } = await params;
  const initial = await getMonitor(me.id, id);
  return <MonitorContainer assessmentId={id} initial={initial} />;
}
