import { parseId, route } from "@/lib/api/handler";
import { requireTeacher } from "@/lib/auth";
import { getClassDetail } from "@/lib/server/services/classes";

export const GET = route<{ id: string }>(async (_req, { id }) => {
  const me = await requireTeacher();
  return await getClassDetail(me.id, parseId(id));
});
