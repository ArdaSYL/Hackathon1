import { parseId, route } from "@/lib/api/handler";
import { requireTeacher } from "@/lib/auth";
import { transcribeRecording } from "@/lib/server/services/sessions";

export const maxDuration = 60;

export const POST = route<{ id: string }>(async (_req, { id }) => {
  const me = await requireTeacher();
  return await transcribeRecording(me.id, parseId(id));
});
