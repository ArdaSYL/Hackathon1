import { parseId, route } from "@/lib/api/handler";
import { requireTeacher } from "@/lib/auth";
import { registerDemoRecording } from "@/lib/server/services/sessions";

/** Mock mode only (MOCK_STT=true): a fake meeting recording so the demo needs no real audio. */
export const POST = route<{ id: string }>(async (_req, { id }) => {
  const me = await requireTeacher();
  return { recording: await registerDemoRecording(me.id, parseId(id)) };
});
