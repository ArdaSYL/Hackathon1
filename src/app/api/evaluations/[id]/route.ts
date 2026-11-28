import { parseId, parseJson, route } from "@/lib/api/handler";
import { requireTeacher } from "@/lib/auth";
import { evaluationPatchSchema } from "@/lib/schemas/forms";
import { editEvaluation } from "@/lib/server/services/evaluation";

export const PATCH = route<{ id: string }>(async (req, { id }) => {
  const me = await requireTeacher();
  return {
    evaluation: await editEvaluation(
      me.id,
      parseId(id),
      await parseJson(req, evaluationPatchSchema),
    ),
  };
});
