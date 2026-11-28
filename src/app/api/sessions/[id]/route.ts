import { parseId, route } from "@/lib/api/handler";
import { requireTeacher } from "@/lib/auth";
import { getSessionDetail } from "@/lib/server/services/sessions";

export const GET = route<{ id: string }>(async (_req, { id }) => {
  const me = await requireTeacher();
  return await getSessionDetail(me.id, parseId(id));
});
