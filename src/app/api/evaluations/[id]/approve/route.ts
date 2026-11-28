import { parseId, route } from "@/lib/api/handler";
import { requireTeacher } from "@/lib/auth";
import { approveEvaluation } from "@/lib/server/services/evaluation";

export const POST = route<{ id: string }>(async (_req, { id }) => {
  const me = await requireTeacher();
  await approveEvaluation(me.id, parseId(id));
  return { ok: true };
});
