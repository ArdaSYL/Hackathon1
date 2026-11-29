import { parseId, parseJson, route } from "@/lib/api/handler";
import { requireTeacher } from "@/lib/auth";
import { postTestCreateSchema } from "@/lib/schemas/forms";
import { createPostTests } from "@/lib/server/services/meetings";

/** ADR-021 — publish one post-meeting test copy per group of the published grouping. */
export const POST = route<{ id: string }>(async (req, { id }) => {
  const me = await requireTeacher();
  return await createPostTests(me.id, parseId(id), await parseJson(req, postTestCreateSchema));
});
