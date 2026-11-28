import { parseId, parseJson, route } from "@/lib/api/handler";
import { requireStudent } from "@/lib/auth";
import { answerSchema } from "@/lib/schemas/forms";
import { saveAnswer } from "@/lib/server/services/exam";

export const PUT = route<{ id: string }>(async (req, { id }) => {
  const me = await requireStudent();
  const { questionId, selectedIndex } = await parseJson(req, answerSchema);
  return await saveAnswer(me.id, parseId(id), questionId, selectedIndex);
});
