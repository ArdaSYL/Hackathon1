import { parseId, route } from "@/lib/api/handler";
import { requireTeacher } from "@/lib/auth";
import { getAttemptViolations } from "@/lib/server/services/exam";

/** SEC-04 — violation log for the teacher. */
export const GET = route<{ id: string }>(async (_req, { id }) => {
  const me = await requireTeacher();
  return { violations: await getAttemptViolations(me.id, parseId(id)) };
});
