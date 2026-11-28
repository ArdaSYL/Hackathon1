import { parseId, parseJson, route } from "@/lib/api/handler";
import { requireStudent } from "@/lib/auth";
import { violationSchema } from "@/lib/schemas/forms";
import { recordViolation } from "@/lib/server/services/exam";

export const POST = route<{ id: string }>(async (req, { id }) => {
  const me = await requireStudent();
  const { type, questionPosition } = await parseJson(req, violationSchema);
  return await recordViolation(me.id, parseId(id), type, questionPosition ?? null);
});
