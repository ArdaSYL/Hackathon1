import { parseId, route } from "@/lib/api/handler";
import { requireTeacher } from "@/lib/auth";
import { publishAssessment } from "@/lib/server/services/assessments";

export const POST = route<{ id: string }>(async (_req, { id }) => {
  const me = await requireTeacher();
  return { assessment: await publishAssessment(me.id, parseId(id)) };
});
