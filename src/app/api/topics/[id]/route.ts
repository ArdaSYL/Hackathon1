import { parseId, parseJson, route } from "@/lib/api/handler";
import { requireTeacher } from "@/lib/auth";
import { topicPatchSchema } from "@/lib/schemas/forms";
import { updateTopic } from "@/lib/server/services/classes";

export const PATCH = route<{ id: string }>(async (req, { id }) => {
  const me = await requireTeacher();
  const patch = await parseJson(req, topicPatchSchema);
  return { topic: await updateTopic(me.id, parseId(id), patch) };
});
