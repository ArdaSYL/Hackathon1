import { parseId, parseJson, route } from "@/lib/api/handler";
import { requireTeacher } from "@/lib/auth";
import { questionPatchSchema } from "@/lib/schemas/forms";
import { deleteQuestion, updateQuestion } from "@/lib/server/services/questions";

export const PATCH = route<{ id: string }>(async (req, { id }) => {
  const me = await requireTeacher();
  return {
    question: await updateQuestion(me.id, parseId(id), await parseJson(req, questionPatchSchema)),
  };
});

export const DELETE = route<{ id: string }>(async (_req, { id }) => {
  const me = await requireTeacher();
  await deleteQuestion(me.id, parseId(id));
  return { ok: true };
});
