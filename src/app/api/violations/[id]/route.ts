import { parseId, parseJson, route } from "@/lib/api/handler";
import { requireStudent } from "@/lib/auth";
import { violationPatchSchema } from "@/lib/schemas/forms";
import { updateViolationDuration } from "@/lib/server/services/exam";

export const PATCH = route<{ id: string }>(async (req, { id }) => {
  const me = await requireStudent();
  const { durationMs } = await parseJson(req, violationPatchSchema);
  await updateViolationDuration(me.id, parseId(id), durationMs);
  return { ok: true };
});
