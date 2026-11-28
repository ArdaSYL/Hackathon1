import { parseId, parseJson, route } from "@/lib/api/handler";
import { requireTeacher } from "@/lib/auth";
import { questionSchema } from "@/lib/schemas/forms";
import { createQuestion, listQuestions } from "@/lib/server/services/questions";

export const GET = route<{ id: string }>(async (_req, { id }) => {
  const me = await requireTeacher();
  return { questions: await listQuestions(me.id, parseId(id)) };
});

export const POST = route<{ id: string }>(async (req, { id }) => {
  const me = await requireTeacher();
  return {
    question: await createQuestion(me.id, parseId(id), await parseJson(req, questionSchema)),
  };
});
