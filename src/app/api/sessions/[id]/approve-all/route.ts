import { parseId, route } from "@/lib/api/handler";
import { requireTeacher } from "@/lib/auth";
import { approveAll } from "@/lib/server/services/evaluation";

export const POST = route<{ id: string }>(async (_req, { id }) => {
  const me = await requireTeacher();
  return await approveAll(me.id, parseId(id));
});
