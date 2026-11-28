import { requireStudentPage } from "@/lib/auth";
import { ExamContainer } from "./ExamContainer";

/** Layout-less full-screen exam page (SPEC §12.1). */
export default async function StudentExamPage({ params }: PageProps<"/student/assessments/[id]">) {
  await requireStudentPage();
  const { id } = await params;
  return <ExamContainer assessmentId={id} />;
}
