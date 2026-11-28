import { parseId, parseJson, route } from "@/lib/api/handler";
import { requireTeacher } from "@/lib/auth";
import { groupingPreviewSchema } from "@/lib/schemas/forms";
import { previewGrouping } from "@/lib/server/services/grouping";

export const POST = route<{ id: string }>(async (req, { id }) => {
  const me = await requireTeacher();
  return await previewGrouping(me.id, parseId(id), await parseJson(req, groupingPreviewSchema));
});
