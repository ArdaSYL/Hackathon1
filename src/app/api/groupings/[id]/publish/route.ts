import { parseId, route } from "@/lib/api/handler";
import { requireTeacher } from "@/lib/auth";
import { publishGrouping } from "@/lib/server/services/grouping";

export const POST = route<{ id: string }>(async (_req, { id }) => {
  const me = await requireTeacher();
  return { run: await publishGrouping(me.id, parseId(id)) };
});
