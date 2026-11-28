import { parseId, route } from "@/lib/api/handler";
import { requireTeacher } from "@/lib/auth";
import { registerDemoRecordings } from "@/lib/server/services/sessions";

/** Mock mode only (MOCK_STT=true): fake Zoom files so the demo needs no real audio. */
export const POST = route<{ id: string }>(async (_req, { id }) => {
  const me = await requireTeacher();
  return { recordings: await registerDemoRecordings(me.id, parseId(id)) };
});
