import { parseId, route } from "@/lib/api/handler";
import { requireStudent } from "@/lib/auth";
import { submitAttempt } from "@/lib/server/services/exam";

export const POST = route<{ id: string }>(async (_req, { id }) => {
  const me = await requireStudent();
  return { attempt: await submitAttempt(me.id, parseId(id)) };
});
