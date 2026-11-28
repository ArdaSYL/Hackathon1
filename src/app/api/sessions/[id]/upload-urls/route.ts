import { parseId, parseJson, route } from "@/lib/api/handler";
import { requireTeacher } from "@/lib/auth";
import { uploadUrlsSchema } from "@/lib/schemas/forms";
import { createUploadUrls } from "@/lib/server/services/sessions";

export const POST = route<{ id: string }>(async (req, { id }) => {
  const me = await requireTeacher();
  const { files } = await parseJson(req, uploadUrlsSchema);
  return { uploads: await createUploadUrls(me.id, parseId(id), files) };
});
