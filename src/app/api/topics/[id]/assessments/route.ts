import { parseId, parseJson, route } from "@/lib/api/handler";
import { requireTeacher } from "@/lib/auth";
import { assessmentCreateSchema } from "@/lib/schemas/forms";
import { createAssessment, listTopicAssessments } from "@/lib/server/services/assessments";

export const GET = route<{ id: string }>(async (_req, { id }) => {
  const me = await requireTeacher();
  return { assessments: await listTopicAssessments(me.id, parseId(id)) };
});

export const POST = route<{ id: string }>(async (req, { id }) => {
  const me = await requireTeacher();
  return await createAssessment(me.id, parseId(id), await parseJson(req, assessmentCreateSchema));
});
