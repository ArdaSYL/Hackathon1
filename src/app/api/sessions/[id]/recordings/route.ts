import { parseId, parseJson, route } from "@/lib/api/handler";
import { requireTeacher } from "@/lib/auth";
import { registerRecordingsSchema } from "@/lib/schemas/forms";
import { registerRecordings } from "@/lib/server/services/sessions";

export const POST = route<{ id: string }>(async (req, { id }) => {
  const me = await requireTeacher();
  const { files } = await parseJson(req, registerRecordingsSchema);
  return { recordings: await registerRecordings(me.id, parseId(id), files) };
});
