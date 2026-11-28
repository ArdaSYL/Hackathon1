import { parseId, route } from "@/lib/api/handler";
import { requireTeacher } from "@/lib/auth";
import { evaluateSession } from "@/lib/server/services/evaluation";

export const maxDuration = 60;

export const POST = route<{ id: string }>(async (_req, { id }) => {
  const me = await requireTeacher();
  return await evaluateSession(me.id, parseId(id));
});
