import { parseId, parseJson, route } from "@/lib/api/handler";
import { requireTeacher } from "@/lib/auth";
import { groupMeetingSchema } from "@/lib/schemas/forms";
import { setMeetingTime } from "@/lib/server/services/meetings";

/** ADR-020 — set or clear the meeting time of a group. */
export const PATCH = route<{ id: string }>(async (req, { id }) => {
  const me = await requireTeacher();
  const { meetingAt } = await parseJson(req, groupMeetingSchema);
  return { group: await setMeetingTime(me.id, parseId(id), meetingAt) };
});
