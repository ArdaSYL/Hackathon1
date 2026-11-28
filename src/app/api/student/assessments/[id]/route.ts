import { parseId, route } from "@/lib/api/handler";
import { requireStudent } from "@/lib/auth";
import { getStudentExamView } from "@/lib/server/services/exam";

export const dynamic = "force-dynamic";

export const GET = route<{ id: string }>(async (_req, { id }) => {
  const me = await requireStudent();
  return await getStudentExamView(me.id, parseId(id));
});
