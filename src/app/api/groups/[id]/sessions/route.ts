import { parseId, route } from "@/lib/api/handler";
import { requireTeacher } from "@/lib/auth";
import { createSession } from "@/lib/server/services/sessions";

export const POST = route<{ id: string }>(async (_req, { id }) => {
  const me = await requireTeacher();
  return { session: await createSession(me.id, parseId(id)) };
});
