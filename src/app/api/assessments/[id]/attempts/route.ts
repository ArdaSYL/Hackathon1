import { parseId, parseJson, route } from "@/lib/api/handler";
import { requireStudent } from "@/lib/auth";
import { attemptCreateSchema } from "@/lib/schemas/forms";
import { createOrGetAttempt } from "@/lib/server/services/exam";

export const POST = route<{ id: string }>(async (req, { id }) => {
  const me = await requireStudent();
  const body = await parseJson(req, attemptCreateSchema);
  return { attempt: await createOrGetAttempt(me.id, parseId(id), body.fullscreenSupported) };
});
