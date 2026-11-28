import { parseId, route } from "@/lib/api/handler";
import { requireTeacher } from "@/lib/auth";
import { removeMember } from "@/lib/server/services/classes";

export const DELETE = route<{ id: string; studentId: string }>(async (_req, { id, studentId }) => {
  const me = await requireTeacher();
  await removeMember(me.id, parseId(id), parseId(studentId));
  return { ok: true };
});
