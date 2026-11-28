import { parseId, route } from "@/lib/api/handler";
import { requireTeacher } from "@/lib/auth";
import { closeAssessment } from "@/lib/server/services/exam";

export const POST = route<{ id: string }>(async (_req, { id }) => {
  const me = await requireTeacher();
  return { assessment: await closeAssessment(me.id, parseId(id)) };
});
