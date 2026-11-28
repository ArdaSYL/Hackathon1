import { parseId, route } from "@/lib/api/handler";
import { requireTeacher } from "@/lib/auth";
import { getMonitor } from "@/lib/server/services/exam";

export const dynamic = "force-dynamic";

export const GET = route<{ id: string }>(async (_req, { id }) => {
  const me = await requireTeacher();
  return await getMonitor(me.id, parseId(id));
});
