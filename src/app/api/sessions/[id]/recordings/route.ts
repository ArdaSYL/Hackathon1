import { parseId, parseJson, route } from "@/lib/api/handler";
import { requireTeacher } from "@/lib/auth";
import { registerRecordingSchema } from "@/lib/schemas/forms";
import { registerRecording } from "@/lib/server/services/sessions";

/** ADR-022 — registers the meeting recording (replaces an earlier upload). */
export const POST = route<{ id: string }>(async (req, { id }) => {
  const me = await requireTeacher();
  const file = await parseJson(req, registerRecordingSchema);
  return { recording: await registerRecording(me.id, parseId(id), file) };
});
