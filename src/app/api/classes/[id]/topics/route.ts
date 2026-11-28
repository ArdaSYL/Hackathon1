import { parseId, parseJson, route } from "@/lib/api/handler";
import { requireTeacher } from "@/lib/auth";
import { topicSchema } from "@/lib/schemas/forms";
import { createTopic } from "@/lib/server/services/classes";

export const POST = route<{ id: string }>(async (req, { id }) => {
  const me = await requireTeacher();
  const input = await parseJson(req, topicSchema);
  return { topic: await createTopic(me.id, parseId(id), input) };
});
