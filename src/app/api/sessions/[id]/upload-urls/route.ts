import { parseId, parseJson, route } from "@/lib/api/handler";
import { requireTeacher } from "@/lib/auth";
import { uploadUrlSchema } from "@/lib/schemas/forms";
import { createUploadUrl } from "@/lib/server/services/sessions";

export const POST = route<{ id: string }>(async (req, { id }) => {
  const me = await requireTeacher();
  const { file } = await parseJson(req, uploadUrlSchema);
  return { upload: await createUploadUrl(me.id, parseId(id), file) };
});
