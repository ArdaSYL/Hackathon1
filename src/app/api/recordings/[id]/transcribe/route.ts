import { parseId, route } from "@/lib/api/handler";
import { requireTeacher } from "@/lib/auth";
import { transcribeRecording } from "@/lib/server/services/sessions";

// A whole meeting can take a few minutes to transcribe or evaluate (Vercel allows up to 300 s).
export const maxDuration = 300;

export const POST = route<{ id: string }>(async (_req, { id }) => {
  const me = await requireTeacher();
  return await transcribeRecording(me.id, parseId(id));
});
