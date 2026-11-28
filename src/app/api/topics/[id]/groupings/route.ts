import { parseId, parseJson, route } from "@/lib/api/handler";
import { requireTeacher } from "@/lib/auth";
import { groupingSaveSchema } from "@/lib/schemas/forms";
import { publishGrouping, saveGroupingDraft } from "@/lib/server/services/grouping";

export const POST = route<{ id: string }>(async (req, { id }) => {
  const me = await requireTeacher();
  const { groupSize, seed, publish } = await parseJson(req, groupingSaveSchema);
  const run = await saveGroupingDraft(me.id, parseId(id), groupSize, seed);
  return { run: publish ? await publishGrouping(me.id, run.id) : run };
});
