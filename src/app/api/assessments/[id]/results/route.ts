import { parseId, route } from "@/lib/api/handler";
import { requireTeacher } from "@/lib/auth";
import { getResults } from "@/lib/server/services/exam";

export const GET = route<{ id: string }>(async (_req, { id }) => {
  const me = await requireTeacher();
  return await getResults(me.id, parseId(id));
});
